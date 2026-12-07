import { useCartContext } from "../../contexts/CartContext";
import CartItem from "./CartItem";

const CartProducts = () => {
  const { cartItems } = useCartContext();

  const cartItemsArray = [];

  for (const itemId in cartItems) {
    cartItemsArray.push({
      id: Number(itemId),
      amount: cartItems[itemId],
    });
  }

  return (
    <div className="flex flex-col gap-2 flex-1 min-h-0
      overflow-y-auto overflow-x-hidden overscroll-contain pr-1">

      {cartItemsArray.map((item) => (
        <CartItem {...item} key={item.id} />
      ))}

    </div>
  );
};

export default CartProducts;