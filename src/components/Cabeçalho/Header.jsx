import logo from "../../assets/logo/logo.png";

import UserButtons from "./UserButton";
import UserLogonButton from "./UserLogonButton";
import UserButtonAdm from "./UserButtonAdm";

import { useLocation, Link } from "react-router-dom";
import { useAuthContext } from "../../contexts/AuthContext";

const Header = () => {
  const { pathname } = useLocation();

  const { usuario, loadingAuth } = useAuthContext();

  // Enquanto verifica o acesso, exibe somente a logo
  if (loadingAuth) {
    return (
      <header
        className="sticky top-0 left-0 right-0 w-full
        flex items-center justify-between
        px-4 md:px-8 py-4
        bg-slate-950 text-base
        shadow-xl shadow-slate-400 z-50"
      >
        <Link to="/">
          <img className="h-12 md:h-16 px-2" src={logo} alt="Logo Loja" />
        </Link>
      </header>
    );
  }

  const isAdmin = usuario?.isAdmin === true;

  // Identifica as páginas
  const paginaLogin =
    pathname.startsWith("/logon") || pathname.startsWith("/cadastro");

  const paginaCompleta =
    pathname === "/" || pathname.startsWith("/ProdutoSelect/");

  // Define quais botões serão exibidos
  const renderizarBotoes = () => {
    // Login e cadastro
    if (paginaLogin) {
      return null;
    }

    // Administrador
    if (isAdmin) {
      return (
        <div className="flex items-center justify-end gap-3">
          <UserButtonAdm />
          <UserLogonButton />
        </div>
      );
    }

    // Home e produtos
    if (paginaCompleta) {
      return (
        <div className="flex items-center justify-end gap-3">
          <UserButtons />
          <UserLogonButton />
        </div>
      );
    }

    // Checkout, histórico e demais páginas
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
      <Link to="/">
        <img className="h-12 md:h-16 px-2" src={logo} alt="Logo Loja" />
      </Link>

      {renderizarBotoes()}
    </header>
  );
};

export default Header;
