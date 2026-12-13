import { Routes, Route } from "react-router-dom";

// COMPONENTES GLOBAIS
import Header from "./components/Cabeçalho/Header";
import ScrollToTop from "./components/ScrollToTop";
import LoadingOverlay from "./components/LoadingOverlay";
import ProtectedRoute from "./components/ProtectedRoute";
import AlertDialog from "./components/AlertDialog";
import BackButton from "./components/BackButton";

// CONTEXTOS
import CartContextProvider from "./contexts/CartContext";
import AuthContextProvider from "./contexts/AuthContext";
import { LoadingProvider } from "./contexts/LoadingContext";
import { AlertProvider } from "./contexts/AlertContext";

// PÁGINAS PÚBLICAS
import Home from "./pages/HomePage/Home";
import DetalheitensPage from "./pages/DetalheItensPage/DetalheitensPage";
import LogonPage from "./pages/TelaLogon/LogonPage";

// PÁGINAS DO CLIENTE
import Checkout from "./pages/CheckoutPage/Checkout";
import PurchaseHistory from "./pages/PurchaseHistoryPage/PurchaseHistory";

// PÁGINAS ADMINISTRATIVAS
import CadastroPage from "./pages/CadastroEstoque/Cadastro/CadatroPage";
import GestaoVendasPage from "./pages/GestaoVendas/GestaoVendasPage";
import FinanceiroPage from "./pages/Financeiro/FinanceiroPage";
import FamilyPage from "./pages/CadastroEstoque/Cadastro/FamilyPage";

function App() {
  return (
    <AlertProvider>
      <LoadingProvider>
        <AuthContextProvider>
          <CartContextProvider>
            {/* CABEÇALHO */}
            <Header />

            {/* Btt Voltar */}
            <BackButton />

            {/* COMPONENTES GLOBAIS */}
            <LoadingOverlay />
            <AlertDialog />
            <ScrollToTop />

            <Routes>
              {/* ROTAS PÚBLICAS */}

              <Route path="/" element={<Home />} />

              <Route path="/ProdutoSelect/:id" element={<DetalheitensPage />} />

              <Route path="/logon" element={<LogonPage />} />

              {/* ROTAS DE CLIENTES AUTENTICADOS */}

              <Route element={<ProtectedRoute />}>
                <Route path="/checkout" element={<Checkout />} />

                <Route path="/history" element={<PurchaseHistory />} />
              </Route>

              {/* GESTÃO DE PRODUTOS E FAMÍLIAS */}

              <Route element={<ProtectedRoute permissoes={["PRODUTOS"]} />}>
                <Route path="/admin/produtos/novo" element={<CadastroPage />} />

                <Route path="/admin/familias" element={<FamilyPage />} />
              </Route>

              {/* GESTÃO DE VENDAS */}

              <Route element={<ProtectedRoute permissoes={["VENDAS"]} />}>
                <Route path="/admin/vendas" element={<GestaoVendasPage />} />
              </Route>

              {/* GESTÃO FINANCEIRA */}

              <Route element={<ProtectedRoute permissoes={["FINANCEIRO"]} />}>
                <Route path="/admin/financeiro" element={<FinanceiroPage />} />
              </Route>
            </Routes>
          </CartContextProvider>
        </AuthContextProvider>
      </LoadingProvider>
    </AlertProvider>
  );
}

export default App;
