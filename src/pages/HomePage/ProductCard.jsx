import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCartPlus } from "@fortawesome/free-solid-svg-icons";
import { useCartContext } from "../../contexts/CartContext";
import { Link } from "react-router-dom";

const ProductCard = ({ id, name, brand, image, feminine, price }) => {
  const { addtocart } = useCartContext();

  return (
    <article
      className="card-produto
        group
        w-full
        sm:w-48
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

      <Link to={`/ProdutoSelect/${id}`}>
        <img
          src={image}
          className="group-hover:scale-110 rounded-lg
          mb-4 my-3 transition duration-300
          cursor-pointer"
          alt={`Imagem do produto ${id}`}
        />
      </Link>

      <h3>{name}</h3>

      <p>{brand}</p>

      <p>{feminine ? "Feminino" : "Masculino"}</p>

      <p>R$ {price.toFixed(2)}</p>

      <button
        className="bg-slate-900 hover:bg-slate-700
        hover:scale-105 rounded-md mx-4 my-1
        text-slate-100 transition duration-300
        flex items-center justify-center gap-2 p-2 w-full"
        onClick={() => addtocart(id)}
      >
        <FontAwesomeIcon icon={faCartPlus} />
      </button>

    </article>
  );
};

export default ProductCard;