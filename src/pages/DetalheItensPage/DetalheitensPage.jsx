import { useEffect, useState } from "react";

import { useParams, Link } from "react-router-dom";

import { buscarProdutoPorId } from "../../services/produtosService";

import { useLoading } from "../../contexts/LoadingContext";

import ProductDetailInfo from "./ProductDetailInfo";
import ProductSpecifications from "./ProductSpecifications";

const DetalheitensPage = () => {
  const { id } = useParams();

  const { showLoading, hideLoading } = useLoading();

  const [product, setProduct] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    let ativo = true;

    const carregarProduto = async () => {
      setCarregando(true);
      setErro(null);
      setProduct(null);

      showLoading("Carregando informações do produto...");

      try {
        const dados = await buscarProdutoPorId(id);

        if (ativo) {
          setProduct(dados);
        }
      } catch (error) {
        console.error("Erro ao carregar produto:", error);

        if (ativo) {
          setErro("Não foi possível carregar o produto.");
        }
      } finally {
        if (ativo) {
          setCarregando(false);
          hideLoading();
        }
      }
    };

    carregarProduto();

    return () => {
      ativo = false;
      hideLoading();
    };
  }, [id]);

  // Aguarda a consulta
  if (carregando) {
    return null;
  }

  // Erro na consulta
  if (erro) {
    return (
      <section className="text-center p-10">
        <h1 className="text-2xl font-bold text-red-600">
          Erro ao carregar produto
        </h1>

        <p className="text-slate-500 mt-3">{erro}</p>

        <Link
          to="/"
          className="inline-block mt-5 text-blue-600 hover:underline"
        >
          Voltar para os produtos
        </Link>
      </section>
    );
  }

  // Produto não encontrado
  if (!product) {
    return (
      <section className="text-center p-10">
        <h1 className="text-2xl font-bold">Produto não encontrado</h1>

        <Link
          to="/"
          className="inline-block mt-5 text-blue-600 hover:underline"
        >
          Voltar para os produtos
        </Link>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto p-4">
      <ProductDetailInfo product={product} />

      <ProductSpecifications product={product} />
    </section>
  );
};

export default DetalheitensPage;
