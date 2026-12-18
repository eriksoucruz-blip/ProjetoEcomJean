import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";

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
import { LoadingProvider, useLoading } from "./contexts/LoadingContext";
import { AlertProvider } from "./contexts/AlertContext";

// PÁGINA INICIAL
import Home from "./pages/HomePage/Home";

// PÁGINAS CARREGADAS SOB DEMANDA
const DetalheitensPage = lazy(
  () => import("./pages/DetalheItensPage/DetalheitensPage"),
);

const LogonPage = lazy(() => import("./pages/TelaLogon/LogonPage"));

const ConfiguracoesPage = lazy(
  () => import("./pages/ConfiguracoesPage/ConfiguracoesPage"),
);

const Checkout = lazy(() => import("./pages/CheckoutPage/Checkout"));

const PurchaseHistory = lazy(
  () => import("./pages/PurchaseHistoryPage/PurchaseHistory"),
);

const CadastroPage = lazy(
  () => import("./pages/CadastroEstoque/Cadastro/CadatroPage"),
);

const FamilyPage = lazy(
  () => import("./pages/CadastroEstoque/Cadastro/FamilyPage"),
);

const EstoquePage = lazy(
  () => import("./pages/CadastroEstoque/Estoque/EstoquePage"),
);

const GestaoVendasPage = lazy(
  () => import("./pages/GestaoVendas/GestaoVendasPage"),
);

const VendaBalcaoPage = lazy(() => import("./pages/GestaoVendas/VendaBalcaoPage"));
const EditarProdutoPage = lazy(() => import("./pages/CadastroEstoque/Cadastro/EditarProdutoPage"));

const FinanceiroPage = lazy(() => import("./pages/Financeiro/FinanceiroPage"));

// CARREGAMENTO DAS PÁGINAS
const CarregandoPagina = () => {
  const { beginLoading } = useLoading();
  useEffect(() => beginLoading("Carregando página..."), [beginLoading]);
  return null;
};

// ROTAS DA APLICAÇÃO
const AppRoutes = () => {
  return (
    <Routes>
      {/* ROTAS PÚBLICAS */}

      <Route path="/" element={<Home />} />

      <Route path="/ProdutoSelect/:id" element={<DetalheitensPage />} />

      <Route path="/logon" element={<LogonPage />} />

      {/* CLIENTES AUTENTICADOS */}

      <Route element={<ProtectedRoute />}>
        <Route path="/checkout" element={<Checkout />} />

        <Route path="/history" element={<PurchaseHistory />} />
      </Route>

      {/* PRODUTOS E FAMÍLIAS */}

      <Route element={<ProtectedRoute permissoes={["PRODUTOS"]} />}>
        <Route path="/admin/produtos/novo" element={<CadastroPage />} />
        <Route path="/admin/produtos/:id/editar" element={<EditarProdutoPage />} />

        <Route path="/admin/familias" element={<FamilyPage />} />
        <Route path="/admin/estoque" element={<EstoquePage />} />
      </Route>

      {/* GESTÃO DE VENDAS */}

      <Route element={<ProtectedRoute permissoes={["VENDAS"]} />}>
        <Route path="/admin/vendas" element={<GestaoVendasPage />} />
      </Route>

      {/* GESTÃO FINANCEIRA */}

      <Route element={<ProtectedRoute permissoes={["FINANCEIRO"]} />}>
        <Route path="/admin/financeiro" element={<FinanceiroPage />} />
      </Route>

      {/* GESTÃO ADM */}
      <Route element={<ProtectedRoute permissoes={["ADMIN"]} />}>
        <Route path="/admin/configuracoes" element={<ConfiguracoesPage />} />
        <Route path="/admin/vendas/balcao/:id" element={<VendaBalcaoPage />} />
      </Route>
    </Routes>
  );
};

// COMPONENTE PRINCIPAL
function App() {
  const { pathname } = useLocation();

  const paginaCheckout = pathname === "/checkout";

  return (
    <AlertProvider>
      <LoadingProvider>
        <AuthContextProvider>
          <CartContextProvider>
            {/* LAYOUT GLOBAL */}

            <div
              className={
                paginaCheckout
                  ? "h-dvh flex flex-col overflow-hidden"
                  : "min-h-dvh flex flex-col"
              }
            >
              {/* CABEÇALHO FIXO */}

              <div className="sticky top-0 z-50 shrink-0">
                <Header />
              </div>

              {/* BOTÃO VOLTAR */}

              <div className="shrink-0">
                <BackButton />
              </div>

              {/* ÁREA DAS PÁGINAS */}

              <div
                className={
                  paginaCheckout
                    ? "flex-1 min-h-0 flex flex-col overflow-hidden"
                    : "flex-1"
                }
              >
                <Suspense fallback={<CarregandoPagina />}>
                  <AppRoutes />
                </Suspense>
              </div>
            </div>

            {/* COMPONENTES GLOBAIS */}

            <LoadingOverlay />

            <AlertDialog />

            <ScrollToTop />
          </CartContextProvider>
        </AuthContextProvider>
      </LoadingProvider>
    </AlertProvider>
  );
}

export default App;
