
import {
  createContext,
  useState,
  useContext,
  useEffect,
  useRef,
  useCallback,
} from "react";

import { useAuthContext } from "./AuthContext";
import { useAlert } from "./AlertContext";

import { useLoading } from "./LoadingContext";
import { operarCarrinho } from "../services/carrinhoService";

// ==========================================
// CONTEXTO
// ==========================================

const CartContext = createContext(null);

// ==========================================
// IDENTIFICAR ERROS DE ESTOQUE
// ==========================================

const identificarErroEstoque = (error) => {
  const mensagem = String(error?.message || "");

  if (
    mensagem.includes("Limite de estoque atingido") ||
    mensagem.includes("Produto sem estoque disponivel")
  ) {
    const quantidade = mensagem.match(/Disponivel:\s*(\d+)/i)?.[1];

    return {
      tipo: "aviso",
      titulo: "Estoque insuficiente",
      mensagem: quantidade
        ? `Você atingiu o limite de estoque disponível: ${quantidade} unidade(s).`
        : "Este produto não possui estoque suficiente para adicionar mais unidades.",
    };
  }

  if (mensagem.includes("Produto indisponivel")) {
    return {
      tipo: "aviso",
      titulo: "Produto indisponível",
      mensagem: "Este produto não está disponível para compra no momento.",
    };
  }

  return null;
};

// ==========================================
// HOOK DO CARRINHO
// ==========================================

export const useCartContext = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCartContext deve ser utilizado dentro de CartContextProvider",
    );
  }

  return context;
};

// ==========================================
// QUANTIDADE TOTAL DE ITENS
// ==========================================

export const getAmountOfItemsInCart = (cartItemsObj = {}) =>
  Object.values(cartItemsObj).reduce(
    (total, quantidade) => total + Number(quantidade || 0),
    0,
  );

// ==========================================
// ESTADO INICIAL
// ==========================================

const estadoInicial = (usuarioId = null) => ({
  usuarioId,
  itens: {},
  pronto: false,
  pendentes: 0,
  erro: null,
});

// ==========================================
// PROVIDER
// ==========================================

