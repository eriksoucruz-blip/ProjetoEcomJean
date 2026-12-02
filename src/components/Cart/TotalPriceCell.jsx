import { useContext } from "react";
import { CartContext } from "../../contexts/CartContext";
import { catalogIndexedById } from "../../utils/catalog";

function calculateTotalPrice(cartObject) {
  let Price = 0;

  for (const cartItemId in cartObject) {
    Price += catalogIndexedById[cartItemId].price * cartObject[cartItemId];
  }

  return Price;
}

const TotalPriceCell = () => {
  const { cartItems } = useContext(CartContext);
  const totalPrice = calculateTotalPrice(cartItems);

  return (
    <section className="flex gap-2 justify-between items-center border-t-2 pt-2">
      <p>Total:</p>
      <p>
        {totalPrice.toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        })}
      </p>
    </section>
  );
};

export default TotalPriceCell;
