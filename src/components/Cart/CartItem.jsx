import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faPlus, faMinus } from "@fortawesome/free-solid-svg-icons";

const CartItem = ({ item }) => {
  return (
    <article className="relative flex p-1 border shadow-mg gap-2">
      <img src="" alt="" className="w-24 h-24 object-cover" />
      <button className="absolute top-0 right-2 text-red-500 hover:text-red-700 transition duration-300">
        <FontAwesomeIcon icon={faTrash} />
      </button>
      <div>
        <p>Name: </p>
        <p>Brand: </p>
        <p>Quantity: </p>
        <p>Price: </p>

        <div className="flex items-center gap-2 absolute bottom-2 right-2">
          <button className="border border-gray-300 rounded-md p-1 hover:bg-gray-300 transition duration-300">
            <FontAwesomeIcon icon={faMinus} />
          </button>
          <p>0</p>
          <button className="border border-gray-300 rounded-md p-1 hover:bg-gray-300 transition duration-300">
            <FontAwesomeIcon icon={faPlus} />
          </button>
        </div>
      </div>
    </article>
  );
};

export default CartItem;
