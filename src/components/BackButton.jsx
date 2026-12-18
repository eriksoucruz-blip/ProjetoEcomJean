import { useLocation, useNavigate } from "react-router-dom";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";

const BackButton = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Não exibe na Home
  if (pathname === "/") return null;

  const voltarPagina = () => {
    // Verifica se existe navegação anterior dentro do React Router
    const possuiHistorico = window.history.state?.idx > 0;

    if (possuiHistorico) {
      //navigate(-1);
      navigate("/");
    } else {
      navigate("/");
    }
  };

  return (
    <div className="w-full bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-5">
        <button
          type="button"
          onClick={voltarPagina}
          className="flex items-center gap-2
          text-slate-600 hover:text-blue-600
          text-sm sm:text-base
          font-medium cursor-pointer
          transition duration-300"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          Voltar
        </button>
      </div>
    </div>
  );
};

export default BackButton;
