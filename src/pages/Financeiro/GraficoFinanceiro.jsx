import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const GraficoFinanceiro = ({ movimentacoes }) => {
  const dadosAgrupados = movimentacoes.reduce((acumulador, item) => {
    const dia = item.data;

    if (!acumulador[dia]) {
      acumulador[dia] = {
        dia,
        receitas: 0,
        despesas: 0,
      };
    }

    if (item.tipo === "Entrada") {
      acumulador[dia].receitas += item.valor;
    } else {
      acumulador[dia].despesas += item.valor;
    }

    return acumulador;
  }, {});

  const dados = Object.values(dadosAgrupados).sort(
    (a, b) => a.dia.localeCompare(b.dia),
  );

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 mb-8">
      <h2 className="text-xl font-bold text-slate-900 mb-5">
        Receitas x Despesas
      </h2>

      {dados.length === 0 ? (
        <div className="h-72 flex items-center justify-center text-slate-500">
          Nenhuma movimentação neste período.
        </div>
      ) : (
        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dados}>
              <CartesianGrid stroke="var(--hmo-linha)" strokeDasharray="3 3" vertical={false} />

              <XAxis
                dataKey="dia"
                tickFormatter={(data) => data.slice(8, 10) + "/" + data.slice(5, 7) + "/" + data.slice(2, 4)}
                tick={{ fill: "var(--hmo-texto-sec)", fontSize: 11 }}
                minTickGap={20}
              />

              <YAxis width={65} tick={{fill:"var(--hmo-texto-sec)"}} />

              <Tooltip
                labelFormatter={(data) => String(data).split("-").reverse().join("/")}
                cursor={{ fill:"var(--hmo-hover)", opacity:0.35 }}
                contentStyle={{ background:"var(--hmo-card)", color:"var(--hmo-texto)", border:"1px solid var(--hmo-linha)", borderRadius:8 }}
                itemStyle={{ color:"var(--hmo-texto)" }}
                labelStyle={{ color:"var(--hmo-texto)" }}
                formatter={(valor) =>
                  Number(valor).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })
                }
              />

              <Legend />

              <Bar
                dataKey="receitas"
                name="Receitas"
                fill="#16a34a"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="despesas"
                name="Despesas"
                fill="#dc2626"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};

export default GraficoFinanceiro;
