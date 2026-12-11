import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCartPlus, faCreditCard } from "@fortawesome/free-solid-svg-icons";

import { useCartContext } from "../../contexts/CartContext";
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
}) => {
  const { addtocart } = useCartContext();
  const navigate = useNavigate();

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

      {/* Botões de compra */}
      <div className="flex flex-col gap-2 w-full mt-2">
        {/* Comprar agora */}
        <button
          type="button"
          className="bg-blue-600 hover:bg-blue-700
          hover:scale-105 rounded-md text-white
          transition duration-300 flex items-center
          justify-center gap-2 p-2 w-full text-sm
          cursor-pointer disabled:opacity-50
          disabled:cursor-not-allowed"
          disabled={produtoIndisponivel}
          onClick={comprarAgora}
        >
          <FontAwesomeIcon icon={faCreditCard} />
          Comprar agora
        </button>

        {/* Adicionar ao carrinho */}
        <button
          type="button"
          className="bg-slate-900 hover:bg-slate-700
          hover:scale-105 rounded-md text-slate-100
          transition duration-300 flex items-center
          justify-center gap-2 p-2 w-full
          cursor-pointer disabled:opacity-50
          disabled:cursor-not-allowed"
          disabled={produtoIndisponivel}
          onClick={() => addtocart(id)}
          aria-label={`Adicionar ${name} ao carrinho`}
        >
          <FontAwesomeIcon icon={faCartPlus} />
          Adicionar ao carrinho
        </button>
      </div>
    </article>
  );
};

export default ProductCard;
