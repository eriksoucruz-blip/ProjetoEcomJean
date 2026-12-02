import Header from "./components/Header";
import Home from "./pages/HomePage/Home";
import Checkout from "./pages/CheckoutPage/Checkout";
import PurchaseHistory from "./pages/PurchaseHistoryPage/PurchaseHistory";
import { Routes, Route } from "react-router-dom";
import { CartContext } from "./contexts/CartContext";
import { useState } from "react";

function App() {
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
        toggleSetIsCartOpen,
        cartItems,
        addtocart,
        decreaseunit,
        removeFromCart,
      }}
    >
      <Header />
      <Routes>
        <Route path="" element={<Home />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/history" element={<PurchaseHistory />} />
      </Routes>
    </CartContext.Provider>
  );
}

export default App;
