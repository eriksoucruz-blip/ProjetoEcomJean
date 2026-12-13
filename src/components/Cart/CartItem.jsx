import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faTrash, faPlus, faMinus } from "@fortawesome/free-solid-svg-icons";

import { useCartContext } from "../../contexts/CartContext";

const CartItem = ({ id, amount, product }) => {
  const { addtocart, decreaseunit, removeFromCart } = useCartContext();

  const precoFormatado = Number(product.price).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const estoqueDisponivel = Number(product.stock) || 0;

  const podeAdicionar = product.active && amount < estoqueDisponivel;

  return (
    <article className="relative flex p-2 border border-slate-600 rounded-lg gap-3">
      {/* IMAGEM */}

      <img
        src={product.image}
        alt={product.name}
        className="w-24 h-24 object-contain rounded-md bg-white"
      />

      {/* REMOVER */}

      <button
        type="button"
        aria-label={`Remover ${product.name} do carrinho`}
        onClick={() => removeFromCart(id)}
        className="absolute top-2 right-2 text-red-400 hover:text-red-300 cursor-pointer transition"
      >
        <FontAwesomeIcon icon={faTrash} />
      </button>

      {/* INFORMAÇÕES */}

      <div className="flex-1 min-w-0 pr-5">
        <p className="font-semibold text-sm break-words">{product.name}</p>

        <p className="text-xs text-slate-300">{product.brand}</p>

        <p className="text-sm font-medium mt-2">{precoFormatado}</p>

        {/* QUANTIDADE */}

        <div className="flex items-center gap-3 mt-3">
          <button
            type="button"
            onClick={() => decreaseunit(id)}
            aria-label="Diminuir quantidade"
            className="border border-slate-500 rounded-md p-1 hover:bg-slate-700 cursor-pointer transition"
          >
            <FontAwesomeIcon icon={faMinus} />
          </button>

          <span className="text-sm font-semibold">{amount}</span>

          <button
            type="button"
            onClick={() => addtocart(id)}
            disabled={!podeAdicionar}
            aria-label="Aumentar quantidade"
            className="border border-slate-500 rounded-md p-1 hover:bg-slate-700 cursor-pointer transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FontAwesomeIcon icon={faPlus} />
          </button>
        </div>

        {/* AVISO DE ESTOQUE */}

        {amount >= estoqueDisponivel && (
          <p className="text-xs text-amber-300 mt-2">
            Limite de estoque disponível.
          </p>
        )}
      </div>
    </article>
  );
};

export default CartItem;
