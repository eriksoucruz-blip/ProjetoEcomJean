import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const AuthContextProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("usuario")) || null;
    } catch {
      return null;
    }
  });

  const salvarSessao = (dados) => {
    setUsuario(dados);
    sessionStorage.setItem("usuario", JSON.stringify(dados));
  };

  // Login simulado
  const login = (email, senha) => {
    if (email !== "teste@loja.com" || senha !== "12345678") {
      return false;
    }

    salvarSessao({
      id: 1,
      nome: "Cliente Teste",
      email,
      telefone: "",
      endereco: null,
      provedor: "email",
    });

    return true;
  };

  // Cadastro simulado
  const cadastrar = (dados) => {
    const novoUsuario = {
      id: Date.now(),
      nome: dados.nome,
      email: dados.email,
      telefone: dados.telefone,
      endereco: dados.endereco,
      provedor: "email",
    };

    salvarSessao(novoUsuario);
    return true;
  };

  // Login Google simulado
  const loginGoogle = () => {
    salvarSessao({
      id: Date.now(),
      nome: "Cliente Google",
      email: "cliente@gmail.com",
      telefone: "",
      endereco: null,
      provedor: "google",
    });

    return true;
  };

  // Encerrar sessão
  const logout = () => {
    setUsuario(null);
    sessionStorage.removeItem("usuario");
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        autenticado: !!usuario,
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