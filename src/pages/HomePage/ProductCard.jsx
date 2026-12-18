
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

      <p className="hmo-price font-bold text-lg">{precoFormatado}</p>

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
          <AdminProductActions product={{ id, name, sku, stock, active }} compact />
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
