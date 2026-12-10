import Header from "./components/Cabeçalho/Header";
import Home from "./pages/HomePage/Home";
import Checkout from "./pages/CheckoutPage/Checkout";
import DetalheitensPage from "./pages/DetalheItensPage/DetalheitensPage";
import PurchaseHistory from "./pages/PurchaseHistoryPage/PurchaseHistory";
import LogonPage from "./pages/TelaLogon/LogonPage";
import { Routes, Route } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import CartContextProvider from "./contexts/CartContext";
import AuthContextProvider from "./contexts/AuthContext";
import CadastroPage from "./pages/CadastroEstoque/Cadastro/CadatroPage";
import GestaoVendasPage from "./pages/GestaoVendas/GestaoVendasPage";
import FinanceiroPage from "./pages/Financeiro/FinanceiroPage";
import { LoadingProvider } from "./contexts/LoadingContext";
import LoadingOverlay from "./components/LoadingOverlay";

function App() {
  return (
    <LoadingProvider>
      <AuthContextProvider>
        <CartContextProvider>
          <Header />

          <LoadingOverlay />
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/history" element={<PurchaseHistory />} />
            <Route path="/ProdutoSelect/:id" element={<DetalheitensPage />} />
            <Route path="/logon" element={<LogonPage />} />
            <Route path="/admin/produtos/novo" element={<CadastroPage />} />
            <Route path="/admin/vendas" element={<GestaoVendasPage />} />
            <Route path="/admin/financeiro" element={<FinanceiroPage />} />
          </Routes>
        </CartContextProvider>
      </AuthContextProvider>
    </LoadingProvider>
  );
}

export default App;
