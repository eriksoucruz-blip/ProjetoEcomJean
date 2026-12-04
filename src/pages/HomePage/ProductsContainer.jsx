import { catalog } from "../../utils/catalog";
import ProductCard from "./ProductCard";

const ProductsContainer = ({ searchParams }) => {
  return (
    <section className="flex flex-wrap mx-auto justify-center p-2 gap-2">
      {(searchParams.get("filterbay") !== null
        ? catalog.filter(
            (product) =>
              (product.feminine === (searchParams.get("filterbay") === "Fem")),
          )
        : catalog
      ).map((product) => (
        <ProductCard key={`product_${product.id}_key`} {...product} />
      ))}
    </section>
  );
};

export default ProductsContainer;
