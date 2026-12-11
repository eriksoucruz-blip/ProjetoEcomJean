import ProductCard from "./ProductCard";

import useInfiniteProducts from "../../hooks/useInfiniteProducts";

import InfiniteScrollTrigger from "../../components/InfiniteScrollTrigger";

const ProductsContainer = ({ searchParams }) => {
  const filtro = searchParams.get("filterbay");

  const {
    produtos,
    carregando,
    carregamentoInicial,
    temMais,
    erro,
    carregarMais,
  } = useInfiniteProducts(filtro);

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
        <p className="text-center text-red-600 mt-4">
          Não foi possível carregar os produtos.
        </p>
      )}

      {/* CARREGAMENTO PROGRESSIVO */}

      <InfiniteScrollTrigger
        onLoadMore={carregarMais}
        carregando={carregando}
        temMais={temMais}
      />
    </>
  );
};

export default ProductsContainer;
