import { useAuthContext } from "../../contexts/AuthContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faRightFromBracket } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import { useAlert } from "../../contexts/AlertContext";

const UserLogonButton = () => {
  const { usuario, autenticado, logout, loadingAuth } = useAuthContext();

  const { alert, confirm } = useAlert();

  const confirmarSaida = async () => {
    const confirmado = await confirm({
      tipo: "aviso",
      titulo: "Encerrar sessão?",
      mensagem: "Deseja realmente sair da sua conta?",
      textoConfirmar: "Sim, sair",
      textoCancelar: "Não",
    });

    if (!confirmado) return;

    const sucesso = await logout();

    if (sucesso) {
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
  };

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
            Olá,{" "}
            {usuario.nome
              .split(" ")[0]
              .toLowerCase()
              .replace(/^./, (letra) => letra.toUpperCase())}
          </span>

          <button
            type="button"
            onClick={confirmarSaida}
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
