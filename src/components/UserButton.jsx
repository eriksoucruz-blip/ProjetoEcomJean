import {
  useCartContext,
  getAmountOfItemsInCart,
} from "../contexts/CartContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBagShopping,
  faUser,
  faLandmark,
} from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";

const userButtons = () => {
  const { toggleSetIsCartOpen, cartItems } = useCartContext();
  const amountOfItems = getAmountOfItemsInCart(cartItems);

  return (
    <div>
      <button
        className="px-2 text-white relative"
        onClick={() => toggleSetIsCartOpen()}
      >
        <FontAwesomeIcon icon={faBagShopping} size="xl" />
        {!!amountOfItems && (
          <div
            id="cart-amount"
            className="absolute -top-2 -right-0 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs"
          >
            {amountOfItems}
          </div>
        )}
      </button>
      <Link to="/history" className="px-2 text-white">
        <FontAwesomeIcon icon={faLandmark} size="xl" />
      </Link>
      <Link to="/Logo" className="px-2 text-white">
        <FontAwesomeIcon icon={faUser} size="xl" />
      </Link>
    </div>
  );
};

export default userButtons;
