import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import CheckoutBuyer from "./CheckoutBuyer";
import CheckoutAddress from "./CheckoutAddress";
import CheckoutAddressModal from "./CheckoutAddressModal";
import CheckoutProducts from "./CheckoutProducts";
import CheckoutSummary from "./CheckoutSummary";

import { useLoading } from "../../contexts/LoadingContext";
import { useCartContext } from "../../contexts/CartContext";
import { useAuthContext } from "../../contexts/AuthContext";

import { buscarProdutosCarrinho } from "../../services/produtosService";
import { criarPedido } from "../../services/pedidosService";
import { calcularValoresProduto, calcularTotaisVenda } from "../../utils/precosVenda";

import {
  consultarFretePorCep,
  limparCep,
  normalizarLocalidade,
  formatarPrevisaoEntrega,
} from "../../services/freteService";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faCreditCard,
  faCheckCircle,
  faShoppingBag,
  faTruckFast,
  faCalendarDays,
  faLocationDot,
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

// QUADRO EXTERNO
const checkoutCardClass =
  "w-full min-w-0 lg:h-full rounded-xl border border-white/15 bg-[#353537] p-2.5 sm:p-3 text-white flex flex-col";

// QUADROS INTERNOS
const checkoutInnerClass =
  "w-full min-w-0 h-full rounded-xl border border-white/15 p-3 sm:p-4";

// ==========================================
// GERAR IDENTIFICADOR DA REQUISIÇÃO
// ==========================================

const gerarRequisicaoId = () => {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16));

  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;

  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

