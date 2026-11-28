import { useContext, useState } from "react";
import { CartContext } from "../contexts/CartContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBagShopping, faUser } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";

const userButtons = () => {
  const [amountOfItems, setAmountOfItems] = useState(0);
  const cartInfo = useContext(CartContext);

  return (
    <div>
      <button
        className="px-2 text-white relative"
        onClick={() => cartInfo.setIsCartOpen(true)}
      >
        <FontAwesomeIcon icon={faBagShopping} />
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
        <FontAwesomeIcon icon={faUser} />
      </Link>
    </div>
  );
};

export default userButtons;
