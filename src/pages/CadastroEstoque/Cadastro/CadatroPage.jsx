import ProductForm from "./ProductForm";

const CadastroPage = () => {
  const salvarProduto = (produto) => {
    console.log("Produto preparado para cadastro:", produto);

    // Futuramente faremos a integração com o banco de dados.
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Cadastro de Produtos
          </h1>

          <p className="text-slate-500 mt-2">
            Preencha as informações para adicionar um novo produto ao catálogo
            da loja.
          </p>
        </div>

        <ProductForm onSave={salvarProduto} />
      </div>
    </main>
  );
};

export default CadastroPage;
