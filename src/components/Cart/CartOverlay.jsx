import { useContext } from "react";
import { CartContext } from "../../contexts/CartContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import CartProduts from "./CartProduts";
import TotalPriceCell from "./TotalPriceCell";
import { Link } from "react-router-dom";

const CartOverlay = () => {
  const { isCartOpen, toggleSetIsCartOpen } = useContext(CartContext);

  return (
    <div
      className={`h-screen w-full fixed top-0 left-0 flex z-50 ${
        isCartOpen ? "translate-x-0" : "translate-x-full"
      }`}
    >
      <section
        id="outside"
        onClick={() => toggleSetIsCartOpen()}
        className="w-3/4  text-white p-4 opacity-15 bg-slate-950"
      ></section>
      <section
        id="cart"
        className="w-1/4 bg-slate-950 text-white p-4 min-w-96 border-l-2 border-slate-400 flex flex-col justify-between"
      >
        <div className="flex justify-between items-center mb-4 border-b-2 pb-2">
          <p>Meu Carrinho</p>
          <button>
            <FontAwesomeIcon
              icon={faXmark}
              onClick={() => toggleSetIsCartOpen()}
            />
          </button>
        </div>
        <CartProduts />
        <TotalPriceCell />
        <Link to="/checkout">
          <button className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded mt-4 w-full">
            Finalizar Compra
          </button>
        </Link>
      </section>
    </div>
  );
};

export default CartOverlay;
