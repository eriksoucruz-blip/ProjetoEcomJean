import { createContext, useContext, useEffect, useState } from "react";

import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

const AuthContextProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Recupera o perfil e as permissões do usuário
  const buscarPerfil = async (user) => {
    if (!user) {
      setUsuario(null);
      return;
    }

    // 1. Busca os dados pessoais
    const { data: perfil, error: erroPerfil } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (erroPerfil) {
      console.error("Erro ao buscar perfil:", erroPerfil);
    }

    // 2. Verifica se é funcionário
    const { data: funcionario, error: erroFuncionario } = await supabase
      .from("funcionarios")
      .select("id, ativo")
      .eq("id", user.id)
      .maybeSingle();

    if (erroFuncionario) {
      console.error("Erro ao buscar funcionário:", erroFuncionario);
    }

    // 3. Consulta as funções do funcionário
    let permissoes = [];

    if (funcionario?.ativo === true) {
      const { data: funcoes, error: erroFuncoes } = await supabase
        .from("funcionario_funcoes")
        .select("funcoes(codigo)")
        .eq("funcionario_id", user.id);

      if (erroFuncoes) {
        console.error("Erro ao buscar funções:", erroFuncoes);
      } else {
        permissoes = (funcoes || [])
          .map((item) => item.funcoes?.codigo)
          .filter(Boolean);
      }
    }

    // 4. Identifica o tipo de usuário
    const isFuncionario = funcionario?.ativo === true;

    const isAdmin = isFuncionario && permissoes.includes("ADMIN");

    // 5. Atualiza o usuário autenticado
    setUsuario({
      id: user.id,
      email: user.email,
      nome: perfil?.nome || user.user_metadata?.nome || "Usuário",
      telefone: perfil?.telefone || "",
      endereco: perfil?.endereco || null,
      provedor: perfil?.provedor || "email",

      isFuncionario,
      isAdmin,
      permissoes,
    });

    // Logs temporários para validar
    console.log("Funcionário:", funcionario);
    console.log("Permissões:", permissoes);
    console.log("Administrador:", isAdmin);
  };

  // Recupera a sessão ao iniciar o aplicativo
  useEffect(() => {
    let ativo = true;

    const carregarSessao = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (ativo) {
          await buscarPerfil(data.session?.user);
        }
      } catch (error) {
        console.error("Erro ao recuperar sessão:", error);

        if (ativo) setUsuario(null);
      } finally {
        if (ativo) setLoadingAuth(false);
      }
    };

    carregarSessao();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Evita chamadas ao banco dentro do callback de autenticação.
      if (!ativo) return;

      if (!session) {
        setUsuario(null);
      }
    });

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  // Login com e-mail e senha
  const login = async (email, senha) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: senha,
      });

      if (error) {
        console.error("ERRO SUPABASE:", {
          mensagem: error.message,
          codigo: error.code,
          status: error.status,
        });

        throw error;
      }

      await buscarPerfil(data.user);

      return {
        sucesso: true,
      };
    } catch (error) {
      console.error("Erro no login:", error);

      return {
        sucesso: false,
        mensagem: error.message || "Erro ao realizar login.",
      };
    }
  };

  // Cadastro de usuário
  const cadastrar = async (dados) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: dados.email,
        password: dados.senha,
        options: {
          data: {
            nome: dados.nome,
            telefone: dados.telefone,
            endereco: dados.endereco,
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        await buscarPerfil(data.user);
      }

      return {
        sucesso: true,
        confirmarEmail: !data.session,
        mensagem: data.session
          ? "Cadastro realizado com sucesso!"
          : "Cadastro realizado! Verifique seu e-mail para confirmar sua conta.",
      };
    } catch (error) {
      return {
        sucesso: false,
        mensagem: error.message || "Erro ao cadastrar.",
      };
    }
  };

  // Google será integrado posteriormente
  const loginGoogle = async () => {
    return {
      sucesso: false,
      mensagem: "Login com Google ainda não configurado.",
    };
  };

  // Encerrar sessão
  const logout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Erro ao sair:", error);
      return false;
    }

    setUsuario(null);
    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        autenticado: !!usuario,
        loadingAuth,
        login,
        cadastrar,
        loginGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => useContext(AuthContext);

export default AuthContextProvider;
