const MovimentacoesFinanceiras = ({ movimentacoes }) => {
  const formatarMoeda = (valor) =>
    Number(valor).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

  const formatarData = (data) =>
    new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR");

  const nomeOrigem = {
    manual: "Manual",
    mercado_pago: "Mercado Pago",
    despesa: "Despesa",
    estoque: "Estoque",
  };

  const movimentacoesOrdenadas = [...movimentacoes].sort((a, b) =>
    b.data.localeCompare(a.data),
  );

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
      <h2 className="text-xl font-bold text-slate-900 mb-5">
        Movimentações financeiras
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="p-3">Data</th>
              <th className="p-3">Descrição</th>
              <th className="p-3">Categoria</th>
              <th className="p-3">Pagamento</th>
              <th className="p-3">Origem</th>
              <th className="p-3">Tipo</th>
              <th className="p-3 text-right">Valor</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {movimentacoesOrdenadas.map((item) => (
              <tr key={item.id} className="hover:bg-[var(--hmo-hover)] transition-colors">
                <td className="p-3 whitespace-nowrap">
                  {formatarData(item.data)}
                </td>

                <td className="p-3">{item.descricao}</td>

                <td className="p-3">{item.categoria}</td>

                <td className="p-3">{item.formaPagamento}</td>
                <td className="p-3">{nomeOrigem[item.origem] || "Não informada"}</td>

                <td className="p-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      item.tipo === "Entrada"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {item.natureza === "perda" ? "Perda (sem caixa)" : item.natureza === "programada" ? "Programada" : item.tipo}
                  </span>
                </td>

                <td
                  className={`p-3 text-right font-semibold whitespace-nowrap ${
                    item.tipo === "Entrada" ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {item.tipo === "Entrada" ? "+" : "-"}
                  {formatarMoeda(item.valor)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {movimentacoesOrdenadas.length === 0 && (
          <p className="text-center text-slate-500 py-8">
            Nenhuma movimentação encontrada.
          </p>
        )}
      </div>
    </section>
  );
};

export default MovimentacoesFinanceiras;
