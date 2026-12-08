import {
  useCartContext,
  getAmountOfItemsInCart,
} from "../../contexts/CartContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBagShopping, faLandmark } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";

const UserButtons = () => {
  const { toggleSetIsCartOpen, cartItems } = useCartContext();

  const amountOfItems = getAmountOfItemsInCart(cartItems);

  return (
    <div className="flex items-center justify-end gap-3">
      {/* Carrinho de compras */}

      <button
        type="button"
        className="px-2 text-white relative cursor-pointer
        hover:text-blue-400 transition duration-300"
        onClick={() => toggleSetIsCartOpen()}
      >
        <FontAwesomeIcon icon={faBagShopping} size="xl" />

        {!!amountOfItems && (
          <div
            id="cart-amount"
            className="absolute -top-2 -right-0
            bg-red-500 text-white rounded-full w-4 h-4
            flex items-center justify-center text-xs"
          >
            {amountOfItems}
          </div>
        )}
      </button>

      {/* Histórico de compras */}

      <Link
        to="/history"
        className="px-2 text-white hover:text-blue-400
        transition duration-300"
      >
        <FontAwesomeIcon icon={faLandmark} size="xl" />
      </Link>
    </div>
  );
};

export default UserButtons;
