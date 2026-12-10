import { useAuthContext } from "../../contexts/AuthContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faRightFromBracket } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";

const UserLogonButton = () => {
  const { usuario, autenticado, logout, loadingAuth } = useAuthContext();
  if (loadingAuth) return null;
  return (
    <>
      {autenticado ? (
        <div
          className="flex flex-col items-center
                justify-center gap-1"
        >
          <span
            className="text-white text-sm font-semibold
                    whitespace-nowrap"
          >
            Olá, {usuario.nome.split(" ")[0]}
          </span>

          <button
            type="button"
            onClick={logout}
            className="bg-red-600 hover:bg-red-700
                    text-white text-xs font-medium rounded-md
                    px-4 py-1 flex items-center justify-center
                    gap-2 cursor-pointer transition duration-300"
          >
            <FontAwesomeIcon icon={faRightFromBracket} />
            Sair
          </button>
        </div>
      ) : (
        <Link
          to="/logon"
          aria-label="Acessar minha conta"
          className="px-2 text-white hover:text-blue-400
                transition duration-300"
        >
          <FontAwesomeIcon icon={faUser} size="xl" />
        </Link>
      )}
    </>
  );
};

export default UserLogonButton;
