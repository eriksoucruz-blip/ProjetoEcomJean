import { useSearchParams, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";

import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

const LogonPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const cadastroAtivo = searchParams.get("modo") === "cadastro";

  const handleSuccess = () => {
  const retorno = searchParams.get("retorno");

    navigate(
      retorno === "checkout" ? "/checkout" : "/",
      { replace: true }
    );
  };

  const alterarModo = (modo) => {
  const params = new URLSearchParams(searchParams);

    if (modo === "cadastro") {
      params.set("modo", "cadastro");
    } else {
      params.delete("modo");
    }

    setSearchParams(params);
  };

  return (
    <section className="min-h-screen bg-slate-100 p-4 md:p-8">

      <div className="max-w-lg mx-auto">

        {/* Voltar */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-600
          hover:text-blue-600 mb-6 cursor-pointer"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          Voltar
        </button>

        <div className="bg-white rounded-2xl shadow-lg
          overflow-hidden border border-gray-200">

          {/* Seletor Login / Cadastro */}
          <div className="grid grid-cols-2 bg-slate-100">

            <button
              type="button"
              onClick={() => alterarModo("login")}
              className={`p-4 text-sm font-semibold cursor-pointer
                transition duration-300 ${
                  !cadastroAtivo
                    ? "bg-slate-950 text-white"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
            >
              Entrar
            </button>

            <button
              type="button"
              onClick={() =>
                alterarModo("cadastro")
              }
              className={`p-4 text-sm font-semibold cursor-pointer
                transition duration-300 ${
                  cadastroAtivo
                    ? "bg-slate-950 text-white"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
            >
              Criar conta
            </button>

          </div>

          {/* Formulário ativo */}
          <div className="p-6 md:p-8">

            {cadastroAtivo ? (
              <RegisterForm
                onSuccess={handleSuccess}
                onLogin={() => alterarModo("login")}
              />
            ) : (
              <LoginForm
                onSuccess={handleSuccess}
                onCadastro={() =>
                  alterarModo("cadastro")
                }
              />
            )}

          </div>

        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          Ambiente demonstrativo de autenticação.
        </p>

      </div>
    </section>
  );
};

export default LogonPage;