import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { criarPedido } from "../../services/pedidosService";
import { consultarFretePorCep, limparCep, normalizarLocalidade } from "../../services/freteService";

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

// UUID também funciona em acesso local por IP (HTTP).
const gerarRequisicaoId = () => {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
};

// ==========================================
// COMPONENTE
// ==========================================

const Checkout = () => {
  // CONTEXTOS

  const { cartItems, carrinhoPronto, sincronizandoCarrinho, erroCarrinho, atualizarCarrinho, addtocart, decreaseunit, removeFromCart } =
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
  const navigate = useNavigate();
  const [pedidoFinalizado, setPedidoFinalizado] = useState(null);
  const [enviandoPedido, setEnviandoPedido] = useState(false);
  const [erroPedido, setErroPedido] = useState(null);
  const enviandoRef = useRef(false);
  const tentativaRef = useRef(null);
  const usuarioAtualRef = useRef(usuario?.id);
  usuarioAtualRef.current = usuario?.id;

  const [endereco, setEndereco] = useState(enderecoInicial);
  const [enderecoTemporario, setEnderecoTemporario] = useState(enderecoInicial);
  const [consultaFrete, setConsultaFrete] = useState(null);
  const [tentativaFrete, setTentativaFrete] = useState(0);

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

  // CONSULTA AUTOMÁTICA DE FRETE — vinculada ao endereço vigente.
  const cepEntrega = limparCep(endereco.cep);
  const cidadeEntrega = normalizarLocalidade(endereco.cidade);
  const ufEntrega = normalizarLocalidade(endereco.estado);
  const chaveFrete = enderecoValido ? `${cepEntrega}|${cidadeEntrega}|${ufEntrega}|${tentativaFrete}` : null;

  useEffect(() => {
    if (!chaveFrete || loadingAuth) return;

    const controller = new AbortController();
    let ativo = true;
    const timeout = setTimeout(() => controller.abort(), 12000);

    const verificarFrete = async () => {
      try {
        let resultado = await consultarFretePorCep(cepEntrega, { signal: controller.signal });
        if (resultado.tipo !== "erro" &&
          (normalizarLocalidade(resultado.cidade) !== cidadeEntrega || normalizarLocalidade(resultado.uf) !== ufEntrega)) {
          resultado = { tipo: "erro", mensagem: "A cidade ou UF do endereço não corresponde ao CEP. Corrija o endereço." };
        }
        if (ativo) setConsultaFrete({ chave: chaveFrete, ...resultado });
      } catch {
        if (ativo) setConsultaFrete({ chave: chaveFrete, tipo: "erro", mensagem: "Não foi possível consultar o frete. Tente novamente." });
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

  const resultadoFrete = !chaveFrete ? { tipo: "pendente", mensagem: "Informe o endereço de entrega." }
    : consultaFrete?.chave === chaveFrete ? consultaFrete
    : { tipo: "consultando", mensagem: "Consultando disponibilidade de entrega..." };

  const freteGratis = resultadoFrete.tipo === "gratis";
  const frete = freteGratis ? 0 : null;
  const total = freteGratis ? subtotal : null;

  const estoqueValido = produtos.every(
    (produto) =>
      produto.active === true &&
      produto.quantidade > 0 &&
      produto.quantidade <= Number(produto.stock),
  );

  const quantidadeIds = Object.keys(cartItems).length;

  const produtosCompletos =
    quantidadeIds > 0 && produtos.length === quantidadeIds && Object.keys(cartItems).every((id) => produtos.some((produto) => String(produto.id) === id));

  const aguardandoDados = loadingAuth || !carrinhoPronto || carregandoProdutos;

  const pedidoValido =
    !aguardandoDados && !sincronizandoCarrinho && !erroCarrinho && !enviandoPedido &&
    !erroProdutos &&
    produtosCompletos &&
    produtos.length > 0 &&
    enderecoValido &&
    estoqueValido;

  const podeFinalizar = pedidoValido && freteGratis;
  const podeSolicitarCotacao = pedidoValido && resultadoFrete.tipo === "vendedor";

  const tentarFreteNovamente = () => setTentativaFrete((anterior) => anterior + 1);
  const cancelarEndereco = useCallback(() => setAlterarEndereco(false), []);
  // ==========================================
  // ENDEREÇO
  // ==========================================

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

  // ==========================================
  // REGISTRAR PEDIDO NO SUPABASE
  // ==========================================

  const enviarPedido = async (tipoFrete) => {
    if (enviandoRef.current || !(tipoFrete === "gratis" ? podeFinalizar : podeSolicitarCotacao)) return;
    enviandoRef.current = true;
    setEnviandoPedido(true);
    setErroPedido(null);
    const usuarioId = usuario?.id;
    try {
      const enderecoPedido = Object.fromEntries(Object.entries(enderecoInicial).map(([campo]) => [campo, String(endereco[campo] ?? "").trim()]));
      const dados = { endereco: enderecoPedido, pagamento, carrinho: cartItems, subtotal: Number(subtotal.toFixed(2)), tipoFrete };
      const assinatura = JSON.stringify([usuarioId, dados]);
      if (tentativaRef.current?.assinatura !== assinatura) {
        tentativaRef.current = { assinatura, id: gerarRequisicaoId() };
      }
      const pedido = await criarPedido({ ...dados, requisicaoId: tentativaRef.current.id });
      if (usuarioAtualRef.current !== usuarioId) return;
      setPedidoFinalizado(pedido);
      tentativaRef.current = null;
      // O servidor já removeu os itens na mesma transação. Apenas recarrega o contexto.
      await atualizarCarrinho();
    } catch (error) {
      console.error("Erro ao registrar pedido:", error.message);
      if (usuarioAtualRef.current === usuarioId) setErroPedido(error.message || "Não foi possível criar o pedido. Confira Minhas compras antes de tentar novamente.");
    } finally {
      enviandoRef.current = false;
      setEnviandoPedido(false);
    }
  };
  const finalizarPedido = () => enviarPedido("gratis");
  const solicitarCotacao = () => enviarPedido("cotacao");

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  if (pedidoFinalizado && pedidoFinalizado.usuario_id === usuario?.id) {
    const cotacao = pedidoFinalizado.status === "aguardando_cotacao";
    return (
      <main className="flex-1 bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full space-y-4">
          <FontAwesomeIcon icon={faCheckCircle} className="text-green-600 text-6xl" />
          <h1 className="text-2xl font-bold text-slate-950">{cotacao ? "Cotação solicitada!" : "Pedido registrado!"}</h1>
          <p>Pedido #{pedidoFinalizado.id}</p>
          <p>{cotacao ? "O vendedor informará o valor do frete e a previsão de entrega. Acompanhe em Minhas compras." : "Seu pedido está aguardando pagamento. A integração de pagamento ainda está em desenvolvimento."}</p>
          <p className="font-bold text-green-700">{formatarPreco(pedidoFinalizado.total ?? pedidoFinalizado.subtotal)}{cotacao ? " (sem frete)" : ""}</p>
          <button type="button" onClick={() => navigate("/history", {replace:true})} className="bg-blue-600 text-white rounded-lg px-5 py-3 w-full">Minhas compras</button>
        </div>
      </main>
    );
  }

  if (erroCarrinho) {
    return <main className="flex-1 p-4 flex flex-col items-center justify-center gap-3">
      <p role="alert" className="text-red-600">{erroCarrinho}</p>
      <button type="button" disabled={sincronizandoCarrinho} onClick={atualizarCarrinho} className="bg-blue-600 text-white px-4 py-2 rounded-lg">Tentar novamente</button>
    </main>;
  }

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
                    disabled={enviandoPedido}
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
                Pagamento será disponibilizado após a integração com o Mercado Pago.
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
              onAdicionar={(id) => !enviandoRef.current && addtocart(id)}
              onDiminuir={(id) => !enviandoRef.current && decreaseunit(id)}
              onRemover={(id) => !enviandoRef.current && removeFromCart(id)}
            />

            {/* SUBTOTAL E FRETE */}

            <CheckoutSummary modo="valores" subtotal={subtotal} frete={frete}
              resultadoFrete={resultadoFrete} onTentarFrete={tentarFreteNovamente} />
          </div>
        </div>
      </div>

      {erroPedido && <div role="alert" className="px-4 py-2 text-sm text-red-600">{erroPedido} <button type="button" className="underline" onClick={() => navigate("/history")}>Conferir Minhas compras</button></div>}
      {enviandoPedido && <p role="status" className="px-4 py-2 text-sm">Registrando pedido...</p>}

      {/* RODAPÉ FIXO */}

      <CheckoutSummary
        modo="rodape"
        total={total}
        subtotal={subtotal}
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