const Checkout = () => {
  const navigate = useNavigate();

  // ========================================
  // CONTEXTOS
  // ========================================

  const {
    cartItems,
    carrinhoPronto,
    sincronizandoCarrinho,
    erroCarrinho,
    atualizarCarrinho,
    addtocart,
    decreaseunit,
    removeFromCart,
  } = useCartContext();

  const { usuario, loadingAuth } = useAuthContext();

  const { showLoading, hideLoading, withLoading } = useLoading();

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

  // ========================================
  // ESTADOS
  // ========================================

  const [produtosBanco, setProdutosBanco] = useState([]);
  const [carregandoProdutos, setCarregandoProdutos] = useState(true);
  const [erroProdutos, setErroProdutos] = useState(null);

  const [pagamento, setPagamento] = useState("pix");

  const [alterarEndereco, setAlterarEndereco] = useState(false);

  const [endereco, setEndereco] = useState(enderecoInicial);

  const [enderecoTemporario, setEnderecoTemporario] = useState(enderecoInicial);

  const [consultaFrete, setConsultaFrete] = useState(null);
  const [tentativaFrete, setTentativaFrete] = useState(0);

  const [pedidoFinalizado, setPedidoFinalizado] = useState(null);
  const [enviandoPedido, setEnviandoPedido] = useState(false);
  const [erroPedido, setErroPedido] = useState(null);

  const enviandoRef = useRef(false);
  const tentativaRef = useRef(null);

  const usuarioAtualRef = useRef(usuario?.id);
  usuarioAtualRef.current = usuario?.id;

  // ========================================
  // IDENTIFICAR PRODUTOS
  // ========================================

  const chaveIds = Object.keys(cartItems)
    .sort((a, b) => Number(a) - Number(b))
    .join(",");

  // ========================================
  // CARREGAR ENDEREÇO
  // ========================================

  useEffect(() => {
    if (!usuario?.endereco) return;

    const enderecoPerfil = {
      ...enderecoInicial,
      ...usuario.endereco,
    };

    setEndereco(enderecoPerfil);
    setEnderecoTemporario(enderecoPerfil);
  }, [usuario?.endereco]);

  // ========================================
  // CONSULTAR PRODUTOS
  // ========================================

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

  // ========================================
  // MONTAR PRODUTOS
  // ========================================

  const produtos = produtosBanco
    .map((produto) => {
      const quantidade = Number(cartItems[produto.id] || 0);
      return {
        ...produto,
        quantidade,
        valoresVenda: calcularValoresProduto(produto, pagamento, quantidade),
      };
    })
    .filter((produto) => produto.quantidade > 0);

  // ========================================
  // CALCULAR VALORES
  // ========================================

  const totaisVenda = calcularTotaisVenda(produtos);
  const precosValidos = totaisVenda !== null;
  const subtotal = totaisVenda?.subtotal ?? 0;
  const subtotalOriginal = totaisVenda?.subtotalOriginal ?? 0;
  const descontoPix = totaisVenda?.descontoPix ?? 0;

  const quantidadeTotal = produtos.reduce(
    (total, produto) => total + produto.quantidade,
    0,
  );

  // ========================================
  // VALIDAR ENDEREÇO
  // ========================================

  const enderecoValido =
    ["cep", "rua", "numero", "bairro", "cidade", "estado"].every(
      (campo) => String(endereco?.[campo] ?? "").trim().length > 0,
    ) && limparCep(endereco?.cep).length === 8;

  // ========================================
  // IDENTIFICAR DESTINO
  // ========================================

  const cepEntrega = limparCep(endereco.cep);

  const cidadeEntrega = normalizarLocalidade(endereco.cidade);

  const ufEntrega = normalizarLocalidade(endereco.estado);

  const chaveFrete = enderecoValido
    ? `${cepEntrega}|${cidadeEntrega}|${ufEntrega}|${tentativaFrete}`
    : null;

  // ========================================
  // CONSULTAR FRETE DINÂMICO
  // ========================================

  useEffect(() => {
    if (!chaveFrete || loadingAuth) return;

    const controller = new AbortController();

    let ativo = true;

    const timeout = setTimeout(() => {
      controller.abort();
    }, 12000);

    const verificarFrete = async () => {
      try {
        let resultado = await consultarFretePorCep(cepEntrega, {
          signal: controller.signal,
        });

        if (
          resultado.tipo !== "erro" &&
          (normalizarLocalidade(resultado.cidade) !== cidadeEntrega ||
            normalizarLocalidade(resultado.uf) !== ufEntrega)
        ) {
          resultado = {
            tipo: "erro",
            mensagem:
              "A cidade ou UF do endereço não corresponde ao CEP. Corrija o endereço.",
          };
        }

        if (ativo) {
          setConsultaFrete({
            chave: chaveFrete,
            ...resultado,
          });
        }
      } catch (error) {
        if (ativo) {
          setConsultaFrete({
            chave: chaveFrete,
            tipo: "erro",
            mensagem: controller.signal.aborted
              ? "A consulta demorou demais. Tente novamente."
              : "Não foi possível consultar o frete. Tente novamente.",
          });
        }
      } finally {
        clearTimeout(timeout);
      }
    };

    verificarFrete();

    return () => {
      ativo = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [chaveFrete, cepEntrega, cidadeEntrega, ufEntrega, loadingAuth]);

  // ========================================
  // RESULTADO DO FRETE
  // ========================================

  const resultadoFrete = !chaveFrete
    ? {
        tipo: "pendente",
        mensagem: "Informe o endereço de entrega.",
      }
    : consultaFrete?.chave === chaveFrete
      ? consultaFrete
      : {
          tipo: "consultando",
          mensagem: "Consultando condições de entrega...",
        };

  const freteGratis = resultadoFrete.tipo === "gratis";
  const freteManual = resultadoFrete.tipo === "manual";

  const necessitaCotacao = resultadoFrete.tipo === "vendedor";

  const frete = freteGratis || freteManual ? 0 : null;

  const total = freteGratis ? subtotal : null;

  // ========================================
  // VALIDAÇÕES
  // ========================================

  const estoqueValido = produtos.every(
    (produto) =>
      produto.active === true &&
      produto.quantidade > 0 &&
      produto.quantidade <= Number(produto.stock),
  );

  const quantidadeIds = Object.keys(cartItems).length;

  const produtosCompletos =
    quantidadeIds > 0 &&
    produtos.length === quantidadeIds &&
    Object.keys(cartItems).every((id) =>
      produtos.some((produto) => String(produto.id) === id),
    );

  const aguardandoDados = loadingAuth || !carrinhoPronto || carregandoProdutos;

  const pedidoValido =
    !aguardandoDados &&
    !sincronizandoCarrinho &&
    !erroCarrinho &&
    !enviandoPedido &&
    !erroProdutos &&
    produtosCompletos &&
    precosValidos &&
    produtos.length > 0 &&
    enderecoValido &&
    estoqueValido;

  const podeFinalizar = pedidoValido && freteGratis;

  const podeSolicitarCotacao = pedidoValido && necessitaCotacao;

  const aguardandoDefinicaoManual = pedidoValido && freteManual;

  const tentarFreteNovamente = () => {
    setTentativaFrete((anterior) => anterior + 1);
  };

  // ========================================
  // ENDEREÇO
  // ========================================

  const cancelarEndereco = useCallback(() => {
    setAlterarEndereco(false);
  }, []);

  const abrirEndereco = () => {
    if (enviandoRef.current) return;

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

  // ========================================
  // REGISTRAR PEDIDO
  // ========================================

  const enviarPedido = async (tipoFrete) => {
    const autorizado =
      tipoFrete === "gratis" ? podeFinalizar : podeSolicitarCotacao;

    if (enviandoRef.current || !autorizado) return;

    enviandoRef.current = true;
    setEnviandoPedido(true);
    setErroPedido(null);

    const usuarioId = usuario?.id;

    try {
      const enderecoPedido = Object.fromEntries(
        Object.entries(enderecoInicial).map(([campo]) => [
          campo,
          String(endereco[campo] ?? "").trim(),
        ]),
      );

      const dados = {
        endereco: enderecoPedido,
        pagamento,
        carrinho: cartItems,
        subtotal: Number(subtotal.toFixed(2)),
        tipoFrete,
      };

      const assinatura = JSON.stringify([usuarioId, dados]);

      if (tentativaRef.current?.assinatura !== assinatura) {
        tentativaRef.current = {
          assinatura,
          id: gerarRequisicaoId(),
        };
      }

      const pedido = await withLoading(() => criarPedido({
        ...dados,
        requisicaoId: tentativaRef.current.id,
      }), "Registrando pedido...");

      if (usuarioAtualRef.current !== usuarioId) return;

      setPedidoFinalizado(pedido);
      tentativaRef.current = null;

      await atualizarCarrinho();
    } catch (error) {
      console.error("Erro ao registrar pedido:", error);

      if (usuarioAtualRef.current === usuarioId) {
        setErroPedido(
          error.message ||
            "Não foi possível criar o pedido. Confira Minhas compras antes de tentar novamente.",
        );
      }
    } finally {
      enviandoRef.current = false;
      setEnviandoPedido(false);
    }
  };

  const finalizarPedido = () => enviarPedido("gratis");

  const solicitarCotacao = () => enviarPedido("cotacao");

  // ========================================
  // PEDIDO REGISTRADO
  // ========================================

  if (pedidoFinalizado && pedidoFinalizado.usuario_id === usuario?.id) {
    const cotacao = pedidoFinalizado.status === "aguardando_cotacao";

    return (
      <main className="flex-1 bg-[#303032] flex items-center justify-center p-4">
        <div className="bg-[#353537] border border-white/15 rounded-2xl shadow-lg p-8 text-center max-w-md w-full space-y-4 text-white">
          <FontAwesomeIcon
            icon={faCheckCircle}
            className="text-green-400 text-6xl"
          />

          <h1 className="text-2xl font-bold">
            {cotacao ? "Cotação solicitada!" : "Pedido registrado!"}
          </h1>

          <p>Pedido #{pedidoFinalizado.id}</p>

          <p className="text-sm text-slate-300">
            {cotacao
              ? "O vendedor informará o valor do frete e a previsão de entrega. Acompanhe em Minhas compras."
              : "Seu pedido está aguardando pagamento. A integração de pagamento ainda está em desenvolvimento."}
          </p>

          <p className="font-bold text-green-400">
            {formatarPreco(pedidoFinalizado.total ?? pedidoFinalizado.subtotal)}

            {cotacao ? " (sem frete)" : ""}
          </p>

          <button
            type="button"
            onClick={() => navigate("/history", { replace: true })}
            className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-5 py-3 w-full cursor-pointer"
          >
            Minhas compras
          </button>
        </div>
      </main>
    );
  }

  // ========================================
  // ERRO NO CARRINHO
  // ========================================

  if (erroCarrinho) {
    return (
      <main className="flex-1 p-4 flex flex-col items-center justify-center gap-3 bg-[#303032]">
        <p role="alert" className="text-red-300">
          {erroCarrinho}
        </p>

        <button
          type="button"
          disabled={sincronizandoCarrinho}
          onClick={atualizarCarrinho}
          className="bg-amber-600 text-white px-4 py-2 rounded-lg"
        >
          Tentar novamente
        </button>
      </main>
    );
  }

  // ========================================
  // AGUARDANDO PRODUTOS
  // ========================================

  if (aguardandoDados) {
    return <main className="flex-1 min-h-0 bg-[#303032]" />;
  }

  // ========================================
  // ERRO NOS PRODUTOS
  // ========================================

  if (erroProdutos) {
    return (
      <main className="flex-1 bg-[#303032] flex flex-col items-center justify-center gap-3 p-4">
        <h1 className="text-xl font-bold text-red-300">
          Erro ao carregar pedido
        </h1>

        <p className="text-sm text-slate-300 text-center">{erroProdutos}</p>
      </main>
    );
  }

  // ========================================
  // CARRINHO VAZIO
  // ========================================

  if (quantidadeIds === 0) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center bg-[#303032] gap-4">
        <FontAwesomeIcon
          icon={faShoppingBag}
          className="text-5xl text-slate-400"
        />

        <h1 className="text-2xl font-bold text-white">
          Seu carrinho está vazio
        </h1>
      </main>
    );
  }

  // ========================================
  // CHECKOUT
  // ========================================

  return (
    <main className="bg-[#303032] flex-1 min-h-0 overflow-hidden flex flex-col">
      {/* TÍTULO */}

      <div className="w-full max-w-7xl mx-auto px-3 py-1.5 shrink-0 text-center">
        <h1 className="text-xl md:text-2xl font-bold text-white">
          Finalizar compra
        </h1>
      </div>

      {/* CONTEÚDO PRINCIPAL */}

      <div className="flex-1 min-h-0 w-full max-w-7xl mx-auto px-2 sm:px-4 pb-2 overflow-y-auto lg:overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-3 lg:h-full">
          {/* ================================= */}
          {/* COLUNA ESQUERDA */}
          {/* ================================= */}

          <div className="lg:col-span-3 min-w-0 min-h-0 lg:h-full lg:pr-2">
            {/* QUADRO EXTERNO */}

            <section className={checkoutCardClass}>
              {/* GRADE ÚNICA DOS QUATRO QUADROS */}

              <div
                className="
                    grid grid-cols-1 xl:grid-cols-2
                    gap-3
                    items-stretch
                    flex-1 min-h-0
                    lg:grid-rows-2
                  "
              >
                {/* ============================ */}
                {/* 1. DADOS DO COMPRADOR */}
                {/* ============================ */}

                <div className={checkoutInnerClass}>
                  <CheckoutBuyer usuario={usuario} />
                </div>

                {/* ============================ */}
                {/* 2. ENDEREÇO DE ENTREGA */}
                {/* ============================ */}

                <div className={checkoutInnerClass}>
                  <CheckoutAddress
                    endereco={endereco}
                    enderecoValido={enderecoValido}
                    onAlterarEndereco={abrirEndereco}
                  />
                </div>

                {/* ============================ */}
                {/* 3. ENTREGA DO PEDIDO */}
                {/* ============================ */}

                <div className={checkoutInnerClass}>
                  <h2 className="font-semibold text-sm flex items-center gap-2 mb-3">
                    <FontAwesomeIcon icon={faTruckFast} />
                    Entrega do pedido
                  </h2>

                  <div className="space-y-1.5 text-sm">
                    {resultadoFrete.tipo === "gratis" ? (
                      <>
                        <p className="text-green-400 font-semibold">
                          Frete grátis
                        </p>

                        <p className="text-xs text-slate-300 flex items-center gap-2">
                          <FontAwesomeIcon
                            icon={faLocationDot}
                            className="text-amber-400"
                          />
                          {resultadoFrete.cidade} - {resultadoFrete.uf}
                        </p>

                        <p className="text-xs flex items-start gap-2">
                          <FontAwesomeIcon
                            icon={faCalendarDays}
                            className="text-amber-400 mt-0.5"
                          />

                          <span>
                            Previsão:{" "}
                            <span className="font-semibold text-green-400 capitalize">
                              {formatarPrevisaoEntrega(
                                resultadoFrete.dataEntrega,
                              )}
                            </span>
                          </span>
                        </p>
                      </>
                    ) : resultadoFrete.tipo === "manual" ? (
                      <>
                        <p className="text-green-400 font-semibold">
                          Frete grátis
                        </p>

                        <p className="text-xs text-amber-300">
                          Previsão a definir pela administração.
                        </p>
                      </>
                    ) : resultadoFrete.tipo === "vendedor" ? (
                      <p className="text-xs text-amber-300">
                        Frete e previsão mediante cotação.
                      </p>
                    ) : resultadoFrete.tipo === "consultando" ? (
                      <p role="status" className="text-xs text-slate-300">
                        Consultando condições de entrega...
                      </p>
                    ) : resultadoFrete.tipo === "pendente" ? (
                      <p className="text-xs text-slate-300">
                        Informe o endereço de entrega.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs text-red-300">
                          {resultadoFrete.mensagem}
                        </p>

                        <button
                          type="button"
                          onClick={tentarFreteNovamente}
                          className="text-xs text-amber-400 underline cursor-pointer"
                        >
                          Tentar novamente
                        </button>
                      </div>
                    )}
                  </div>

                  {aguardandoDefinicaoManual && (
                    <p className="text-xs text-amber-300 mt-2">
                      A data de entrega precisa ser definida pela administração.
                    </p>
                  )}
                </div>

                {/* ============================ */}
                {/* 4. FORMA DE PAGAMENTO */}
                {/* ============================ */}

                <div className={checkoutInnerClass}>
                  <h2 className="font-semibold text-sm mb-3">
                    Forma de pagamento
                  </h2>

                  <div className="grid grid-cols-2 gap-2">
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
                        disabled={enviandoPedido}
                        onClick={() => setPagamento(item.id)}
                        aria-pressed={pagamento === item.id}
                        className={`rounded-lg border px-2 py-2 flex items-center justify-center gap-2 text-xs font-medium transition disabled:opacity-50 cursor-pointer ${
                          pagamento === item.id
                            ? "border-amber-500 bg-amber-500/10 text-amber-300"
                            : "border-white/20 bg-white/5 text-white hover:bg-white/10"
                        }`}
                      >
                        <FontAwesomeIcon icon={item.icon} />

                        {item.nome}
                      </button>
                    ))}
                  </div>

                  <p className="text-[11px] text-slate-400 mt-3">
                    Pagamento via Mercado Pago em desenvolvimento.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* ================================= */}
          {/* COLUNA DIREITA */}
          {/* ================================= */}

          <div className="lg:col-span-2 min-w-0 min-h-0 bg-[#353537] border border-white/15 rounded-xl flex flex-col text-white">
            {/* RESUMO */}

            <div className="px-3 py-2 border-b border-white/15 shrink-0">
              <h2 className="font-semibold text-sm">Resumo do pedido</h2>

              <p className="text-xs text-slate-400 mt-1">
                {quantidadeTotal} item(ns)
              </p>
            </div>

            {/* PRODUTOS */}

            <CheckoutProducts
              produtos={produtos}
              onAdicionar={(id) => !enviandoRef.current && addtocart(id)}
              onDiminuir={(id) => !enviandoRef.current && decreaseunit(id)}
              onRemover={(id) => !enviandoRef.current && removeFromCart(id)}
            />

            {/* SUBTOTAL E FRETE */}

            <CheckoutSummary
              modo="valores"
              subtotal={subtotal}
              subtotalOriginal={subtotalOriginal}
              descontoPix={descontoPix}
              precosValidos={precosValidos}
              frete={frete}
              resultadoFrete={resultadoFrete}
              onTentarFrete={tentarFreteNovamente}
            />
          </div>
        </div>
      </div>

      {/* ERRO AO REGISTRAR PEDIDO */}

      {erroPedido && (
        <div
          role="alert"
          className="px-3 py-2 text-xs text-red-300 bg-red-950/30"
        >
          {erroPedido}

          <button
            type="button"
            className="underline ml-2"
            onClick={() => navigate("/history")}
          >
            Conferir Minhas compras
          </button>
        </div>
      )}

      {/* REGISTRANDO PEDIDO */}

      {enviandoPedido && (
        <p role="status" className="px-3 py-2 text-xs text-white">
          Registrando pedido...
        </p>
      )}

      {/* RODAPÉ FIXO */}

      <CheckoutSummary
        modo="rodape"
        total={total}
        subtotal={subtotal}
        precosValidos={precosValidos}
        resultadoFrete={resultadoFrete}
        podeSolicitarCotacao={podeSolicitarCotacao}
        onSolicitarCotacao={solicitarCotacao}
        produtosCompletos={produtosCompletos}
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
          onCancelar={cancelarEndereco}
        />
      )}
    </main>
  );
};

export default Checkout;
