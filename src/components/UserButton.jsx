import {
  useCartContext,
  getAmountOfItemsInCart,
} from "../contexts/CartContext";

import { useAuthContext } from "../contexts/AuthContext";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faBagShopping,
  faUser,
  faLandmark,
  faRightFromBracket,
} from "@fortawesome/free-solid-svg-icons";

import { Link } from "react-router-dom";

const UserButtons = () => {
  const { toggleSetIsCartOpen, cartItems } = useCartContext();
  const { usuario, autenticado, logout } = useAuthContext();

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

      {/* Usuário autenticado ou botão de login */}

      {autenticado ? (
        <div className="flex flex-col items-center
          justify-center gap-1">

          <span className="text-white text-sm font-semibold
            whitespace-nowrap">
            Olá, {usuario.nome.split(" ")[0]}
          </span>

          <button
            type="button"
            onClick={logout}
            className="bg-red-600 hover:bg-red-700
            text-white text-xs font-medium rounded-md
            px-4 py-1 flex items-center justify-center
            gap-2 cursor-pointer transition duration-300"
          >
            <FontAwesomeIcon icon={faRightFromBracket} />
            Sair
          </button>

        </div>
      ) : (
        <Link
          to="/logon"
          aria-label="Acessar minha conta"
          className="px-2 text-white hover:text-blue-400
          transition duration-300"
        >
          <FontAwesomeIcon icon={faUser} size="xl" />
        </Link>
      )}

    </div>
  );
};

export default UserButtons;