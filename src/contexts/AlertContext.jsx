import {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  useEffect,
} from "react";

const AlertContext = createContext(null);

export const AlertProvider = ({ children }) => {
  const [dialog, setDialog] = useState(null);

  const resolverRef = useRef(null);

  const fechar = useCallback((resultado = false) => {
    resolverRef.current?.(resultado);
    resolverRef.current = null;
    setDialog(null);
  }, []);

  useEffect(() => {
    return () => {
      resolverRef.current?.(false);
      resolverRef.current = null;
    };
  }, []);

  const abrir = useCallback((config) => {
    // Encerra uma confirmação anterior, caso exista.
    resolverRef.current?.(false);

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog(config);
    });
  }, []);

  const alert = useCallback(
    ({ tipo = "info", titulo = "Aviso", mensagem, textoBotao = "OK" }) => {
      return abrir({
        modo: "alerta",
        tipo,
        titulo,
        mensagem,
        textoBotao,
      });
    },
    [abrir],
  );

  const confirm = useCallback(
    ({
      tipo = "confirmacao",
      titulo = "Confirmação",
      mensagem,
      textoConfirmar = "Sim",
      textoCancelar = "Não",
    }) => {
      return abrir({
        modo: "confirmacao",
        tipo,
        titulo,
        mensagem,
        textoConfirmar,
        textoCancelar,
      });
    },
    [abrir],
  );

  return (
    <AlertContext.Provider
      value={{
        dialog,
        alert,
        confirm,
        fechar,
      }}
    >
      {children}
    </AlertContext.Provider>
  );
};

export const useAlert = () => {
  const context = useContext(AlertContext);

  if (!context) {
    throw new Error("useAlert deve ser utilizado dentro de AlertProvider");
  }

  return context;
};
