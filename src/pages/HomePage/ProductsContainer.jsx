import { catalog } from "../../utils/catalog";
import ProductCard from "./ProductCard";

const ProductsContainer = ({ femaleProducts }) => {
  return (
    <section className="flex flex-wrap mx-auto justify-center p-2 gap-2">
      {(femaleProducts !== null
        ? catalog.filter((product) => product.feminine === femaleProducts)
        : catalog
      ).map((product) => (
        <ProductCard key={`product_${product.id}_key`} {...product} />
      ))}
    </section>
  );
};

export default ProductsContainer;
