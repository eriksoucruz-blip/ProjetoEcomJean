import { useState } from "react";
import { useAuthContext } from "../../contexts/AuthContext";
import { useLoading } from "../../contexts/LoadingContext";
import AddressForm from "./AddressForm";
import { useAlert } from "../../contexts/AlertContext";

const RegisterForm = ({ onSuccess, onLogin }) => {
  const { cadastrar } = useAuthContext();
  const { showLoading, hideLoading } = useLoading();
  const { alert } = useAlert();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");

  const [endereco, setEndereco] = useState({
    cep: "",
    rua: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    estado: "",
  });

  const inputStyle =
    "w-full border border-gray-300 bg-white rounded-lg p-3 text-sm outline-none focus:border-blue-500";

  const handleCadastro = async (e) => {
    e.preventDefault();

    setErro("");

    if (senha.length < 8) {
      setErro("A senha deve ter no mínimo 8 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    const dados = {
      nome: nome.trim(),
      email: email.trim().toLowerCase(),
      telefone: telefone.trim(),
      endereco,
      senha,
    };

    showLoading("Criando sua conta...");

    try {
      const resultado = await cadastrar(dados);

      if (!resultado.sucesso) {
        setErro(resultado.mensagem);
        return;
      }

      hideLoading();

      if (resultado.confirmarEmail) {
        await alert({
          tipo: "info",
          titulo: "Cadastro realizado!",
          mensagem:
            "Sua conta foi criada. Verifique seu e-mail para confirmar o cadastro.",
          textoBotao: "OK",
        });

        onLogin?.();
        return;
      }

      await alert({
        tipo: "sucesso",
        titulo: "Cadastro realizado!",
        mensagem: "Sua conta foi criada com sucesso. Seja bem-vindo!",
        textoBotao: "Continuar",
      });

      onSuccess?.();
    } catch (error) {
      console.error("Erro no cadastro:", error);

      setErro("Não foi possível realizar o cadastro.");
    } finally {
      hideLoading();
    }
  };

  return (
    <form onSubmit={handleCadastro} className="flex flex-col gap-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900">Crie sua conta</h1>

        <p className="text-sm text-slate-500 mt-2">
          Preencha seus dados para começar a comprar.
        </p>
      </div>

      <h2 className="font-semibold text-slate-900">Dados pessoais</h2>

      {/* Nome */}
      <div>
        <label htmlFor="cadastro-nome" className="text-sm">
          Nome completo
        </label>

        <input
          id="cadastro-nome"
          className={inputStyle}
          placeholder="Seu nome completo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          autoComplete="name"
          required
        />
      </div>

      {/* E-mail */}
      <div>
        <label htmlFor="cadastro-email" className="text-sm">
          E-mail
        </label>

        <input
          id="cadastro-email"
          type="email"
          className={inputStyle}
          placeholder="Seu e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </div>

      {/* Telefone */}
      <div>
        <label htmlFor="cadastro-telefone" className="text-sm">
          Telefone / WhatsApp
        </label>

        <input
          id="cadastro-telefone"
          type="tel"
          className={inputStyle}
          placeholder="(24) 99999-9999"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          autoComplete="tel"
          required
        />
      </div>

      <hr className="border-gray-300 my-2" />

      {/* Componente de endereço */}
      <AddressForm endereco={endereco} onChange={setEndereco} />

      <hr className="border-gray-300 my-2" />

      <h2 className="font-semibold text-slate-900">Segurança</h2>

      {/* Senha */}
      <div>
        <label htmlFor="cadastro-senha" className="text-sm">
          Senha
        </label>

        <input
          id="cadastro-senha"
          type="password"
          className={inputStyle}
          placeholder="Mínimo de 8 caracteres"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>

      {/* Confirmar senha */}
      <div>
        <label htmlFor="cadastro-confirmar" className="text-sm">
          Confirmar senha
        </label>

        <input
          id="cadastro-confirmar"
          type="password"
          className={inputStyle}
          placeholder="Repita sua senha"
          value={confirmarSenha}
          onChange={(e) => setConfirmarSenha(e.target.value)}
          autoComplete="new-password"
          required
        />
      </div>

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
        Criar minha conta
      </button>

      <div className="text-center text-sm text-slate-600">
        Já possui uma conta?{" "}
        <button
          type="button"
          onClick={onLogin}
          className="text-blue-600 font-semibold
          cursor-pointer hover:underline"
        >
          Entrar
        </button>
      </div>
    </form>
  );
};

export default RegisterForm;
