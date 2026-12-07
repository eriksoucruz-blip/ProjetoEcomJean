import Header from "./components/Header";
import Home from "./pages/HomePage/Home";
import Checkout from "./pages/CheckoutPage/Checkout";
import DetalheitensPage from "./pages/DetalheItensPage/DetalheitensPage";
import PurchaseHistory from "./pages/PurchaseHistoryPage/PurchaseHistory";
import LogonPage from "./pages/TelaLogon/LogonPage";

import { Routes, Route } from "react-router-dom";

import CartContextProvider from "./contexts/CartContext";
import AuthContextProvider from "./contexts/AuthContext";

function App() {
  return (
    <AuthContextProvider>
      <CartContextProvider>

        <Header />

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/history" element={<PurchaseHistory />} />
          <Route path="/ProdutoSelect/:id" element={<DetalheitensPage />} />
          <Route path="/logon" element={<LogonPage />} />
        </Routes>

      </CartContextProvider>
    </AuthContextProvider>
  );
}

export default App;