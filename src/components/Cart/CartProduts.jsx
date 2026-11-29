import CartItem from "./CartItem";

const CartProducts = () => {
  return (
    <div className="flex flex-col gap-4 overflow-y-auto h-full">
      <CartItem />
    </div>
  );
};

export default CartProducts;
