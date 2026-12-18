
const ProductSpecifications = ({ product }) => {
  const categoria = product.familia?.category || product.category;

  const especificacoes = [
    {
      nome: "Gênero",
      valor: product.gender,
    },
    {
      nome: "Cor",
      valor: product.color,
    },

    // Relógios
    ...(categoria === "Relógios"
      ? [
          {
            nome: "Material da caixa",
            valor: product.caseMaterial,
          },
          {
            nome: "Material da pulseira",
            valor: product.strapMaterial,
          },
        ]
      : []),

    // Acessórios
    ...(categoria === "Acessórios"
      ? [
          {
            nome: "Material",
            valor: product.material,
          },
          {
            nome: "Banho",
            valor: product.banho,
          },
          {
            nome: "Tamanho / comprimento",
            valor: product.tamanho,
          },
        ]
      : []),

    {
      nome: "Tipo",
      valor: product.type,
    },
    {
      nome: "Marca",
      valor: product.brand,
    },
  ];

  return (
    <div className="mt-6 bg-stone-100 rounded-xl shadow-md p-6">
      <h2 className="text-xl font-bold mb-4">Especificações do produto</h2>

      <div className="divide-y divide-slate-300">
        {especificacoes
          .filter((item) => item.valor)
          .map((item) => (
            <div key={item.nome} className="flex justify-between gap-4 py-3">
              <span className="text-slate-700">{item.nome}</span>

              <span className="text-slate-900 text-right font-medium">
                {item.valor}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
};

export default ProductSpecifications;
