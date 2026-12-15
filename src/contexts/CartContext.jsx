import { createContext, useState, useContext, useEffect, useRef, useCallback } from "react";
import { useAuthContext } from "./AuthContext";
import { operarCarrinho } from "../services/carrinhoService";

const CartContext = createContext(null);

export const useCartContext = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCartContext deve ser utilizado dentro de CartContextProvider");
  return context;
};

export const getAmountOfItemsInCart = (cartItemsObj = {}) =>
  Object.values(cartItemsObj).reduce((total, quantidade) => total + Number(quantidade || 0), 0);

const estadoInicial = (usuarioId = null) => ({
  usuarioId, itens: {}, pronto: false, pendentes: 0, erro: null,
});

const CartContextProvider = ({ children }) => {
  const { usuario, autenticado, loadingAuth } = useAuthContext();
  const usuarioId = !loadingAuth && autenticado ? usuario?.id ?? null : null;

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [estado, setEstado] = useState(() => estadoInicial());
  const sessaoRef = useRef(null);

  // Cada sessao tem sua propria fila. Cliques rapidos sao executados em ordem.
  const enfileirar = useCallback((sessao, acao, produtoId = null) => {
    if (!sessao || sessaoRef.current !== sessao) return Promise.resolve(false);

    const atualizar = (fn) => {
      if (sessaoRef.current !== sessao) return;
      setEstado((anterior) => anterior.usuarioId === sessao.id ? fn(anterior) : anterior);
    };

    atualizar((anterior) => ({ ...anterior, pendentes: anterior.pendentes + 1 }));

    const tarefa = sessao.fila.then(async () => {
      if (sessaoRef.current !== sessao) return false;

      try {
        const itens = await operarCarrinho(sessao.id, acao, produtoId);

        if (sessaoRef.current !== sessao) return false;

        atualizar((anterior) => ({ ...anterior, itens, pronto: true, erro: null }));
        return true;
      } catch (error) {
        console.error("Erro ao sincronizar carrinho:", error);
        atualizar((anterior) => ({ ...anterior, erro: "Não foi possível sincronizar o carrinho. Confira os itens e tente novamente." }));
        return false;
      } finally {
        atualizar((anterior) => ({ ...anterior, pendentes: Math.max(0, anterior.pendentes - 1) }));
      }
    });

    sessao.fila = tarefa.catch(() => false);
    return tarefa;
  }, []);

  // Recupera o carrinho no login, F5 ou troca de conta.
  useEffect(() => {
    setIsCartOpen(false);
    setEstado(estadoInicial(usuarioId));

    if (!usuarioId) {
      sessaoRef.current = null;
      return;
    }

    const sessao = { id: usuarioId, fila: Promise.resolve() };
    sessaoRef.current = sessao;
    enfileirar(sessao, "listar");

    return () => {
      if (sessaoRef.current === sessao) sessaoRef.current = null;
    };
  }, [usuarioId, enfileirar]);

  const mesmoUsuario = !!usuarioId && estado.usuarioId === usuarioId;
  const cartItems = mesmoUsuario ? estado.itens : {};
  const carrinhoPronto = mesmoUsuario && estado.pronto;
  const erroCarrinho = mesmoUsuario ? estado.erro : null;
  const sincronizandoCarrinho = !!usuarioId && (!mesmoUsuario || estado.pendentes > 0);

  const atualizarCarrinho = useCallback(() => {
    const sessao = sessaoRef.current;
    if (!usuarioId || sessao?.id !== usuarioId) return Promise.resolve(false);
    return enfileirar(sessao, "listar");
  }, [usuarioId, enfileirar]);

  // Atualiza ao abrir o carrinho, sem polling.
  useEffect(() => {
    if (isCartOpen && usuarioId) atualizarCarrinho();
  }, [isCartOpen, usuarioId, atualizarCarrinho]);

  // Atualiza ao voltar para a aba; ignora eventos enquanto o documento estiver oculto.
  useEffect(() => {
    if (!usuarioId) return;

    const aoVoltar = () => {
      if (document.visibilityState === "visible") atualizarCarrinho();
    };

    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, [usuarioId, atualizarCarrinho]);

  const toggleSetIsCartOpen = () => setIsCartOpen((anterior) => !anterior);

  const executar = (acao, productid = null) => {
    const sessao = sessaoRef.current;
    if (!carrinhoPronto || !usuarioId || sessao?.id !== usuarioId) return Promise.resolve(false);

    if (acao !== "limpar") {
      const id = String(productid);
      if (!/^[1-9]\d*$/.test(id)) return Promise.resolve(false);
      return enfileirar(sessao, acao, id);
    }

    return enfileirar(sessao, acao);
  };

  const addtocart = (productid) => executar("adicionar", productid);
  const decreaseunit = (productid) => executar("diminuir", productid);
  const removeFromCart = (productid) => executar("remover", productid);
  const clearCart = () => executar("limpar");

  return (
    <CartContext.Provider value={{
      isCartOpen, cartItems, carrinhoPronto, sincronizandoCarrinho, erroCarrinho,
      toggleSetIsCartOpen, addtocart, decreaseunit, removeFromCart, clearCart, atualizarCarrinho,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export default CartContextProvider;
