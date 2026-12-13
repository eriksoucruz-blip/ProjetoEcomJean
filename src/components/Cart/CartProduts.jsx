import CartItem from "./CartItem";

const CartProducts = ({
  produtos = [],
  cartItems = {},
  carregando = false,
  erro = null,
}) => {
  const ids = Object.keys(cartItems);

  const produtosPorId = Object.fromEntries(
    produtos.map((produto) => [String(produto.id), produto]),
  );

  return (
    <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain pr-1">
      {/* CARRINHO VAZIO */}

      {ids.length === 0 && (
        <p className="text-center text-slate-400 py-10">
          Seu carrinho está vazio.
        </p>
      )}

      {/* CARREGANDO */}

      {carregando && (
        <p className="text-center text-slate-300 py-4">
          Carregando produtos...
        </p>
      )}

      {/* ERRO */}

      {erro && (
        <p role="alert" className="text-center text-red-400 py-4">
          {erro}
        </p>
      )}

      {/* PRODUTOS */}

      {!carregando &&
        !erro &&
        ids.map((id) => {
          const produto = produtosPorId[id];

          if (!produto) return null;

          return (
            <CartItem
              key={id}
              id={produto.id}
              amount={cartItems[id]}
              product={produto}
            />
          );
        })}
    </div>
  );
};

export default CartProducts;
