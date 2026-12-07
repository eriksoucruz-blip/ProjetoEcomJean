import { useParams, Link } from "react-router-dom";
import { catalogIndexedById } from "../../utils/catalog";
import ProductDetailHeader from "./ProductDetailHeader";
import ProductDetailInfo from "./ProductDetailInfo";
import ProductSpecifications from "./ProductSpecifications";
import CartOverlay from "../../components/Cart/CartOverlay";

const DetalheitensPage = () => {
  const { id } = useParams();

  const product = catalogIndexedById[id];

  if (!product) {
    return (
      <section className="text-center p-10">
        <h1 className="text-2xl font-bold">Produto não encontrado</h1>

        <Link to="/" className="text-blue-600">
          Voltar para os produtos
        </Link>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto p-4">
      <ProductDetailHeader />

      <ProductDetailInfo product={product} />

      <ProductSpecifications product={product} />

      <CartOverlay />
    </section>
  );
};

export default DetalheitensPage;
