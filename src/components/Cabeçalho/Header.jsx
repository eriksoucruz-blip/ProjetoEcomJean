import logo from "../../assets/logo/logo.png";

import UserButtons from "./UserButton";
import UserLogonButton from "./UserLogonButton";
import UserButtonAdm from "./UserButtonAdm";

import { useLocation, Link } from "react-router-dom";
import { useAuthContext } from "../../contexts/AuthContext";

const Header = () => {
  const { pathname } = useLocation();

  const { usuario, autenticado, loadingAuth } = useAuthContext();

  // Identifica o administrador
  const isAdmin = usuario?.isAdmin === true;

  // Identifica as páginas
  const paginaLogin =
    pathname.startsWith("/logon") || pathname.startsWith("/cadastro");

  const paginaCompleta =
    pathname === "/" || pathname.startsWith("/ProdutoSelect/");

  // Define quais botões serão exibidos
  const renderizarBotoes = () => {
    // 1. Enquanto verifica a autenticação
    if (loadingAuth) {
      return null;
    }

    // 2. Login e cadastro: somente logo
    if (paginaLogin) {
      return null;
    }

    // 3. Visitante: somente botão de entrar
    if (!autenticado) {
      return <UserLogonButton />;
    }

    // 4. Administrador
    if (isAdmin) {
      return (
        <div className="flex items-center justify-end gap-3">
          <UserButtonAdm />
          <UserLogonButton />
        </div>
      );
    }

    // 5. Cliente na Home e detalhes dos produtos
    if (paginaCompleta) {
      return (
        <div className="flex items-center justify-end gap-3">
          <UserButtons />
          <UserLogonButton />
        </div>
      );
    }

    // 6. Cliente nas demais páginas
    return <UserLogonButton />;
  };

  return (
    <header
      className="sticky top-0 left-0 right-0 w-full
      flex items-center justify-between
      px-4 md:px-8 py-4
      bg-slate-950 text-base
      shadow-xl shadow-slate-400 z-50"
    >
      {/* LOGO */}

      <Link to="/">
        <img className="h-12 md:h-16 px-2" src={logo} alt="Logo Loja" />
      </Link>

      {/* BOTÕES CONFORME O ACESSO */}

      {renderizarBotoes()}
    </header>
  );
};

export default Header;
