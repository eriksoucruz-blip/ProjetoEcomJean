import { useCartContext } from "../../contexts/CartContext";
import CartItem from "./CartItem";

const CartProducts = () => {
  const { cartItems } = useCartContext();

  const cartItemsArray = [];

  for (const itemId in cartItems) {
    const quantity = cartItems[itemId];
    cartItemsArray.push({ id: Number(itemId), amount: cartItems[itemId] });
  }

  return (
    <div className="flex flex-col gap-2 overflow-y-auto h-full h-3/5">
      {cartItemsArray.map((item) => {
        return <CartItem {...item} key={item.id} />;
      })}
    </div>
  );
};

export default CartProducts;
