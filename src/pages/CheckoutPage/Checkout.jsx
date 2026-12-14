import { useState, useEffect, useRef } from "react";

import CheckoutBuyer from "./CheckoutBuyer";
import CheckoutAddress from "./CheckoutAddress";
import CheckoutAddressModal from "./CheckoutAddressModal";
import CheckoutProducts from "./CheckoutProducts";
import CheckoutSummary from "./CheckoutSummary";

import { useLoading } from "../../contexts/LoadingContext";
import { useCartContext } from "../../contexts/CartContext";
import { useAuthContext } from "../../contexts/AuthContext";

import { buscarProdutosCarrinho } from "../../services/produtosService";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faCreditCard,
  faCheckCircle,
  faShoppingBag,
} from "@fortawesome/free-solid-svg-icons";

import { faPix } from "@fortawesome/free-brands-svg-icons";

// ==========================================
// CONFIGURAÇÕES
// ==========================================

const enderecoInicial = {
  cep: "",
  rua: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",
};

const formatarPreco = (valor) =>
  Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

// ==========================================
// COMPONENTE
// ==========================================

const Checkout = () => {
  // CONTEXTOS

  const { cartItems, carrinhoPronto, addtocart, decreaseunit, removeFromCart } =
    useCartContext();

  const { usuario, loadingAuth } = useAuthContext();

  const { showLoading, hideLoading } = useLoading();

  const loadingRef = useRef({
    showLoading,
    hideLoading,
  });

  useEffect(() => {
    loadingRef.current = {
      showLoading,
      hideLoading,
    };
  }, [showLoading, hideLoading]);

  // ESTADOS

  const [produtosBanco, setProdutosBanco] = useState([]);
  const [carregandoProdutos, setCarregandoProdutos] = useState(true);
  const [erroProdutos, setErroProdutos] = useState(null);

  const [pagamento, setPagamento] = useState("pix");

  const [alterarEndereco, setAlterarEndereco] = useState(false);
  const [pedidoFinalizado, setPedidoFinalizado] = useState(false);

  const [endereco, setEndereco] = useState(enderecoInicial);
  const [enderecoTemporario, setEnderecoTemporario] = useState(enderecoInicial);

  // ==========================================
  // IDENTIFICAR PRODUTOS
  // ==========================================

  const chaveIds = Object.keys(cartItems)
    .sort((a, b) => Number(a) - Number(b))
    .join(",");

  // ==========================================
  // CARREGAR ENDEREÇO DO PERFIL
  // ==========================================

  useEffect(() => {
    if (!usuario?.endereco) return;

    const enderecoPerfil = {
      ...enderecoInicial,
      ...usuario.endereco,
    };

    setEndereco(enderecoPerfil);
    setEnderecoTemporario(enderecoPerfil);
  }, [usuario?.endereco]);

  // ==========================================
  // CONSULTAR PRODUTOS NO SUPABASE
  // ==========================================

  useEffect(() => {
    let ativo = true;
    let iniciouLoading = false;

    if (loadingAuth || !carrinhoPronto) return;

    const carregarProdutos = async () => {
      setErroProdutos(null);

      if (!chaveIds) {
        setProdutosBanco([]);
        setCarregandoProdutos(false);
        return;
      }

      setCarregandoProdutos(true);

      loadingRef.current.showLoading("Carregando produtos do pedido...");

      iniciouLoading = true;

      try {
        const ids = chaveIds.split(",").map(Number);

        const dados = await buscarProdutosCarrinho(ids);

        if (!ativo) return;

        setProdutosBanco(dados);
        setErroProdutos(null);
      } catch (error) {
        console.error("Erro ao consultar produtos do Checkout:", error);

        if (ativo) {
          setProdutosBanco([]);
          setErroProdutos("Não foi possível carregar os produtos do pedido.");
        }
      } finally {
        if (ativo) {
          setCarregandoProdutos(false);
        }

        if (iniciouLoading) {
          loadingRef.current.hideLoading();
        }
      }
    };

    carregarProdutos();

    return () => {
      ativo = false;
    };
  }, [chaveIds, carrinhoPronto, loadingAuth]);

  // ==========================================
  // MONTAR PRODUTOS
  // ==========================================

  const produtos = produtosBanco
    .map((produto) => ({
      ...produto,
      quantidade: Number(cartItems[produto.id] || 0),
    }))
    .filter((produto) => produto.quantidade > 0);

  // ==========================================
  // CALCULAR VALORES
  // ==========================================

  const subtotal = produtos.reduce(
    (total, produto) => total + Number(produto.price) * produto.quantidade,
    0,
  );

  const frete = 0;
  const total = subtotal + frete;

  const quantidadeTotal = produtos.reduce(
    (total, produto) => total + produto.quantidade,
    0,
  );

  // ==========================================
  // VALIDAÇÕES
  // ==========================================

  const enderecoValido =
    ["cep", "rua", "numero", "bairro", "cidade", "estado"].every(
      (campo) => String(endereco?.[campo] ?? "").trim().length > 0,
    ) && String(endereco?.cep ?? "").replace(/\D/g, "").length === 8;

  const estoqueValido = produtos.every(
    (produto) =>
      produto.active === true &&
      produto.quantidade > 0 &&
      produto.quantidade <= Number(produto.stock),
  );

  const quantidadeIds = Object.keys(cartItems).length;

  const produtosCompletos =
    quantidadeIds > 0 && produtosBanco.length === quantidadeIds;

  const aguardandoDados = loadingAuth || !carrinhoPronto || carregandoProdutos;

  const podeFinalizar =
    !aguardandoDados &&
    !erroProdutos &&
    produtosCompletos &&
    produtos.length > 0 &&
    enderecoValido &&
    estoqueValido;

  // ==========================================
  // ENDEREÇO
  // ==========================================

  const abrirEndereco = () => {
    setEnderecoTemporario({ ...endereco });
    setAlterarEndereco(true);
  };

  const atualizarEndereco = (campo, valor) => {
    setEnderecoTemporario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  const selecionarEnderecoPrincipal = () => {
    if (!usuario?.endereco) return;

    setEnderecoTemporario({
      ...enderecoInicial,
      ...usuario.endereco,
    });
  };

  const salvarEndereco = (e) => {
    e.preventDefault();

    setEndereco({ ...enderecoTemporario });
    setAlterarEndereco(false);
  };

  // ==========================================
  // FINALIZAÇÃO SIMULADA
  // ==========================================

  const finalizarPedido = () => {
    if (!podeFinalizar) return;

    setPedidoFinalizado(true);
  };

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  if (aguardandoDados) {
    return <main className="flex-1 min-h-0 bg-slate-100" />;
  }

  // ==========================================
  // ERRO
  // ==========================================

  if (erroProdutos) {
    return (
      <main className="flex-1 bg-slate-100 flex flex-col items-center justify-center gap-3 p-4">
        <h1 className="text-xl font-bold text-red-600">
          Erro ao carregar pedido
        </h1>

        <p className="text-sm text-slate-600 text-center">{erroProdutos}</p>
      </main>
    );
  }

  // ==========================================
  // PEDIDO FINALIZADO
  // ==========================================

  if (pedidoFinalizado) {
    return (
      <main className="flex-1 bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full">
          <FontAwesomeIcon
            icon={faCheckCircle}
            className="text-green-600 text-6xl mb-5"
          />

          <h1 className="text-2xl font-bold text-slate-950">
            Pedido realizado!
          </h1>

          <p className="text-slate-500 mt-3 text-sm">
            Obrigado pela preferência,{" "}
            {usuario?.nome?.split(" ")[0] || "Cliente"}!
          </p>

          <div className="bg-slate-100 rounded-lg p-4 my-5">
            <p className="text-sm text-slate-500">Valor do pedido</p>

            <p className="text-2xl font-bold text-green-700">
              {formatarPreco(total)}
            </p>

            <p className="text-sm uppercase mt-2">
              Pagamento: {pagamento === "cartao" ? "Cartão" : "PIX"}
            </p>
          </div>

          <p className="text-xs text-slate-500">
            Pedido simulado. Nenhum pagamento foi realizado.
          </p>
        </div>
      </main>
    );
  }

  // ==========================================
  // CARRINHO VAZIO
  // ==========================================

  if (quantidadeIds === 0) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center bg-slate-100 gap-4">
        <FontAwesomeIcon
          icon={faShoppingBag}
          className="text-5xl text-slate-400"
        />

        <h1 className="text-2xl font-bold text-slate-900">
          Seu carrinho está vazio
        </h1>
      </main>
    );
  }

  // ==========================================
  // CHECKOUT
  // ==========================================

  return (
    <main
      className="
        bg-slate-100
        flex-1 min-h-0
        overflow-hidden
        flex flex-col
      "
    >
      {/* TÍTULO */}

      <div className="w-full max-w-7xl mx-auto px-4 py-2 shrink-0">
        <h1 className="text-xl md:text-2xl font-bold text-slate-950">
          Finalizar compra
        </h1>
      </div>

      {/* CONTEÚDO PRINCIPAL */}

      <div className="flex-1 min-h-0 w-full max-w-7xl mx-auto px-4 pb-3 overflow-y-auto lg:overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-3 lg:h-full">
          {/* COLUNA ESQUERDA */}

          <div className="lg:col-span-3 flex flex-col gap-3 min-h-0 lg:overflow-y-auto lg:pr-2">
            {/* COMPRADOR + ENDEREÇO */}

            <section className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <CheckoutBuyer usuario={usuario} />

                <CheckoutAddress
                  endereco={endereco}
                  enderecoValido={enderecoValido}
                  onAlterarEndereco={abrirEndereco}
                />
              </div>
            </section>

            {/* PAGAMENTO */}

            <section className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
              <h2 className="font-semibold text-slate-900 mb-3">
                Forma de pagamento
              </h2>

              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    id: "pix",
                    nome: "PIX",
                    icon: faPix,
                  },
                  {
                    id: "cartao",
                    nome: "Cartão",
                    icon: faCreditCard,
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPagamento(item.id)}
                    aria-pressed={pagamento === item.id}
                    className={`border rounded-lg px-4 py-3 flex items-center justify-center gap-3 text-sm font-medium cursor-pointer transition duration-300 ${
                      pagamento === item.id
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <FontAwesomeIcon icon={item.icon} size="lg" />

                    {item.nome}
                  </button>
                ))}
              </div>

              <p className="text-xs text-slate-500 mt-3">
                Pagamento demonstrativo.
              </p>
            </section>
          </div>

          {/* COLUNA DIREITA */}

          <div className="lg:col-span-2 min-h-0 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col">
            {/* RESUMO */}

            <div className="p-4 border-b border-slate-200 shrink-0">
              <h2 className="font-semibold text-slate-900">Resumo do pedido</h2>

              <p className="text-sm text-slate-500">
                {quantidadeTotal} item(ns)
              </p>
            </div>

            {/* PRODUTOS */}

            <CheckoutProducts
              produtos={produtos}
              onAdicionar={addtocart}
              onDiminuir={decreaseunit}
              onRemover={removeFromCart}
            />

            {/* SUBTOTAL E FRETE */}

            <CheckoutSummary modo="valores" subtotal={subtotal} frete={frete} />
          </div>
        </div>
      </div>

      {/* RODAPÉ FIXO */}

      <CheckoutSummary
        modo="rodape"
        total={total}
        enderecoValido={enderecoValido}
        estoqueValido={estoqueValido}
        podeFinalizar={podeFinalizar}
        onFinalizar={finalizarPedido}
      />

      {/* MODAL DE ENDEREÇO */}

      {alterarEndereco && (
        <CheckoutAddressModal
          usuario={usuario}
          enderecoTemporario={enderecoTemporario}
          onAtualizarEndereco={atualizarEndereco}
          onSelecionarEnderecoPrincipal={selecionarEnderecoPrincipal}
          onSalvar={salvarEndereco}
          onCancelar={() => setAlterarEndereco(false)}
        />
      )}
    </main>
  );
};

export default Checkout;
