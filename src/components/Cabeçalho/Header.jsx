import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faXmark,
  faUser,
  faBagShopping,
  faReceipt,
  faFileCirclePlus,
  faLayerGroup,
  faBox,
  faGear,
  faHandshake,
  faMoneyBillTrendUp,
  faRightFromBracket,
} from "@fortawesome/free-solid-svg-icons";
import logo from "../../assets/logo/logo-Sem.png";
import { useAuthContext } from "../../contexts/AuthContext";
import {
  useCartContext,
  getAmountOfItemsInCart,
} from "../../contexts/CartContext";
import { useAlert } from "../../contexts/AlertContext";
import "./hmo-theme.css";

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { pathname } = location;
  const { usuario, autenticado, loadingAuth, logout } = useAuthContext();
  const { cartItems, isCartOpen, toggleSetIsCartOpen } = useCartContext();
  const { alert, confirm } = useAlert();

  const [menuAberto, setMenuAberto] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const headerRef = useRef(null);
  const menuRef = useRef(null);
  const botaoMenuRef = useRef(null);

  const paginaLogin =
    pathname.startsWith("/logon") || pathname.startsWith("/cadastro");
  const paginaHome = pathname === "/";
  const permissoes = usuario?.permissoes || [];
  const isAdmin =
    autenticado &&
    (usuario?.isAdmin === true ||
      (usuario?.isFuncionario === true && permissoes.includes("ADMIN")));
  const quantidade = isAdmin ? 0 : getAmountOfItemsInCart(cartItems);
  const pode = (funcao) =>
    usuario?.isFuncionario === true &&
    (usuario?.isAdmin === true ||
      permissoes.includes("ADMIN") ||
      permissoes.includes(funcao));

  // Mantém os filtros abaixo do cabeçalho, inclusive após redimensionamento.
  useLayoutEffect(() => {
    const elemento = headerRef.current;
    if (!elemento) return;
    const atualizarAltura = () => {
      document.documentElement.style.setProperty(
        "--altura-cabecalho",
        `${elemento.getBoundingClientRect().height}px`,
      );
    };
    atualizarAltura();
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(atualizarAltura)
        : null;
    observer?.observe(elemento);
    window.addEventListener("resize", atualizarAltura);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", atualizarAltura);
      document.documentElement.style.removeProperty("--altura-cabecalho");
    };
  }, []);

  useEffect(() => {
    setMenuAberto(false);
  }, [location.key, autenticado, usuario?.id]);

  // Fecha ao clicar fora ou pressionar ESC.
  useEffect(() => {
    if (!menuAberto) return;
    const aoClicar = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuAberto(false);
    };
    const aoTeclar = (event) => {
      if (event.key === "Escape") {
        setMenuAberto(false);
        botaoMenuRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("pointerdown", aoClicar);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("pointerdown", aoClicar);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [menuAberto]);

  const abrirCarrinho = () => {
    if (isAdmin) return;
    setMenuAberto(false);
    // Na estrutura conhecida, o CartOverlay está montado na Home.
    if (!paginaHome) navigate("/");
    if (!isCartOpen) toggleSetIsCartOpen();
  };

  const confirmarSaida = async () => {
    setMenuAberto(false);
    if (saindo) return;
    setSaindo(true);
    try {
      const confirmado = await confirm({
        tipo: "aviso",
        titulo: "Encerrar sessão?",
        mensagem: "Deseja realmente sair da sua conta?",
        textoConfirmar: "Sim, sair",
        textoCancelar: "Não",
      });
      if (!confirmado) return;
      if (await logout()) {
        navigate("/", { replace: true });
        await alert({
          tipo: "sucesso",
          titulo: "Sessão encerrada",
          mensagem: "Você saiu da sua conta com sucesso.",
          textoBotao: "OK",
        });
      } else {
        await alert({
          tipo: "erro",
          titulo: "Erro ao sair",
          mensagem: "Não foi possível encerrar sua sessão.",
        });
      }
    } catch (error) {
      console.error("Erro ao sair:", error);
      await alert({
        tipo: "erro",
        titulo: "Erro ao sair",
        mensagem: "Não foi possível encerrar sua sessão.",
      });
    } finally {
      setSaindo(false);
    }
  };

  const linksAdmin = [
    {
      permissao: "PRODUTOS",
      to: "/admin/familias",
      icon: faLayerGroup,
      texto: "Famílias de produtos",
    },
    {
      permissao: "PRODUTOS",
      to: "/admin/produtos/novo",
      icon: faFileCirclePlus,
      texto: "Cadastro de produtos",
    },
    {
      permissao: "PRODUTOS",
      to: "/admin/estoque",
      icon: faBox,
      texto: "Gestão de estoque",
    },
    {
      permissao: "VENDAS",
      to: "/admin/vendas",
      icon: faHandshake,
      texto: "Gestão de vendas",
    },
    {
      permissao: "FINANCEIRO",
      to: "/admin/financeiro",
      icon: faMoneyBillTrendUp,
      texto: "Financeiro",
    },
    {
      permissao: "ADMIN",
      to: "/admin/configuracoes",
      icon: faGear,
      texto: "Configurações do sistema",
    },
  ].filter((item) => pode(item.permissao));

  return (
    <header ref={headerRef} className="hmo-header" data-home={paginaHome}>
      <Link to="/" className="hmo-logo" aria-label="HMO — Página inicial">
        <img src={logo} alt="Logo HMO" />
      </Link>

      <div className="hmo-brand">HMO - Importados e Acessórios</div>

      <div className="hmo-header-actions" ref={menuRef}>
        {!loadingAuth &&
          !paginaLogin &&
          (autenticado ? (
            <>
              <button
                ref={botaoMenuRef}
                type="button"
                className="hmo-menu-toggle"
                aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
                aria-expanded={menuAberto}
                aria-controls="hmo-menu"
                onClick={() => setMenuAberto((anterior) => !anterior)}
              >
                <FontAwesomeIcon icon={menuAberto ? faXmark : faBars} />
                <span className="hmo-menu-label">Menu</span>
                {quantidade > 0 && (
                  <span
                    className="hmo-count"
                    aria-label={`${quantidade} itens no carrinho`}
                  >
                    {quantidade}
                  </span>
                )}
              </button>

              {menuAberto && (
                <nav
                  id="hmo-menu"
                  aria-label="Menu da conta"
                  className="hmo-dropdown"
                >
                  <div className="hmo-account">
                    <span>Olá, {usuario?.nome || "Cliente"}</span>
                    <small>
                      {isAdmin
                        ? "Administrador"
                        : usuario?.isFuncionario
                          ? "Funcionário"
                          : "Minha conta"}
                    </small>
                  </div>

                  {!isAdmin && (
                    <>
                      <button
                        type="button"
                        className="hmo-menu-item"
                        onClick={abrirCarrinho}
                      >
                        <FontAwesomeIcon icon={faBagShopping} />
                        <span>Meu carrinho</span>
                        {quantidade > 0 && (
                          <span className="hmo-item-count">{quantidade}</span>
                        )}
                      </button>
                      <Link
                        to="/history"
                        className="hmo-menu-item"
                        onClick={() => setMenuAberto(false)}
                      >
                        <FontAwesomeIcon icon={faReceipt} />
                        <span>Minhas compras</span>
                      </Link>
                    </>
                  )}

                  {linksAdmin.length > 0 && (
                    <>
                      <div className="hmo-menu-section">Administração</div>
                      {linksAdmin.map(({ to, icon, texto }) => (
                        <Link
                          key={to}
                          to={to}
                          className="hmo-menu-item"
                          onClick={() => setMenuAberto(false)}
                        >
                          <FontAwesomeIcon icon={icon} />
                          <span>{texto}</span>
                        </Link>
                      ))}
                    </>
                  )}

                  <div className="hmo-menu-divider" />
                  <button
                    type="button"
                    className="hmo-menu-item hmo-logout"
                    disabled={saindo}
                    onClick={confirmarSaida}
                  >
                    <FontAwesomeIcon icon={faRightFromBracket} />
                    <span>Sair da conta</span>
                  </button>
                </nav>
              )}
            </>
          ) : (
            <Link to="/logon" state={{ from: location }} className="hmo-login">
              <FontAwesomeIcon icon={faUser} />
              <span>Entrar</span>
            </Link>
          ))}
      </div>
    </header>
  );
};

export default Header;
