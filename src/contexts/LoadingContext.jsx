import { createContext, useContext, useState, useCallback } from "react";

const LoadingContext = createContext(null);

export const LoadingProvider = ({ children }) => {
  const [legado, setLegado] = useState("");
  const [tarefas, setTarefas] = useState([]);

  // Compatibilidade com os componentes antigos.
  const showLoading = useCallback((mensagem = "Carregando...") => setLegado(mensagem), []);
  const hideLoading = useCallback(() => setLegado(""), []);

  // Cada transação possui seu próprio identificador; outra chamada não fecha seu loader.
  const beginLoading = useCallback((mensagem = "Carregando...") => {
    const token = Symbol();
    setTarefas(a => [...a,{token,mensagem}]);
    return () => setTarefas(a => a.filter(t => t.token !== token));
  }, []);
  const withLoading = useCallback(async (operacao, mensagem = "Carregando...") => {
    const finish = beginLoading(mensagem);
    try { return await operacao(); }
    finally { finish(); }
  }, [beginLoading]);

  const loadingMessage = tarefas.at(-1)?.mensagem || legado;
  return (
    <LoadingContext.Provider value={{loading:!!loadingMessage, loadingMessage, mensagem:loadingMessage, showLoading, hideLoading, beginLoading, withLoading}}>
      {children}
    </LoadingContext.Provider>
  );
};

export const useLoading = () => {
  const context = useContext(LoadingContext);
  if (!context) throw new Error("useLoading deve ser utilizado dentro de LoadingProvider");
  return context;
};
