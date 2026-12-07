const ProductSpecifications = ({ product }) => {
  return (
    <div className="mt-6 bg-stone-100 rounded-xl shadow-md p-6">
      <h2 className="text-xl font-bold mb-4">Especificações do produto</h2>

      <div className="divide-y divide-slate-300">
        <div className="flex justify-between py-3">
          <span>Gênero</span>
          <span>{product.gender}</span>
        </div>

        <div className="flex justify-between py-3">
          <span>Cor</span>
          <span>{product.color}</span>
        </div>

        <div className="flex justify-between py-3">
          <span>Material da caixa</span>
          <span>{product.caseMaterial}</span>
        </div>

        <div className="flex justify-between py-3">
          <span>Material da pulseira</span>
          <span>{product.strapMaterial}</span>
        </div>

        <div className="flex justify-between py-3">
          <span>Tipo</span>
          <span>{product.type}</span>
        </div>

        <div className="flex justify-between py-3">
          <span>Marca</span>
          <span>{product.brand}</span>
        </div>
      </div>
    </div>
  );
};

export default ProductSpecifications;
