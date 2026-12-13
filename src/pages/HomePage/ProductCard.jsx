import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCartPlus, faCreditCard } from "@fortawesome/free-solid-svg-icons";

import { useCartContext } from "../../contexts/CartContext";
import { useAuthContext } from "../../contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";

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
  produtoAgrupado = false,
}) => {
  const { addtocart } = useCartContext();
  const navigate = useNavigate();
  const { autenticado } = useAuthContext();

  const produtoIndisponivel = stock <= 0 || !active;

  // Formatação do preço
  const precoFormatado = Number(price).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  // Comprar agora
  const comprarAgora = () => {
    if (produtoIndisponivel) return;

    addtocart(id);
    navigate("/checkout");
  };

  const verificarLogin = async () => {
    if (autenticado) return true;

    const confirmado = await confirm({
      tipo: "info",
      titulo: "Acesse sua conta",
      mensagem:
        "Para adicionar produtos ao carrinho, é necessário entrar na sua conta. Deseja fazer login?",
      textoConfirmar: "Fazer login",
      textoCancelar: "Agora não",
    });

    if (confirmado) {
      navigate("/logon", {
        state: {
          from: {
            pathname: window.location.pathname,
            search: window.location.search,
          },
        },
      });
    }

    return false;
  };

  // Adicionar ao carrinho
  const adicionarCarrinho = () => {
    if (!autenticado) {
      navigate("/logon");
      return;
    }

    addtocart(id);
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
      <Link to={`/ProdutoSelect/${id}`}>
        <img
          src={image}
          className="group-hover:scale-110 rounded-lg
          mb-4 my-3 transition duration-300
          cursor-pointer"
          alt={name}
        />
      </Link>

      {/* Informações do produto */}
      <h3 className="font-medium">{name}</h3>

      <p>{brand}</p>

      <p>{gender || (feminine ? "Feminino" : "Masculino")}</p>

      <p className="text-green-700 font-bold text-lg">{precoFormatado}</p>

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
        ) : (
          // PRODUTO INDIVIDUAL

          <>
            <button
              type="button"
              disabled={produtoIndisponivel}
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
              disabled={produtoIndisponivel}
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
