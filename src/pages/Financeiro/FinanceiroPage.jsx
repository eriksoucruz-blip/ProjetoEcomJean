import { useMemo, useState } from "react";

import ResumoFinanceiro from "./ResumoFinanceiro";
import GraficoFinanceiro from "./GraficoFinanceiro";
import MovimentacoesFinanceiras from "./MovimentacoesFinanceiras";
import LancamentoDespesa from "./LancamentoDespesa";

const movimentacoesIniciais = [
  {
    id: 1,
    data: "2026-12-02",
    descricao: "Venda #1001",
    categoria: "Vendas",
    tipo: "Entrada",
    valor: 459.8,
    formaPagamento: "Pix",
  },
  {
    id: 2,
    data: "2026-12-03",
    descricao: "Compra de embalagens",
    categoria: "Embalagens",
    tipo: "Saída",
    valor: 85,
    formaPagamento: "Pix",
  },
  {
    id: 3,
    data: "2026-12-05",
    descricao: "Venda #1002",
    categoria: "Vendas",
    tipo: "Entrada",
    valor: 229.9,
    formaPagamento: "Cartão",
  },
  {
    id: 4,
    data: "2026-12-06",
    descricao: "Transporte de mercadorias",
    categoria: "Transporte",
    tipo: "Saída",
    valor: 45,
    formaPagamento: "Dinheiro",
  },
  {
    id: 5,
    data: "2026-12-08",
    descricao: "Venda #1003",
    categoria: "Vendas",
    tipo: "Entrada",
    valor: 689.7,
    formaPagamento: "Pix",
  },
  {
    id: 6,
    data: "2026-11-20",
    descricao: "Venda #0998",
    categoria: "Vendas",
    tipo: "Entrada",
    valor: 349.9,
    formaPagamento: "Pix",
  },
];

const FinanceiroPage = () => {
  const [movimentacoes, setMovimentacoes] = useState(movimentacoesIniciais);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  const [mes, setMes] = useState(String(new Date().getMonth() + 1));

  const [ano, setAno] = useState(String(new Date().getFullYear()));

  const movimentacoesFiltradas = useMemo(() => {
    return movimentacoes.filter((item) => {
      const [anoItem, mesItem] = item.data.split("-");

      return anoItem === ano && Number(mesItem) === Number(mes);
    });
  }, [movimentacoes, mes, ano]);

  const receitas = movimentacoesFiltradas
    .filter((item) => item.tipo === "Entrada")
    .reduce((total, item) => total + item.valor, 0);

  const despesas = movimentacoesFiltradas
    .filter((item) => item.tipo === "Saída")
    .reduce((total, item) => total + item.valor, 0);

  const saldo = receitas - despesas;

  const vendas = movimentacoesFiltradas.filter(
    (item) => item.tipo === "Entrada" && item.categoria === "Vendas",
  ).length;

  const adicionarDespesa = (despesa) => {
    const novaDespesa = {
      ...despesa,
      id: crypto.randomUUID(),
      tipo: "Saída",
      valor: Number(despesa.valor),
    };

    setMovimentacoes((anterior) => [novaDespesa, ...anterior]);

    setMostrarFormulario(false);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <section className="max-w-7xl mx-auto">
        {/* CABEÇALHO */}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Gestão Financeira
            </h1>

            <p className="text-slate-500 mt-2">
              Controle de receitas, despesas e saldo do caixa.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMostrarFormulario(true)}
            className="bg-slate-950 hover:bg-slate-700 text-white px-5 py-3 rounded-lg cursor-pointer transition"
          >
            + Nova despesa
          </button>
        </div>

        {/* FILTROS */}

        <div className="flex flex-wrap gap-3 mb-6">
          <select
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            className="border border-slate-300 bg-white rounded-lg px-4 py-2"
          >
            {[
              "Janeiro",
              "Fevereiro",
              "Março",
              "Abril",
              "Maio",
              "Junho",
              "Julho",
              "Agosto",
              "Setembro",
              "Outubro",
              "Novembro",
              "Dezembro",
            ].map((nome, index) => (
              <option key={nome} value={index + 1}>
                {nome}
              </option>
            ))}
          </select>

          <select
            value={ano}
            onChange={(e) => setAno(e.target.value)}
            className="border border-slate-300 bg-white rounded-lg px-4 py-2"
          >
            {Array.from(
              { length: 5 },
              (_, index) => new Date().getFullYear() - index,
            ).map((valor) => (
              <option key={valor} value={valor}>
                {valor}
              </option>
            ))}
          </select>
        </div>

        {/* INDICADORES */}

        <ResumoFinanceiro
          receitas={receitas}
          despesas={despesas}
          saldo={saldo}
          vendas={vendas}
        />

        {/* GRÁFICO */}

        <GraficoFinanceiro movimentacoes={movimentacoesFiltradas} />

        {/* MOVIMENTAÇÕES */}

        <MovimentacoesFinanceiras movimentacoes={movimentacoesFiltradas} />

        {/* FORMULÁRIO */}

        {mostrarFormulario && (
          <LancamentoDespesa
            onClose={() => setMostrarFormulario(false)}
            onSave={adicionarDespesa}
          />
        )}
      </section>
    </main>
  );
};

export default FinanceiroPage;
