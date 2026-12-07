import logo from "../assets/logo/logo.png";
import UserButtons from "./UserButton";
import { useLocation, Link } from "react-router-dom";

const CompletoHeader = (
  <header className="sticky top-0 left-0 right-0 w-full flex items-end justify-between px-8 py-4 bg-slate-950 text-base shadow-xl shadow-slate-400 z-50">
    <Link to="/">
      <img className="h-16 px-2 " src={logo} alt="Logo Loja" />
    </Link>

    <UserButtons />
  </header>
);

const SimplesHeader = (
  <header className="sticky top-0 left-0 right-0 w-full flex items-end justify-between px-8 py-4 bg-slate-950 text-base shadow-xl shadow-slate-400 z-50">
    <Link to="/">
      <img className="h-16 px-2 " src={logo} alt="Logo Loja" />
    </Link>
  </header>
);

const Header = () => {
  const { pathname } = useLocation();

  return (
    <>
      {pathname === "/" || pathname.startsWith("/ProdutoSelect/")
        ? CompletoHeader
        : SimplesHeader}
    </>
  );
};

export default Header;
