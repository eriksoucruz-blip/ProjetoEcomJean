import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCartPlus, faCreditCard } from "@fortawesome/free-solid-svg-icons";
import { useState, useEffect, useRef } from "react";
import { consultarFretePorCep, limparCep } from "../../services/freteService";
import { useCartContext } from "../../contexts/CartContext";
import { useLoading } from "../../contexts/LoadingContext";
import { useAuthContext } from "../../contexts/AuthContext";
import AdminProductActions from "../../components/AdminProductActions";
import { useNavigate, useLocation } from "react-router-dom";
import ProductActions from "./ProductActions";
import ProductImageCarousel from "./ProductImageCarousel";
import ProductVariantSelector from "./ProductVariantSelector";
import ResultadoFrete from "../../components/Entrega/ResultadoFrete";

const ProductDetailInfo = ({ product }) => {
  const { addtocart, carrinhoPronto, sincronizandoCarrinho } = useCartContext();
  const { autenticado, usuario, loadingAuth } = useAuthContext();
  const location = useLocation();
  const isAdmin =
    autenticado &&
    (usuario?.isAdmin === true ||
      (usuario?.isFuncionario === true &&
        usuario?.permissoes?.includes("ADMIN")));
  const aguardandoCarrinho =
    loadingAuth ||
    (autenticado && (carrinhoPronto === false || sincronizandoCarrinho));

  const { showLoading, hideLoading } = useLoading();

  const [cep, setCep] = useState("");
  const [resultadoFrete, setResultadoFrete] = useState(null);
  const [consultandoFrete, setConsultandoFrete] = useState(false);
  const consultaRef = useRef(null);

  useEffect(
    () => () => {
      if (consultaRef.current) {
        const controller = consultaRef.current;
        consultaRef.current = null;
        controller.abort();
        hideLoading();
      }
    },
    [hideLoading],
  );

  const { price, preco_pix } = product;
  const precoFormatado = Number(price).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const navigate = useNavigate();

  const verificarLogin = () => {
    if (autenticado) return true;
    navigate("/logon", { state: { from: location } });
    return false;
  };

  const comprarAgora = async () => {
    if (
      product.stock <= 0 ||
      !product.active ||
      aguardandoCarrinho ||
      isAdmin ||
      !verificarLogin()
    )
      return;
    if (await addtocart(product.id)) navigate("/checkout");
  };

  const consultarFrete = async () => {
    if (consultandoFrete) return;
    const cepLimpo = limparCep(cep);
    if (cepLimpo.length !== 8) {
      setResultadoFrete({ tipo: "erro", mensagem: "CEP inválido." });
      return;
    }

    const controller = new AbortController();
    consultaRef.current = controller;
    setConsultandoFrete(true);
    setResultadoFrete(null);
    showLoading("Consultando disponibilidade de entrega...");
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const resultado = await consultarFretePorCep(cepLimpo, {
        signal: controller.signal,
      });
      if (consultaRef.current === controller) setResultadoFrete(resultado);
    } catch {
      if (consultaRef.current === controller)
        setResultadoFrete({
          tipo: "erro",
          mensagem: "Consulta interrompida. Tente novamente.",
        });
    } finally {
      clearTimeout(timeout);
      if (consultaRef.current === controller) {
        consultaRef.current = null;
        setConsultandoFrete(false);
        hideLoading();
      }
    }
  };

  const adicionarCarrinho = async () => {
    if (
      product.stock <= 0 ||
      !product.active ||
      aguardandoCarrinho ||
      isAdmin ||
      !verificarLogin()
    )
      return;
    await addtocart(product.id);
  };

  const pix = preco_pix == null ? null : Number(preco_pix);
  const temDesconto =
    pix !== null && Number.isFinite(pix) && pix > 0 && pix < Number(price);
  const precoPixFormatado = temDesconto
    ? pix.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    : null;
  const percentual = temDesconto
    ? (((Number(price) - pix) / Number(price)) * 100).toLocaleString("pt-BR", {
        maximumFractionDigits: 2,
      })
    : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-stone-100 rounded-xl shadow-md p-6">
      {/* COLUNA ESQUERDA: IMAGENS E VARIAÇÕES */}
      <div className="flex flex-col gap-4 w-full min-w-0">
        {/* CARROSSEL */}

        <div className="flex justify-center items-center w-full">
          <ProductImageCarousel key={product.id} product={product} />
        </div>

        {/* VARIAÇÕES DO PRODUTO */}

        <ProductVariantSelector product={product} />
      </div>

      <div className="flex flex-col justify-center gap-3">
        <p className="text-slate-500 uppercase">{product.brand}</p>

        <h1 className="text-3xl font-bold text-slate-900">{product.name}</h1>

        <p className="text-sm text-slate-500">Código: {product.sku}</p>

        {temDesconto ? (
          <div
            className="space-y-1"
            aria-label={`Preço normal ${precoFormatado}; no Pix ${precoPixFormatado}; ${percentual}% de desconto`}
          >
            <p className="text-sm text-slate-400 line-through">
              {precoFormatado}
            </p>
            <div className="flex flex-wrap items-baseline gap-3">
              <strong className="text-3xl font-bold hmo-price">
                {precoPixFormatado}
              </strong>
              <span className="text-xs font-semibold text-green-600">
                {percentual}% OFF
              </span>
            </div>
            <p className="text-sm font-semibold text-green-600">no Pix</p>
            <p className="text-xs text-slate-400">
              Preço normal para outras formas de pagamento: {precoFormatado}
            </p>
          </div>
        ) : (
          <p className="text-3xl font-bold hmo-price">{precoFormatado}</p>
        )}

        <p className="text-green-600">{product.stock} unidades em estoque</p>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <label
            htmlFor="cep"
            className="block text-sm font-medium text-slate-700 mb-2"
          >
            Calcule o frete e prazo de entrega
          </label>

          <div className="grid grid-cols-2 gap-2 w-auto ">
            <input
              id="cep"
              type="text"
              placeholder="00000-000"
              value={cep}
              disabled={consultandoFrete}
              onChange={(e) => {
                setCep(e.target.value);
                setResultadoFrete(null);
              }}
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 w-auto"
            />

            <button
              type="button"
              onClick={consultarFrete}
              disabled={consultandoFrete}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg cursor-pointer w-auto transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed w-auto"
            >
              Consultar
            </button>
          </div>
          {/* RESULTADO DA CONSULTA */}
          {resultadoFrete && (
            <div className="mt-3">
              <ResultadoFrete resultado={resultadoFrete} compacto />
            </div>
          )}
        </div>
        {loadingAuth ? null : isAdmin ? (
          <AdminProductActions product={product} />
        ) : (
          <>
            <button
              type="button"
              onClick={comprarAgora}
              disabled={
                product.stock <= 0 || !product.active || aguardandoCarrinho
              }
              className="bg-blue-600 hover:bg-blue-700
          text-white rounded-lg p-3 flex items-center
          justify-center gap-2 transition duration-300
          cursor-pointer disabled:opacity-50
          disabled:cursor-not-allowed font-semibold"
            >
              <FontAwesomeIcon icon={faCreditCard} />
              Comprar agora
            </button>
            <button
              type="button"
              className="bg-slate-950 hover:bg-slate-700 text-white rounded-lg p-3 flex items-center justify-center gap-2 transition duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={
                product.stock <= 0 || !product.active || aguardandoCarrinho
              }
              onClick={() => adicionarCarrinho()}
            >
              <FontAwesomeIcon icon={faCartPlus} />
              Adicionar ao carrinho
            </button>
          </>
        )}

        <ProductActions product={product} precoFormatado={precoFormatado} />
      </div>
    </div>
  );
};

export default ProductDetailInfo;
