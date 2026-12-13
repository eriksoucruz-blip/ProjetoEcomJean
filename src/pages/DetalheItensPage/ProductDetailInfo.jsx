import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCartPlus, faCreditCard } from "@fortawesome/free-solid-svg-icons";
import { useState } from "react";
import { useCartContext } from "../../contexts/CartContext";
import { useLoading } from "../../contexts/LoadingContext";
import { useAuthContext } from "../../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import ProductActions from "./ProductActions";
import ProductImageCarousel from "./ProductImageCarousel";
import ProductVariantSelector from "./ProductVariantSelector";

const ProductDetailInfo = ({ product }) => {
  const { addtocart } = useCartContext();
  const { autenticado } = useAuthContext();

  const { showLoading, hideLoading } = useLoading();

  const [cep, setCep] = useState("");
  const [resultadoFrete, setResultadoFrete] = useState(null);

  const precoFormatado = product.price.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const navigate = useNavigate();

  const comprarAgora = () => {
    if (product.stock <= 0 || !product.active) return;

    addtocart(product.id);
    navigate("/checkout");
  };

  const consultarFrete = async () => {
    const cepLimpo = cep.replace(/\D/g, "");

    if (cepLimpo.length !== 8) {
      setResultadoFrete({
        tipo: "erro",
        mensagem: "CEP inválido",
      });
      return;
    }

    // Ativa o carregamento global
    showLoading("Consultando disponibilidade de entrega...");

    setResultadoFrete(null);

    try {
      const response = await fetch(
        `https://viacep.com.br/ws/${cepLimpo}/json/`,
      );

      if (!response.ok) {
        throw new Error("Falha na consulta do CEP");
      }

      const endereco = await response.json();

      if (endereco.erro) {
        setResultadoFrete({
          tipo: "erro",
          mensagem: "CEP não encontrado",
        });
        return;
      }

      const cidade = endereco.localidade?.toUpperCase();
      const uf = endereco.uf?.toUpperCase();

      const freteGratis =
        uf === "RJ" && (cidade === "VOLTA REDONDA" || cidade === "BARRA MANSA");

      if (freteGratis) {
        setResultadoFrete({
          tipo: "gratis",
          mensagem: "Frete grátis para sua região 🚚",
        });
      } else {
        setResultadoFrete({
          tipo: "vendedor",
          mensagem:
            "Consulte um vendedor para verificar disponibilidade de entrega.",
        });
      }
    } catch (error) {
      console.error("Erro ao consultar CEP:", error);

      setResultadoFrete({
        tipo: "erro",
        mensagem: "Erro ao consultar CEP. Tente novamente.",
      });
    } finally {
      // Desativa o carregamento, mesmo em caso de erro
      hideLoading();
    }
  };

  const adicionarCarrinho = () => {
    if (!autenticado) {
      navigate("/logon");
      return;
    }

    addtocart(product.id);
  };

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

        <p className="text-3xl font-bold text-green-700">{precoFormatado}</p>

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
              onChange={(e) => setCep(e.target.value)}
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 w-auto"
            />

            <button
              type="button"
              onClick={consultarFrete}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg cursor-pointer w-auto transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed w-auto"
            >
              Consultar
            </button>
          </div>
          {resultadoFrete && (
            <div
              className={`mt-3 p-3 rounded-lg text-sm ${
                resultadoFrete.tipo === "gratis"
                  ? "bg-green-100 text-green-700"
                  : resultadoFrete.tipo === "vendedor"
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-red-100 text-red-700"
              }`}
            >
              {resultadoFrete.mensagem}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={comprarAgora}
          disabled={product.stock <= 0 || !product.active}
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
          disabled={product.stock <= 0 || !product.active}
          onClick={() => adicionarCarrinho()}
        >
          <FontAwesomeIcon icon={faCartPlus} />
          Adicionar ao carrinho
        </button>

        <ProductActions product={product} precoFormatado={precoFormatado} />
      </div>
    </div>
  );
};

export default ProductDetailInfo;
