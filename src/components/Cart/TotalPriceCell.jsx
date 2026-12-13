const TotalPriceCell = ({ produtos = [], cartItems = {} }) => {
  const totalPrice = produtos.reduce((total, produto) => {
    const quantidade = Number(cartItems[produto.id] || 0);
    const preco = Number(produto.price) || 0;

    return total + preco * quantidade;
  }, 0);

  const totalFormatado = totalPrice.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  return (
    <section className="flex gap-2 justify-between items-center border-t-2 pt-2">
      <p>Total:</p>

      <p className="font-bold text-lg">{totalFormatado}</p>
    </section>
  );
};

export default TotalPriceCell;
