import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEnvelope,
  faLock,
  faEye,
  faEyeSlash,
} from "@fortawesome/free-solid-svg-icons";

import { useAuthContext } from "../../contexts/AuthContext";
import { useLoading } from "../../contexts/LoadingContext";
import GoogleLoginButton from "./GoogleLoginButton";
import { useAlert } from "../../contexts/AlertContext";

const LoginForm = ({ onSuccess, onCadastro }) => {
  const { login, loginGoogle } = useAuthContext();
  const { showLoading, hideLoading } = useLoading();
  const { alert } = useAlert();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setErro("");

    showLoading("Validando suas credenciais...");

    try {
      const resultado = await login(email.trim().toLowerCase(), senha);

      if (!resultado.sucesso) {
        setErro(resultado.mensagem);
        return;
      }

      hideLoading();

      await alert({
        tipo: "sucesso",
        titulo: "Login realizado!",
        mensagem: "Bem-vindo ao ProjetoEcomJean!",
        textoBotao: "Continuar",
      });

      onSuccess?.();
    } catch (error) {
      console.error("Erro ao realizar login:", error);
      setErro("Não foi possível realizar o login.");
    } finally {
      hideLoading();
    }
  };

  const handleGoogle = () => {
    if (loginGoogle()) {
      onSuccess();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          Bem-vindo de volta!
        </h1>

        <p className="text-sm text-slate-500 mt-2">
          Acesse sua conta para continuar comprando.
        </p>
      </div>

      <GoogleLoginButton onClick={handleGoogle} />

      <div className="flex items-center gap-3">
        <hr className="flex-1 border-gray-300" />

        <span className="text-xs text-gray-500">ou acesse com seu e-mail</span>

        <hr className="flex-1 border-gray-300" />
      </div>

      <form onSubmit={handleLogin} className="flex flex-col gap-4">
        {/* E-mail */}
        <div>
          <label htmlFor="login-email" className="text-sm font-medium">
            E-mail
          </label>

          <div
            className="flex items-center gap-3 border
            border-gray-300 bg-white rounded-lg px-3 mt-1"
          >
            <FontAwesomeIcon icon={faEnvelope} className="text-slate-400" />

            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Digite seu e-mail"
              autoComplete="email"
              className="w-full py-3 outline-none text-sm"
              required
            />
          </div>
        </div>

        {/* Senha */}
        <div>
          <label htmlFor="login-senha" className="text-sm font-medium">
            Senha
          </label>

          <div
            className="flex items-center gap-3 border
            border-gray-300 bg-white rounded-lg px-3 mt-1"
          >
            <FontAwesomeIcon icon={faLock} className="text-slate-400" />

            <input
              id="login-senha"
              type={mostrarSenha ? "text" : "password"}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Digite sua senha"
              autoComplete="current-password"
              className="w-full py-3 outline-none text-sm"
              required
            />

            <button
              type="button"
              onClick={() => setMostrarSenha(!mostrarSenha)}
              aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              className="cursor-pointer text-slate-400"
            >
              <FontAwesomeIcon icon={mostrarSenha ? faEyeSlash : faEye} />
            </button>
          </div>
        </div>

        {/* Mensagem de erro */}
        {erro && (
          <p
            role="alert"
            className="bg-red-100 text-red-700
            text-sm p-3 rounded-lg"
          >
            {erro}
          </p>
        )}

        <button
          type="submit"
          className="bg-slate-950 hover:bg-slate-700
          text-white rounded-lg p-3 w-full
          cursor-pointer transition duration-300"
        >
          Entrar
        </button>
      </form>

      <div className="text-center text-sm text-slate-600">
        Ainda não possui uma conta?{" "}
        <button
          type="button"
          onClick={onCadastro}
          className="text-blue-600 font-semibold
          hover:underline cursor-pointer"
        >
          Cadastre-se
        </button>
      </div>
    </div>
  );
};

export default LoginForm;
