import { useMemo, useRef, useState } from "react";
import { dataLocal } from "../../services/financeiroService";
const MovimentacoesFinanceiras = ({ movimentacoes = [], inicio, fim }) => {
  const exportacaoEmAndamento = useRef(false);
  const [exportando, setExportando] = useState(false);
  const [erroExportacao, setErroExportacao] = useState("");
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

  const movimentacoesOrdenadas = useMemo(
    () => [...movimentacoes].sort((a, b) => b.data.localeCompare(a.data)),
    [movimentacoes],
  );

  const tipoMovimentacao = (item) =>
    item.natureza === "perda"
      ? "Perda (sem caixa)"
      : item.natureza === "programada"
        ? "Programada"
        : item.tipo;

  const exportarExcel = async () => {
    if (!movimentacoesOrdenadas.length || exportacaoEmAndamento.current) return;
    exportacaoEmAndamento.current = true;
    setExportando(true);
    setErroExportacao("");

    try {
      // Carrega a biblioteca somente ao solicitar a exportação.
      const { default: writeExcelFile } =
        await import("write-excel-file/browser");

      const cabecalho = [
        "Data",
        "Descrição",
        "Categoria",
        "Pagamento",
        "Origem",
        "Tipo",
        "Valor (R$)",
      ].map((value) => ({
        value,
        type: String,
        fontWeight: "bold",
        backgroundColor: "#1E293B",
        textColor: "#FFFFFF",
      }));

      const texto = (value) => ({ value: String(value ?? ""), type: String });
      const linhas = movimentacoesOrdenadas.map((item) => {
        // Serial de data do Excel: independente do fuso horário.
        const [ano, mes, dia] = item.data.split("-").map(Number);
        const dataExcel = Date.UTC(ano, mes - 1, dia) / 86400000 + 25569;
        const entrada = item.tipo === "Entrada";
        const valor = (entrada ? 1 : -1) * Number(item.valor);
        if (!Number.isFinite(valor) || !Number.isFinite(dataExcel)) {
          throw new Error("Movimentação inválida para exportação.");
        }

        return [
          { value: dataExcel, type: Number, format: "dd/mm/yyyy" },
          texto(item.descricao),
          texto(item.categoria),
          texto(item.formaPagamento),
          texto(nomeOrigem[item.origem] || "Não informada"),
          texto(tipoMovimentacao(item)),
          {
            value: valor,
            type: Number,
            format: '"R$" #,##0.00;-"R$" #,##0.00',
            textColor: entrada ? "#166534" : "#B91C1C",
          },
        ];
      });

      const sufixo = inicio && fim ? inicio + "_a_" + fim : dataLocal();
      await writeExcelFile([cabecalho, ...linhas], {
        sheet: "Movimentações",
        stickyRowsCount: 1,
        autoFilter: {
          from: { row: 1, column: 1 },
          to: {
            row: linhas.length + 1,
            column: cabecalho.length,
          },
        },
        columns: [15, 48, 27, 22, 22, 24, 19].map((width) => ({ width })),
      }).toFile("HMO_Movimentacoes_" + sufixo + ".xlsx");
    } catch (error) {
      console.error("Erro ao exportar movimentações:", error);
      setErroExportacao(
        error.message || "Não foi possível exportar a planilha.",
      );
    } finally {
      exportacaoEmAndamento.current = false;
      setExportando(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-xl font-bold text-slate-900">
          Movimentações financeiras
        </h2>
        <button
          type="button"
          onClick={exportarExcel}
          disabled={exportando || !movimentacoesOrdenadas.length}
          className="bg-green-700 hover:bg-green-800 text-white rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {exportando ? "Gerando Excel..." : "Baixar Excel"}
        </button>
      </div>
      {erroExportacao && (
        <p role="alert" className="text-sm text-red-600 mb-3">
          {erroExportacao}
        </p>
      )}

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
              <tr
                key={item.id}
                className="hover:bg-[var(--hmo-hover)] transition-colors"
              >
                <td className="p-3 whitespace-nowrap">
                  {formatarData(item.data)}
                </td>

                <td className="p-3">{item.descricao}</td>

                <td className="p-3">{item.categoria}</td>

                <td className="p-3">{item.formaPagamento}</td>
                <td className="p-3">
                  {nomeOrigem[item.origem] || "Não informada"}
                </td>

                <td className="p-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      item.tipo === "Entrada"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {tipoMovimentacao(item)}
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
