import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCartPlus, faCreditCard } from "@fortawesome/free-solid-svg-icons";

import { useCartContext } from "../../contexts/CartContext";
import { useAuthContext } from "../../contexts/AuthContext";
import AdminProductActions from "../../components/AdminProductActions";
import { Link, useNavigate, useLocation } from "react-router-dom";

const ProductCard = ({
  id,
  name,
  brand,
  image,
  feminine,
  gender,
  price,
  preco_pix,
  stock,
  active,
  sku,
  produtoAgrupado = false,
}) => {
  const { addtocart, carrinhoPronto, sincronizandoCarrinho } = useCartContext();
  const navigate = useNavigate();
  const { autenticado, usuario, loadingAuth } = useAuthContext();
  const location = useLocation();
  const isAdmin =
    autenticado &&
    (usuario?.isAdmin === true ||
      (usuario?.isFuncionario === true &&
        usuario?.permissoes?.includes("ADMIN")));

  const produtoIndisponivel = stock <= 0 || !active;

  // Formatação do preço
  const precoFormatado = Number(price).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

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

  const aguardandoCarrinho =
    loadingAuth ||
    (autenticado && (carrinhoPronto === false || sincronizandoCarrinho));
  const verificarLogin = () => {
    if (autenticado) return true;
    navigate("/logon", { state: { from: location } });
    return false;
  };

  const comprarAgora = async () => {
    if (
      produtoIndisponivel ||
      aguardandoCarrinho ||
      isAdmin ||
      !verificarLogin()
    )
      return;
    if (await addtocart(id)) navigate("/checkout");
  };

  const adicionarCarrinho = async () => {
    if (
      produtoIndisponivel ||
      aguardandoCarrinho ||
      isAdmin ||
      !verificarLogin()
    )
      return;
    await addtocart(id);
  };

  return (
    <article
      className="card-produto
        group
        w-full
        sm:w-80
        bg-stone-100
        rounded-lg
        shadow-md
        p-4
        m-2
        flex
        flex-col
        items-center
        justify-around
        border-2
        border-gray-300"
    >
      {/* Imagem do produto */}
      <Link to={`/ProdutoSelect/${id}`} className="block w-full">
        <img
          src={image}
          className="w-full aspect-[4/3] object-contain rounded-lg
          mb-4 my-3
          cursor-pointer"
          alt={name}
        />
      </Link>

      {/* Informações do produto */}
      <h3 className="font-medium">{name}</h3>

      <p>{brand}</p>

      <p>{gender || (feminine ? "Feminino" : "Masculino")}</p>

      {temDesconto ? (
        <div
          className="w-full text-center space-y-1"
          aria-label={`Preço normal ${precoFormatado}; no Pix ${precoPixFormatado}; ${percentual}% de desconto`}
        >
          <p className="text-xs text-slate-400 line-through">
            {precoFormatado}
          </p>
          <div className="flex flex-wrap items-baseline justify-center gap-2">
            <strong className="hmo-price text-xl sm:text-2xl">
              {precoPixFormatado}
            </strong>
          </div>
          <span className="text-xs font-semibold text-green-600">
            {percentual}% OFF{" "}
            <b className="text-xs font-semibold text-green-600">no Pix</b>
          </span>
        </div>
      ) : (
        <p className="hmo-price font-bold text-lg">{precoFormatado}</p>
      )}

      {/* BOTÕES DE COMPRA */}

      <div className="flex flex-col gap-2 w-full mt-2">
        {produtoAgrupado ? (
          // PRODUTO AGRUPADO

          <Link
            to={`/ProdutoSelect/${id}`}
            className="bg-blue-600 hover:bg-blue-700
            rounded-md text-white transition duration-300
            flex items-center justify-center gap-2
            p-2 w-full text-sm font-medium"
          >
            Ver opções disponíveis
          </Link>
        ) : loadingAuth ? null : isAdmin ? (
          <AdminProductActions
            product={{ id, name, sku, stock, active }}
            compact
          />
        ) : (
          // PRODUTO INDIVIDUAL

          <>
            <button
              type="button"
              disabled={produtoIndisponivel || aguardandoCarrinho}
              onClick={comprarAgora}
              className="bg-blue-600 hover:bg-blue-700
              rounded-md text-white transition duration-300
              flex items-center justify-center gap-2
              p-2 w-full text-sm cursor-pointer
              disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FontAwesomeIcon icon={faCreditCard} />
              Comprar agora
            </button>

            <button
              type="button"
              disabled={produtoIndisponivel || aguardandoCarrinho}
              onClick={adicionarCarrinho}
              className="bg-slate-900 hover:bg-slate-700
              rounded-md text-white transition duration-300
              flex items-center justify-center gap-2
              p-2 w-full text-sm cursor-pointer
              disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FontAwesomeIcon icon={faCartPlus} />
              Adicionar ao carrinho
            </button>
          </>
        )}
      </div>
    </article>
  );
};

export default ProductCard;
