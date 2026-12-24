import ProductForm from "./ProductForm";
import {
  cadastrarProduto,
  buscarProdutoDuplicado,
} from "../../../services/produtosService";
import { useLoading } from "../../../contexts/LoadingContext";
import { useAlert } from "../../../contexts/AlertContext";

const CadastroPage = () => {
  const { showLoading, hideLoading } = useLoading();
  const { alert, confirm } = useAlert();

  const salvarProduto = async (dadosProduto) => {
    const confirmado = await confirm({
      titulo: "Confirmar cadastro",
      mensagem: `Deseja cadastrar o produto "${dadosProduto.name}"?`,
      textoConfirmar: "Sim, cadastrar",
      textoCancelar: "Não",
    });

    if (!confirmado) return false;

    showLoading("Cadastrando produto e enviando imagens...");
    let produto = null;
    let erroCadastro = null;

    try {
      produto = await cadastrarProduto(dadosProduto);
    } catch (error) {
      console.error("Erro ao cadastrar produto:", error);
      erroCadastro = error;
    } finally {
      hideLoading();
    }

    if (erroCadastro) {
      const mensagemTecnica = String(erroCadastro.message ?? "");
      const produtoDuplicado =
        String(erroCadastro.code ?? "") === "23505" &&
        mensagemTecnica.includes("ux_produtos_identidade_global");

      let skuExistente = null;
      if (produtoDuplicado) {
        try {
          const existente = await buscarProdutoDuplicado(dadosProduto);
          skuExistente = existente?.sku ?? null;
        } catch (erroConsulta) {
          console.error(
            "Não foi possível localizar o SKU duplicado:",
            erroConsulta,
          );
        }
      }

      await alert({
        tipo: produtoDuplicado ? "aviso" : "erro",
        titulo: produtoDuplicado ? "Produto já cadastrado" : "Erro no cadastro",
        mensagem: produtoDuplicado
          ? `Este produto já está cadastrado com as mesmas características.${
              skuExistente ? `\n\nCódigo existente: ${skuExistente}` : ""
            }\n\nVerifique o cadastro existente antes de continuar.`
          : mensagemTecnica || "Não foi possível cadastrar o produto.",
        textoBotao: "OK",
      });
      return false;
    }

    await alert({
      tipo: "sucesso",
      titulo: "Cadastro realizado!",
      mensagem: `O produto ${produto.sku} foi cadastrado com sucesso.`,
      textoBotao: "OK",
    });
    return true;
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">
          Cadastro de Produtos
        </h1>
        <ProductForm onSave={salvarProduto} />
      </div>
    </main>
  );
};

export default CadastroPage;
