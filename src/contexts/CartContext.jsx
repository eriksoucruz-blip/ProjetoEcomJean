import { createContext, useState, useContext, useEffect, useRef } from "react";

import { useAuthContext } from "./AuthContext";

// CONTEXTO
const CartContext = createContext(null);

// HOOK
export const useCartContext = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCartContext deve ser utilizado dentro de CartContextProvider",
    );
  }

  return context;
};

// QUANTIDADE TOTAL DE ITENS
export const getAmountOfItemsInCart = (cartItemsObj = {}) => {
  return Object.values(cartItemsObj).reduce(
    (total, quantidade) => total + Number(quantidade || 0),
    0,
  );
};

// VALIDAR DADOS RECUPERADOS DO LOCALSTORAGE
const validarCarrinho = (dados) => {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    return {};
  }

  const carrinhoValido = {};

  Object.entries(dados).forEach(([id, quantidade]) => {
    const qtd = Number(quantidade);

    if (
      /^\d+$/.test(id) &&
      Number(id) > 0 &&
      Number.isSafeInteger(qtd) &&
      qtd > 0
    ) {
      carrinhoValido[id] = qtd;
    }
  });

  return carrinhoValido;
};

// PROVIDER
const CartContextProvider = ({ children }) => {
  const { usuario, autenticado, loadingAuth } = useAuthContext();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState({});
  const [carrinhoPronto, setCarrinhoPronto] = useState(false);

  // Identifica qual usuário possui o carrinho
  const chaveCarrinho =
    autenticado && usuario?.id ? `carrinho_${usuario.id}` : null;

  // Controla a chave do carrinho atualmente carregado
  const chaveCarregadaRef = useRef(null);

  // RECUPERAR CARRINHO DO USUÁRIO
  useEffect(() => {
    if (loadingAuth) return;

    // Visitante ou usuário deslogado
    if (!chaveCarrinho) {
      chaveCarregadaRef.current = null;

      setCartItems({});
      setIsCartOpen(false);
      setCarrinhoPronto(false);

      return;
    }

    // Evita recuperar novamente o mesmo carrinho
    if (chaveCarregadaRef.current === chaveCarrinho) return;

    setCarrinhoPronto(false);

    try {
      const dadosSalvos = localStorage.getItem(chaveCarrinho);

      const carrinhoRecuperado = dadosSalvos
        ? validarCarrinho(JSON.parse(dadosSalvos))
        : {};

      setCartItems(carrinhoRecuperado);
    } catch (error) {
      console.error("Erro ao recuperar carrinho:", error);
      setCartItems({});
    }

    chaveCarregadaRef.current = chaveCarrinho;
    setCarrinhoPronto(true);
  }, [chaveCarrinho, loadingAuth]);

  // SALVAR CARRINHO NO LOCALSTORAGE
  useEffect(() => {
    if (
      !carrinhoPronto ||
      !chaveCarrinho ||
      chaveCarregadaRef.current !== chaveCarrinho
    ) {
      return;
    }

    try {
      localStorage.setItem(chaveCarrinho, JSON.stringify(cartItems));
    } catch (error) {
      console.error("Erro ao salvar carrinho:", error);
    }
  }, [cartItems, chaveCarrinho, carrinhoPronto]);

  // ABRIR OU FECHAR CARRINHO
  const toggleSetIsCartOpen = () => {
    setIsCartOpen((anterior) => !anterior);
  };

  // ADICIONAR PRODUTO
  const addtocart = (productid) => {
    if (!autenticado || !carrinhoPronto) return;

    const id = String(productid);

    if (!/^\d+$/.test(id) || Number(id) <= 0) {
      console.error("ID de produto inválido:", productid);
      return;
    }

    setCartItems((anterior) => ({
      ...anterior,
      [id]: (anterior[id] || 0) + 1,
    }));
  };

  // DIMINUIR QUANTIDADE
  const decreaseunit = (productid) => {
    if (!autenticado || !carrinhoPronto) return;

    const id = String(productid);

    setCartItems((anterior) => {
      const quantidade = anterior[id] || 0;

      // Remove quando a quantidade chegar a zero
      if (quantidade <= 1) {
        const atualizado = { ...anterior };

        delete atualizado[id];

        return atualizado;
      }

      // Diminui uma unidade
      return {
        ...anterior,
        [id]: quantidade - 1,
      };
    });
  };

  // REMOVER PRODUTO
  const removeFromCart = (productid) => {
    if (!autenticado || !carrinhoPronto) return;

    const id = String(productid);

    setCartItems((anterior) => {
      const atualizado = { ...anterior };

      delete atualizado[id];

      return atualizado;
    });
  };

  // LIMPAR CARRINHO
  const clearCart = () => {
    if (!autenticado || !carrinhoPronto) return;

    setCartItems({});
  };

  return (
    <CartContext.Provider
      value={{
        // Estados
        isCartOpen,
        cartItems,
        carrinhoPronto,

        // Funções
        toggleSetIsCartOpen,
        addtocart,
        decreaseunit,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartContextProvider;
