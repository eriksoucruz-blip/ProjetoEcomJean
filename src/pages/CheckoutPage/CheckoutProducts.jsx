import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faPlus, faMinus, faTrash } from "@fortawesome/free-solid-svg-icons";

const formatarPreco = (valor) =>
  Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const CheckoutProducts = ({
  produtos = [],
  onAdicionar,
  onDiminuir,
  onRemover,
}) => {
  return (
    <div className="flex-1 min-h-0 lg:overflow-y-auto px-4 divide-y divide-slate-200">
      {produtos.map((product) => {
        const estoqueDisponivel = Number(product.stock) || 0;

        const podeAdicionar =
          product.active && product.quantidade < estoqueDisponivel;

        return (
          <article key={product.id} className="flex items-center gap-3 py-4">
            {/* IMAGEM */}

            <img
              src={product.image}
              alt={product.name}
              className="w-16 h-16 object-contain rounded-lg shrink-0"
            />

            {/* INFORMAÇÕES */}

            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{product.name}</p>

              <p className="text-xs text-slate-500">{product.brand}</p>

              <p className="font-semibold text-green-700 text-sm my-1">
                {formatarPreco(Number(product.price) * product.quantidade)}
              </p>

              {/* QUANTIDADE */}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Diminuir quantidade de ${product.name}`}
                  onClick={() => onDiminuir(product.id)}
                  className="border border-slate-300 rounded w-7 h-7 hover:bg-slate-100 cursor-pointer"
                >
                  <FontAwesomeIcon icon={faMinus} size="xs" />
                </button>

                <span className="text-sm">{product.quantidade}</span>

                <button
                  type="button"
                  aria-label={`Aumentar quantidade de ${product.name}`}
                  onClick={() => onAdicionar(product.id)}
                  disabled={!podeAdicionar}
                  className="border border-slate-300 rounded w-7 h-7 hover:bg-slate-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <FontAwesomeIcon icon={faPlus} size="xs" />
                </button>
              </div>

              {/* AVISO DE ESTOQUE */}

              {product.quantidade > estoqueDisponivel && (
                <p className="text-xs text-red-600 mt-2">
                  Quantidade acima do estoque disponível.
                </p>
              )}
            </div>

            {/* REMOVER */}

            <button
              type="button"
              aria-label={`Remover ${product.name}`}
              onClick={() => onRemover(product.id)}
              className="text-red-500 hover:text-red-700 cursor-pointer p-2"
            >
              <FontAwesomeIcon icon={faTrash} />
            </button>
          </article>
        );
      })}
    </div>
  );
};

export default CheckoutProducts;
