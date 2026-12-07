import Header from "./components/Header";
import Home from "./pages/HomePage/Home";
import Checkout from "./pages/CheckoutPage/Checkout";
import DetalheitensPage from "./pages/DetalheItensPage/DetalheitensPage";
import PurchaseHistory from "./pages/PurchaseHistoryPage/PurchaseHistory";
import TelaLogon from "./pages/TelaLogon/TelaLogon";
import ScrollToTop from "./components/ScrollToTop";
import CartContextProvider from "./contexts/CartContext";
import { Routes, Route } from "react-router-dom";

function App() {
  return (
    <CartContextProvider>
      <ScrollToTop />
      <Header />
      <Routes>
        <Route path="" element={<Home />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/history" element={<PurchaseHistory />} />
        <Route path="/ProdutoSelect/:id" element={<DetalheitensPage />} />
        <Route path="/Logo" element={<TelaLogon />} />
      </Routes>
    </CartContextProvider>
  );
}

export default App;
