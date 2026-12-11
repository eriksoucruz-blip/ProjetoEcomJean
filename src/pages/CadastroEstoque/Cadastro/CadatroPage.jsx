import { useState } from "react";

import ProductForm from "./ProductForm";

import { cadastrarProduto } from "../../../services/produtosService";

import { useLoading } from "../../../contexts/LoadingContext";

import { useAlert } from "../../../contexts/AlertContext";

const CadastroPage = () => {
  const { showLoading, hideLoading } = useLoading();

  const { alert, confirm } = useAlert();

  const [mensagem, setMensagem] = useState(null);

  // Salvar produto
  const salvarProduto = async (dadosProduto) => {
    // Confirma antes de cadastrar
    const confirmado = await confirm({
      titulo: "Confirmar cadastro",
      mensagem: `Deseja cadastrar o produto "${dadosProduto.name}"?`,
      textoConfirmar: "Sim, cadastrar",
      textoCancelar: "Não",
    });

    if (!confirmado) {
      return false;
    }

    showLoading("Cadastrando produto e enviando imagens...");

    try {
      const produto = await cadastrarProduto(dadosProduto);

      hideLoading();

      // Mostra a confirmação de sucesso
      await alert({
        tipo: "sucesso",
        titulo: "Cadastro realizado!",
        mensagem: `O produto ${produto.sku} foi cadastrado com sucesso.`,
        textoBotao: "OK",
      });

      return true;
    } catch (error) {
      console.error(error);

      hideLoading();

      await alert({
        tipo: "erro",
        titulo: "Erro no cadastro",
        mensagem: error.message || "Não foi possível cadastrar o produto.",
      });

      return false;
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">
          Cadastro de Produtos
        </h1>

        {mensagem && (
          <div
            role="alert"
            className={`mb-6 p-4 rounded-lg ${
              mensagem.tipo === "sucesso"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {mensagem.texto}
          </div>
        )}

        <ProductForm onSave={salvarProduto} />
      </div>
    </main>
  );
};

export default CadastroPage;
