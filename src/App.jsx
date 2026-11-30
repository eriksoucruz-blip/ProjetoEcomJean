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

  const addtocart = (productid) => {
    const updatedCartItems = { ...cartItems };
    updatedCartItems[productid] = (updatedCartItems[productid] || 0) + 1;
    setCartItems(updatedCartItems);
  };

  const decreaseunit = (productid) => {
    const updatedCartItems = { ...cartItems };
    updatedCartItems[productid] = (updatedCartItems[productid] || 0) - 1;
    setCartItems(updatedCartItems);
  };

  const toggleSetIsCartOpen = () => {
    setIsCartOpen(!isCartOpen);
  };

  return (
    <CartContext.Provider
      value={{
        isCartOpen,
        toggleSetIsCartOpen,
        cartItems,
        addtocart,
        decreaseunit,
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
