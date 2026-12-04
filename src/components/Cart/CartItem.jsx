import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faPlus, faMinus } from "@fortawesome/free-solid-svg-icons";
import { catalogIndexedById } from "../../utils/catalog";
import { useCartContext } from "../../contexts/CartContext";

const CartItem = ({ id, amount }) => {
  const { addtocart, decreaseunit, removeFromCart } = useCartContext();
  const product = catalogIndexedById[id];

  return (
    <article className="relative flex p-1 border shadow-mg gap-2">
      <img
        src={product.image}
        alt={`Image do ${product.name}`}
        className="w-24 h-24 object-cover"
      />
      <button
        className="absolute top-0 right-2 text-red-500 hover:text-red-700 transition duration-300"
        onClick={() => removeFromCart(id)}
      >
        <FontAwesomeIcon icon={faTrash} />
      </button>
      <div>
        <p>Name: {product.name}</p>
        <p>Brand: {product.brand}</p>
        <p>
          Price:{" "}
          {product.price.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })}
        </p>

        <div className="flex items-center gap-2 absolute bottom-2 right-2">
          <button
            className="border border-gray-300 rounded-md p-1 hover:bg-gray-300 transition duration-300"
            onClick={() => decreaseunit(id)}
          >
            <FontAwesomeIcon icon={faMinus} />
          </button>
          <p>{amount}</p>
          <button
            className="border border-gray-300 rounded-md p-1 hover:bg-gray-300 transition duration-300"
            onClick={() => addtocart(id)}
          >
            <FontAwesomeIcon icon={faPlus} />
          </button>
        </div>
      </div>
    </article>
  );
};

export default CartItem;
