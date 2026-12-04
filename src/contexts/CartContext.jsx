import { createContext, useState, useContext } from "react";

const CartContext = createContext(null);

export const useCartContext = () => useContext(CartContext);

export const getAmountOfItemsInCart = (cartItemsObj) => {
  let amount = 0;

  for (const productId in cartItemsObj) {
    amount += cartItemsObj[productId];
  }

  return amount;
};

const CartContextProvider = ({ children }) => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState({});

  const toggleSetIsCartOpen = () => {
    setIsCartOpen(!isCartOpen);
  };

  const removeFromCart = (productid) => {
    const updatedCartItems = { ...cartItems };
    delete updatedCartItems[productid];
    setCartItems(updatedCartItems);
  };

  const addtocart = (productid) => {
    const updatedCartItems = { ...cartItems };
    updatedCartItems[productid] = (updatedCartItems[productid] || 0) + 1;
    setCartItems(updatedCartItems);
  };

  const decreaseunit = (productid) => {
    if (cartItems[productid] > 1) {
      const updatedCartItems = { ...cartItems };
      updatedCartItems[productid] = updatedCartItems[productid] - 1;
      setCartItems(updatedCartItems);
    } else {
      removeFromCart(productid);
    }
  };

  return (
    <CartContext.Provider
      value={{
        isCartOpen,
        cartItems,
        toggleSetIsCartOpen,
        addtocart,
        decreaseunit,
        removeFromCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartContextProvider;
