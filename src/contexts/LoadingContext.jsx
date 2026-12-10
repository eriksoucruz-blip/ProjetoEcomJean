import { createContext, useContext, useState } from "react";

const LoadingContext = createContext(null);

export const LoadingProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);

  const [mensagem, setMensagem] = useState("Carregando, aguarde...");

  const showLoading = (texto = "Carregando, aguarde...") => {
    setMensagem(texto);
    setLoading(true);
  };

  const hideLoading = () => {
    setLoading(false);
  };

  return (
    <LoadingContext.Provider
      value={{
        loading,
        mensagem,
        showLoading,
        hideLoading,
      }}
    >
      {children}
    </LoadingContext.Provider>
  );
};

export const useLoading = () => {
  const context = useContext(LoadingContext);

  if (!context) {
    throw new Error("useLoading deve ser utilizado dentro de LoadingProvider");
  }

  return context;
};
