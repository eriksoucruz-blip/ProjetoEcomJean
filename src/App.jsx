import Header from "./components/Header";
import Home from "./pages/HomePage/Home";
import Checkout from "./pages/CheckoutPage/Checkout";
import DetalheitensPage from "./pages/DetalheItensPage/DetalheitensPage"
import PurchaseHistory from "./pages/PurchaseHistoryPage/PurchaseHistory";
import { Routes, Route } from "react-router-dom";
import CartContextProvider from "./contexts/CartContext";
import { useState } from "react";

function App() {
  return (
    <CartContextProvider>
      <Header />
      <Routes>
        <Route path="" element={<Home />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/history" element={<PurchaseHistory />} />
        <Route path="/ProdutoSelect/:id" element={<DetalheitensPage />} />
      </Routes>
    </CartContextProvider>
  );
}

export default App;
