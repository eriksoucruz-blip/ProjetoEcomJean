import ProductCard from "./ProductCard";

import useInfiniteProducts from "../../hooks/useInfiniteProducts";

import InfiniteScrollTrigger from "../../components/InfiniteScrollTrigger";

const ProductsContainer = ({ searchParams }) => {
  const filtros = {
    genero: searchParams.get("filterbay"),
    categoria: searchParams.get("category"),
    pesquisa: searchParams.get("search") || "",
    ordenacao: searchParams.get("order") || "recentes",
  };

  const {
    produtos,
    carregando,
    carregamentoInicial,
    temMais,
    erro,
    carregarMais,
    tentarNovamente,
  } = useInfiniteProducts(filtros);

  if (carregamentoInicial) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <>
      {/* LISTAGEM DE PRODUTOS */}

      <section className="flex flex-wrap mx-auto justify-center p-2 gap-2">
        {produtos.map((product) => (
          <ProductCard key={`product_${product.id}_key`} {...product} />
        ))}
      </section>

      {/* MENSAGEM DE ERRO */}

      {erro && (
        <div
          role="alert"
          className="flex flex-col items-center gap-2 mt-4 px-4"
        >
          <p className="text-center text-red-600 text-sm">
            {produtos.length > 0
              ? "Não foi possível atualizar o catálogo. Exibindo os últimos dados carregados."
              : "Não foi possível carregar os produtos."}
          </p>
          <button
            type="button"
            onClick={tentarNovamente}
            disabled={carregando}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 cursor-pointer disabled:opacity-50"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* CARREGAMENTO PROGRESSIVO */}

      {!erro && (
        <InfiniteScrollTrigger
          onLoadMore={carregarMais}
          carregando={carregando}
          temMais={temMais}
        />
      )}
    </>
  );
};

export default ProductsContainer;
