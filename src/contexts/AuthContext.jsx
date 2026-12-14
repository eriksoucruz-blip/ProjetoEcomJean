import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { supabase } from "../lib/supabase";

// ==========================================
// CONTEXTO
// ==========================================

const AuthContext = createContext(null);

// ==========================================
// PROVIDER
// ==========================================

const AuthContextProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // ==========================================
  // BUSCAR PERFIL E PERMISSÕES
  // ==========================================

  const buscarPerfil = useCallback(async (user) => {
    if (!user) {
      setUsuario(null);
      return null;
    }

    // 1. DADOS PESSOAIS

    const { data: perfil, error: erroPerfil } = await supabase
      .from("profiles")
      .select("id, nome, telefone, endereco, provedor")
      .eq("id", user.id)
      .maybeSingle();

    if (erroPerfil) {
      console.error("Erro ao buscar perfil:", erroPerfil);
    }

    // 2. VERIFICAR FUNCIONÁRIO

    const { data: funcionario, error: erroFuncionario } = await supabase
      .from("funcionarios")
      .select("id, ativo")
      .eq("id", user.id)
      .maybeSingle();

    if (erroFuncionario) {
      console.error("Erro ao buscar funcionário:", erroFuncionario);
    }

    // 3. CONSULTAR PERMISSÕES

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

    // 4. IDENTIFICAR TIPO DE USUÁRIO

    const isFuncionario = funcionario?.ativo === true;

    const isAdmin = isFuncionario && permissoes.includes("ADMIN");

    // 5. NORMALIZAR ENDEREÇO

    const enderecoInicial = {
      cep: "",
      rua: "",
      numero: "",
      complemento: "",
      bairro: "",
      cidade: "",
      estado: "",
    };

    const enderecoPerfil =
      perfil?.endereco &&
      typeof perfil.endereco === "object" &&
      !Array.isArray(perfil.endereco)
        ? {
            ...enderecoInicial,
            ...perfil.endereco,
          }
        : null;

    // 6. MONTAR USUÁRIO

    const usuarioCompleto = {
      id: user.id,
      email: user.email,

      nome: perfil?.nome || user.user_metadata?.nome || "Usuário",

      telefone: perfil?.telefone || user.user_metadata?.telefone || "",

      endereco: enderecoPerfil,

      provedor: perfil?.provedor || "email",

      isFuncionario,
      isAdmin,
      permissoes,
    };

    // 7. ATUALIZAR CONTEXTO

    setUsuario(usuarioCompleto);

    return usuarioCompleto;
  }, []);

  // ==========================================
  // RECUPERAR SESSÃO
  // ==========================================

  useEffect(() => {
    let ativo = true;

    const carregarSessao = async () => {
      setLoadingAuth(true);

      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (!ativo) return;

        await buscarPerfil(data.session?.user);
      } catch (error) {
        console.error("Erro ao recuperar sessão:", error);

        if (ativo) {
          setUsuario(null);
        }
      } finally {
        if (ativo) {
          setLoadingAuth(false);
        }
      }
    };

    carregarSessao();

    // MONITORAR ALTERAÇÕES DE AUTENTICAÇÃO

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, session) => {
      if (!ativo) return;

      // Evita consultas ao banco dentro do callback.
      if (evento === "SIGNED_OUT" || !session) {
        setUsuario(null);
        setLoadingAuth(false);
      }
    });

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, [buscarPerfil]);

  // ==========================================
  // LOGIN
  // ==========================================

  const login = async (email, senha) => {
    setLoadingAuth(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: senha,
      });

      if (error) throw error;

      await buscarPerfil(data.user);

      return {
        sucesso: true,
      };
    } catch (error) {
      console.error("Erro ao realizar login:", error);

      return {
        sucesso: false,
        mensagem: error.message || "Não foi possível realizar o login.",
      };
    } finally {
      setLoadingAuth(false);
    }
  };

  // ==========================================
  // CADASTRO DE USUÁRIO
  // ==========================================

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

      if (data.session && data.user) {
        setLoadingAuth(true);

        try {
          await buscarPerfil(data.user);
        } finally {
          setLoadingAuth(false);
        }
      }

      return {
        sucesso: true,

        confirmarEmail: !data.session,

        mensagem: data.session
          ? "Cadastro realizado com sucesso!"
          : "Cadastro realizado! Verifique seu e-mail para confirmar sua conta.",
      };
    } catch (error) {
      console.error("Erro ao cadastrar usuário:", error);

      return {
        sucesso: false,
        mensagem: error.message || "Não foi possível realizar o cadastro.",
      };
    }
  };

  // ==========================================
  // LOGIN GOOGLE
  // ==========================================

  const loginGoogle = async () => {
    return {
      sucesso: false,
      mensagem: "Login com Google ainda não configurado.",
    };
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setUsuario(null);

      return true;
    } catch (error) {
      console.error("Erro ao encerrar sessão:", error);

      return false;
    }
  };

  // ==========================================
  // ATUALIZAR PERFIL
  // ==========================================

  const atualizarPerfil = async () => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) throw error;

    if (!user) {
      setUsuario(null);
      return null;
    }

    return buscarPerfil(user);
  };

  // ==========================================
  // PROVIDER
  // ==========================================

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

        buscarPerfil,
        atualizarPerfil,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ==========================================
// HOOK
// ==========================================

export const useAuthContext = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuthContext deve ser utilizado dentro de AuthContextProvider",
    );
  }

  return context;
};

export default AuthContextProvider;