const CartContextProvider = ({ children }) => {
  const { withLoading } = useLoading();
  // ========================================
  // AUTENTICAÇÃO
  // ========================================

  const { usuario, autenticado, loadingAuth } = useAuthContext();

  const usuarioId = !loadingAuth && autenticado ? (usuario?.id ?? null) : null;

  // ========================================
  // ALERTAS
  // ========================================

  const { alert: mostrarAlerta } = useAlert();

  // Mantém a função de alerta atualizada
  // sem recriar a fila do carrinho.

  const alertaRef = useRef(mostrarAlerta);

  useEffect(() => {
    alertaRef.current = mostrarAlerta;
  }, [mostrarAlerta]);

  // ========================================
  // ESTADOS
  // ========================================

  const [isCartOpen, setIsCartOpen] = useState(false);

  const [estado, setEstado] = useState(() => estadoInicial());

  const sessaoRef = useRef(null);

  // ========================================
  // FILA DE OPERAÇÕES
  // ========================================

  const enfileirar = useCallback((sessao, acao, produtoId = null) => {
    if (!sessao || sessaoRef.current !== sessao) {
      return Promise.resolve(false);
    }

    // Atualiza o estado somente se
    // a sessão ainda for a mesma.

    const atualizar = (fn) => {
      if (sessaoRef.current !== sessao) return;

      setEstado((anterior) =>
        anterior.usuarioId === sessao.id ? fn(anterior) : anterior,
      );
    };

    // Registra operação pendente

    atualizar((anterior) => ({
      ...anterior,
      pendentes: anterior.pendentes + 1,
    }));

    // Executa operações sequencialmente

    const tarefa = sessao.fila.then(async () => {
      if (sessaoRef.current !== sessao) {
        return false;
      }

      try {
        const itens = await operarCarrinho(sessao.id, acao, produtoId);

        if (sessaoRef.current !== sessao) {
          return false;
        }

        // Atualiza o carrinho com os dados
        // retornados pelo Supabase.

        atualizar((anterior) => ({
          ...anterior,
          itens,
          pronto: true,
          erro: null,
        }));

        return true;
      } catch (error) {
        console.error("Erro ao sincronizar carrinho:", error);

        if (sessaoRef.current !== sessao) {
          return false;
        }

        // Verifica se o erro é de estoque

        const alertaEstoque = identificarErroEstoque(error);

        if (acao === "adicionar" && alertaEstoque) {
          // Não altera a quantidade do carrinho.
          // O Supabase rejeitou a operação.

          atualizar((anterior) => ({
            ...anterior,
            erro: null,
          }));

          // Exibe o AlertDialog sem bloquear
          // a fila de operações.

          try {
            const promessaAlerta = alertaRef.current?.(alertaEstoque);

            Promise.resolve(promessaAlerta).catch((erroAlerta) => {
              console.error("Erro ao apresentar alerta:", erroAlerta);
            });
          } catch (erroAlerta) {
            console.error("Erro ao apresentar alerta:", erroAlerta);
          }

          return false;
        }

        // Outros erros continuam sendo
        // tratados como falha de sincronização.

        atualizar((anterior) => ({
          ...anterior,
          erro: "Não foi possível sincronizar o carrinho. Confira os itens e tente novamente.",
        }));

        return false;
      } finally {
        atualizar((anterior) => ({
          ...anterior,
          pendentes: Math.max(0, anterior.pendentes - 1),
        }));
      }
    });

    // Mantém a fila operacional
    // mesmo quando uma operação falha.

    sessao.fila = tarefa.catch(() => false);

    return tarefa;
  }, []);

  // ========================================
  // RECUPERAR CARRINHO DA SESSÃO
  // ========================================

  useEffect(() => {
    setIsCartOpen(false);

    setEstado(estadoInicial(usuarioId));

    if (!usuarioId) {
      sessaoRef.current = null;
      return;
    }

    const sessao = {
      id: usuarioId,
      fila: Promise.resolve(),
    };

    sessaoRef.current = sessao;

    enfileirar(sessao, "listar");

    return () => {
      if (sessaoRef.current === sessao) {
        sessaoRef.current = null;
      }
    };
  }, [usuarioId, enfileirar]);

  // ========================================
  // ESTADO ATUAL DO CARRINHO
  // ========================================

  const mesmoUsuario = !!usuarioId && estado.usuarioId === usuarioId;

  const cartItems = mesmoUsuario ? estado.itens : {};

  const carrinhoPronto = mesmoUsuario && estado.pronto;

  const erroCarrinho = mesmoUsuario ? estado.erro : null;

  const sincronizandoCarrinho =
    !!usuarioId && (!mesmoUsuario || estado.pendentes > 0);

  // ========================================
  // ATUALIZAR CARRINHO
  // ========================================

  const atualizarCarrinho = useCallback(() => {
    const sessao = sessaoRef.current;

    if (!usuarioId || sessao?.id !== usuarioId) {
      return Promise.resolve(false);
    }

    return enfileirar(sessao, "listar");
  }, [usuarioId, enfileirar]);

  // ========================================
  // ATUALIZAR AO ABRIR CARRINHO
  // ========================================

  useEffect(() => {
    if (isCartOpen && usuarioId) {
      atualizarCarrinho();
    }
  }, [isCartOpen, usuarioId, atualizarCarrinho]);

  // ========================================
  // ATUALIZAR AO VOLTAR PARA A ABA
  // ========================================

  useEffect(() => {
    if (!usuarioId) return;

    const aoVoltar = () => {
      if (document.visibilityState === "visible") {
        atualizarCarrinho();
      }
    };

    document.addEventListener("visibilitychange", aoVoltar);

    return () => {
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [usuarioId, atualizarCarrinho]);

  // ========================================
  // ABRIR OU FECHAR CARRINHO
  // ========================================

  const toggleSetIsCartOpen = () => {
    setIsCartOpen((anterior) => !anterior);
  };

  // ========================================
  // EXECUTAR OPERAÇÃO
  // ========================================

  const executar = (acao, productid = null) => {
    const sessao = sessaoRef.current;

    if (!carrinhoPronto || !usuarioId || sessao?.id !== usuarioId) {
      return Promise.resolve(false);
    }

    if (acao !== "limpar") {
      const id = String(productid);

      if (!/^[1-9]\d*$/.test(id)) {
        return Promise.resolve(false);
      }

      return withLoading(() => enfileirar(sessao, acao, id), "Atualizando carrinho...");
    }

    return withLoading(() => enfileirar(sessao, acao), "Limpando carrinho...");
  };

  // ========================================
  // OPERAÇÕES PÚBLICAS
  // ========================================

  const addtocart = (productid) => executar("adicionar", productid);

  const decreaseunit = (productid) => executar("diminuir", productid);

  const removeFromCart = (productid) => executar("remover", productid);

  const clearCart = () => executar("limpar");

  // ========================================
  // PROVIDER
  // ========================================

  return (
    <CartContext.Provider
      value={{
        isCartOpen,
        cartItems,
        carrinhoPronto,
        sincronizandoCarrinho,
        erroCarrinho,

        toggleSetIsCartOpen,

        addtocart,
        decreaseunit,
        removeFromCart,
        clearCart,
        atualizarCarrinho,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartContextProvider;
