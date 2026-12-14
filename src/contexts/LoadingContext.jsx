import { createContext, useContext, useState, useCallback } from "react";

const LoadingContext = createContext(null);

export const LoadingProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");

  const showLoading = useCallback((mensagem = "Carregando...") => {
    setLoadingMessage(mensagem);
    setLoading(true);
  }, []);

  const hideLoading = useCallback(() => {
    setLoading(false);
    setLoadingMessage("");
  }, []);

  return (
    <LoadingContext.Provider
      value={{
        loading,
        loadingMessage,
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
