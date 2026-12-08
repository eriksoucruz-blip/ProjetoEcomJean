import logo from "../../assets/logo/logo.png";
import UserButtons from "./UserButton";
import { useLocation, Link } from "react-router-dom";
import UserLogonButton from "./UserLogonButton";
import UserButtonAdm from "./UserButtonAdm";

const CompletoHeader = (
  <header className="sticky top-0 left-0 right-0 w-full flex items-center justify-between px-8 py-4 bg-slate-950 text-base shadow-xl shadow-slate-400 z-50">
    <Link to="/">
      <img className="h-16 px-2 " src={logo} alt="Logo Loja" />
    </Link>

    <div className="flex items-center justify-end gap-3">
      <UserButtons />
      <UserLogonButton />
    </div>
  </header>
);

const SimplesHeader = (
  <header className="sticky top-0 left-0 right-0 w-full flex items-center justify-between px-8 py-4 bg-slate-950 text-base shadow-xl shadow-slate-400 z-50">
    <Link to="/">
      <img className="h-16 px-2 " src={logo} alt="Logo Loja" />
    </Link>

    <div className="flex items-center justify-end gap-3">
      <UserLogonButton />
    </div>
  </header>
);

const SecoHeader = (
  <header className="sticky top-0 left-0 right-0 w-full flex items-center justify-between px-8 py-4 bg-slate-950 text-base shadow-xl shadow-slate-400 z-50">
    <Link to="/">
      <img className="h-16 px-2 " src={logo} alt="Logo Loja" />
    </Link>
    <UserButtonAdm />
  </header>
);

const Header = () => {
  const { pathname } = useLocation();

  return (
    <>
      {pathname === "/" || pathname.startsWith("/ProdutoSelect/")
        ? CompletoHeader
        : pathname.startsWith("/logon")
          ? SecoHeader
          : SimplesHeader}
    </>
  );
};

export default Header;
