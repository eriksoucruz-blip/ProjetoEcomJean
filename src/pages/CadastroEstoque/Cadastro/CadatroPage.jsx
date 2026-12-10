import { useState } from "react";

import ProductForm from "./ProductForm";

import { cadastrarProduto } from "../../../services/produtosService";

import { useLoading } from "../../../contexts/LoadingContext";

const CadastroPage = () => {
  const { showLoading, hideLoading } = useLoading();

  const [mensagem, setMensagem] = useState(null);

  const salvarProduto = async (dadosProduto) => {
    setMensagem(null);

    showLoading("Cadastrando produto e enviando imagens...");

    try {
      const produto = await cadastrarProduto(dadosProduto);

      setMensagem({
        tipo: "sucesso",
        texto: `Produto ${produto.sku} cadastrado com sucesso!`,
      });
    } catch (error) {
      console.error(error);

      setMensagem({
        tipo: "erro",
        texto: error.message,
      });
    } finally {
      hideLoading();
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
