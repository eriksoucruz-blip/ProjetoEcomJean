import { useLoading } from "../../contexts/LoadingContext";
import { useCallback, useEffect, useState } from "react";

import DespesasProgramadas from "./DespesasProgramadas";
import ResumoFinanceiro from "./ResumoFinanceiro";
import GraficoFinanceiro from "./GraficoFinanceiro";
import MovimentacoesFinanceiras from "./MovimentacoesFinanceiras";
import LancamentoDespesa from "./LancamentoDespesa";
import ControleRepasseFrete from "../../components/ControleRepasseFrete";
import { moeda } from "../../services/estoqueService";
import {
  listarMovimentacoesFinanceirasPeriodo,
  listarCustosEstoqueFinanceiroPeriodo,
  periodoValido,
} from "../../services/financeiroPeriodoService";
import {
  dataLocal,
  obterConfiguracaoPagamentos,
  registrarDespesaFinanceira,
} from "../../services/financeiroService";

const periodoInicial = () => {
  const hoje = dataLocal();
  return { inicio: hoje.slice(0, 7) + "-01", fim: hoje };
};

const FinanceiroPage = () => {
  const { withLoading } = useLoading();
  const [periodo, setPeriodo] = useState(periodoInicial);
  const [filtro, setFiltro] = useState(periodoInicial);
  const [erroPeriodo, setErroPeriodo] = useState("");
  const { inicio, fim } = periodo;
  const ambiente = "real";
  const [config, setConfig] = useState(null);
  const [erroConfig, setErroConfig] = useState("");
  const [versaoConfig, setVersaoConfig] = useState(0);
  const [revisao, setRevisao] = useState(0);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [contasAbertas, setContasAbertas] = useState(false);
  const [fretesAbertos, setFretesAbertos] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [extrato, setExtrato] = useState({
    chave: null,
    carregando: true,
    erro: "",
    movimentacoes: [],
    pedidosSemRegistro: 0,
  });
  const fecharFormulario = useCallback(() => setMostrarFormulario(false), []);
  const chave = [inicio, fim, ambiente, revisao].join("|");

  useEffect(() => {
    let ativo = true;
    setErroConfig("");
    obterConfiguracaoPagamentos()
      .then((dados) => {
        if (!ativo) return;
        setConfig(dados);
      })
      .catch((error) => {
        if (ativo) {
          setConfig(null);
          setErroConfig(
            error.message || "Não foi possível consultar a configuração.",
          );
        }
      });
    return () => {
      ativo = false;
    };
  }, [versaoConfig]);

  useEffect(() => {
    if (!ambiente || !config) return;
    let ativo = true;
    setExtrato({
      chave,
      carregando: true,
      erro: "",
      movimentacoes: [],
      pedidosSemRegistro: 0,
    });
    withLoading(
      () =>
        Promise.all([
          listarMovimentacoesFinanceirasPeriodo(inicio, fim, ambiente),
          listarCustosEstoqueFinanceiroPeriodo(inicio, fim, ambiente),
        ]),
      "Consultando financeiro...",
    )
      .then(([dados, custos]) => {
        if (ativo)
          setExtrato({ chave, carregando: false, erro: "", ...dados, custos });
      })
      .catch((error) => {
        if (ativo)
          setExtrato({
            chave,
            carregando: false,
            erro: error.message || "Não foi possível consultar o financeiro.",
            movimentacoes: [],
            pedidosSemRegistro: 0,
          });
      });
    return () => {
      ativo = false;
    };
  }, [inicio, fim, ambiente, config, chave, withLoading]);

  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === "visible") setRevisao((v) => v + 1);
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, []);

  const carregando =
    !config || !ambiente || extrato.chave !== chave || extrato.carregando;
  const erro = extrato.chave === chave ? extrato.erro : "";
  const pronto = !carregando && !erro;
  const movimentacoes = pronto ? extrato.movimentacoes : [];
  const contasPendentes =
    pronto && Array.isArray(extrato.programadas) ? extrato.programadas : [];
  const valorPendente =
    contasPendentes.reduce(
      (s, p) => s + Math.round(Number(p.valor || 0) * 100),
      0,
    ) / 100;
  // Todas as contas em aberto continuam disponíveis, independentemente do extrato.
  const vencemPeriodo = contasPendentes.filter(
    (p) => p.data && p.data >= inicio && p.data <= fim,
  ).length;
  // Valor de terceiros não compõe receitas/despesas gerenciais.
  const movimentacoesGerenciais = movimentacoes.filter(
    (item) => !["frete_recebido", "frete_repassado"].includes(item.natureza),
  );
  const soma = (lista, filtro) =>
    lista
      .filter(filtro)
      .reduce((total, item) => total + Math.round(item.valor * 100), 0) / 100;
  const receitas = soma(movimentacoesGerenciais, (i) => i.tipo === "Entrada");
  const despesas = soma(movimentacoesGerenciais, (i) => i.tipo === "Saída");
  const saldo = Math.round((receitas - despesas) * 100) / 100;

  // Caixa considera todos os recebimentos e os desembolsos efetivos.
  // Perdas e contas não pagas não são novo desembolso.
  const receitasCaixa = soma(movimentacoes, (i) => i.tipo === "Entrada");
  const despesasCaixa = soma(
    movimentacoes,
    (i) =>
      i.tipo === "Saída" && ["caixa", "frete_repassado"].includes(i.natureza),
  );
  const fretesRecebidos = soma(
    movimentacoes,
    (i) => i.natureza === "frete_recebido",
  );
  const fretesRepassados = soma(
    movimentacoes,
    (i) => i.natureza === "frete_repassado",
  );
  const controleFrete = pronto ? extrato.controleFrete : null;
  const pendenciasFrete = controleFrete?.pendencias || [];
  const vendas = movimentacoesGerenciais.filter(
    (item) => item.tipo === "Entrada" && item.categoria === "Vendas",
  ).length;

  const podeLancar = Boolean(
    config && ambiente && config.financeiro_real_habilitado,
  );

  const adicionarDespesa = async (despesa, requisicao) => {
    if (!podeLancar) throw new Error("Lançamentos estão desativados.");
    await withLoading(
      () => registrarDespesaFinanceira(despesa, requisicao, ambiente),
      "Registrando despesa...",
    );
    // Preserva o período consultado e o amplia para incluir a despesa.
    const novoPeriodo = {
      inicio: despesa.data < inicio ? despesa.data : inicio,
      fim: despesa.data > fim ? despesa.data : fim,
    };
    setPeriodo(novoPeriodo);
    setFiltro(novoPeriodo);
    setErroPeriodo("");
    setMostrarFormulario(false);
    setMensagem("Despesa registrada.");
    setRevisao((v) => v + 1);
  };

  const consultarPeriodo = (event) => {
    event.preventDefault();
    if (!periodoValido(filtro.inicio, filtro.fim)) {
      setErroPeriodo(
        "Informe datas válidas. O início deve ser anterior ou igual ao fim.",
      );
      return;
    }
    setErroPeriodo("");
    setMensagem("");
    if (filtro.inicio === inicio && filtro.fim === fim) {
      setRevisao((v) => v + 1);
    } else {
      setPeriodo({ ...filtro });
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <section className="max-w-7xl mx-auto">
        <div className="flex justify-between items-start flex-wrap gap-3 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Gestão Financeira
            </h1>
            <p className="text-slate-500 mt-2">
              Controle de receitas, despesas e saldo do período.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setVersaoConfig((v) => v + 1);
                setRevisao((v) => v + 1);
                setMensagem("");
              }}
              className="border border-slate-300 rounded-lg px-4 py-2.5 cursor-pointer"
            >
              Atualizar
            </button>
            <button
              type="button"
              disabled={!podeLancar || carregando}
              onClick={() => {
                setMensagem("");
                setMostrarFormulario(true);
              }}
              className="bg-slate-950 hover:bg-slate-700 text-white rounded-lg px-5 py-2.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              + Nova despesa
            </button>
          </div>
        </div>

        <form
          onSubmit={consultarPeriodo}
          className="flex flex-wrap items-end gap-3 mb-4"
        >
          <label className="block text-sm flex-1 min-w-[135px] sm:flex-none">
            Data inicial
            <input
              type="date"
              required
              min="2000-01-01"
              max="9999-12-31"
              value={filtro.inicio}
              onChange={(e) => {
                setFiltro((v) => ({ ...v, inicio: e.target.value }));
                setErroPeriodo("");
              }}
              className="mt-1 block w-full border border-slate-300 bg-white rounded-lg px-3 py-2"
            />
          </label>
          <label className="block text-sm flex-1 min-w-[135px] sm:flex-none">
            Data final
            <input
              type="date"
              required
              min="2000-01-01"
              max="9999-12-31"
              value={filtro.fim}
              onChange={(e) => {
                setFiltro((v) => ({ ...v, fim: e.target.value }));
                setErroPeriodo("");
              }}
              className="mt-1 block w-full border border-slate-300 bg-white rounded-lg px-3 py-2"
            />
          </label>
          <button
            type="submit"
            disabled={carregando && !erroConfig}
            className="w-full sm:w-auto bg-slate-950 hover:bg-slate-700 text-white rounded-lg px-5 py-2.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Consultar
          </button>
        </form>
        {erroPeriodo && (
          <p role="alert" className="text-sm text-red-600 mb-4">
            {erroPeriodo}
          </p>
        )}
        <p className="text-sm text-slate-500 mb-4">
          Período consultado: {inicio.split("-").reverse().join("/")} a{" "}
          {fim.split("-").reverse().join("/")}
        </p>
        {config && !config.financeiro_real_habilitado && (
          <p className="mb-4 text-sm text-slate-500">
            Novos lançamentos estão desativados.
          </p>
        )}
        {mensagem && (
          <p role="status" className="mb-4 text-sm font-medium text-green-700">
            {mensagem}
          </p>
        )}

        {erroConfig || erro ? (
          <p role="alert" className="text-red-600 mb-4">
            {erroConfig || erro}
          </p>
        ) : carregando ? (
          <p role="status" className="text-slate-500">
            Carregando movimentações...
          </p>
        ) : (
          <>
            {extrato.pedidosSemRegistro > 0 && (
              <p className="mb-4 text-sm text-amber-700">
                {extrato.pedidosSemRegistro} pedido(s) pago(s) do período sem
                registro financeiro classificado. Esses pedidos antigos não
                estão incluídos automaticamente nos totais.
              </p>
            )}
            <ResumoFinanceiro
              receitas={receitas}
              despesas={despesas}
              saldo={saldo}
              vendas={vendas}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <div className="rounded-xl bg-white border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Recebimentos confirmados
                </p>
                <p className="text-xl font-bold text-green-700">
                  {moeda(receitasCaixa)}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Desembolsos confirmados
                </p>
                <p className="text-xl font-bold text-red-600">
                  {moeda(despesasCaixa)}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Saldo de caixa do período
                </p>
                <p className="text-xl font-bold">
                  {moeda(receitasCaixa - despesasCaixa)}
                </p>
              </div>
            </div>
            {controleFrete && (
              <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 mb-6">
                <button
                  type="button"
                  aria-expanded={fretesAbertos}
                  aria-controls="hmo-repasses-pendentes"
                  onClick={() => setFretesAbertos((v) => !v)}
                  className="w-full text-left flex items-center justify-between flex-wrap gap-3 cursor-pointer"
                >
                  <span>
                    <span className="block text-lg font-bold text-slate-900">
                      Controle de fretes
                    </span>

                    <span className="block text-sm text-slate-600 mt-1">
                      {controleFrete.quantidade} pedido(s) com frete em aberto
                    </span>
                  </span>

                  <span className="flex items-center gap-3 font-bold text-amber-700">
                    {moeda(controleFrete.saldo_pendente)}

                    <span aria-hidden="true">{fretesAbertos ? "▲" : "▼"}</span>
                  </span>
                </button>

                {fretesAbertos && (
                  <div id="hmo-repasses-pendentes" className="space-y-3 mt-4">
                    {/* Resumo dos fretes */}

                    <div className="grid grid-cols-2 gap-3">
                      <div className="border border-slate-200 rounded-lg p-3">
                        <p className="text-sm text-slate-500">
                          Recebidos no período
                        </p>

                        <p className="font-bold text-green-700">
                          {moeda(fretesRecebidos)}
                        </p>
                      </div>

                      <div className="border border-slate-200 rounded-lg p-3">
                        <p className="text-sm text-slate-500">
                          Repassados no período
                        </p>

                        <p className="font-bold">{moeda(fretesRepassados)}</p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500">
                      Valores de terceiros não compõem o resultado gerencial. O
                      saldo em aberto considera todas as datas.
                    </p>

                    {/* Pedidos pendentes */}

                    {!pendenciasFrete.length && (
                      <p className="text-sm text-slate-500">
                        Nenhum frete em aberto.
                      </p>
                    )}

                    {pendenciasFrete.map((controle) => (
                      <ControleRepasseFrete
                        key={controle.pedido_id}
                        controle={controle}
                        permitido={podeLancar}
                        onAtualizar={() => setRevisao((v) => v + 1)}
                      />
                    ))}

                    {Number(controleFrete.quantidade) >
                      pendenciasFrete.length && (
                      <p className="text-xs text-slate-500">
                        Exibindo as 100 pendências mais antigas.
                      </p>
                    )}
                  </div>
                )}
              </section>
            )}

            <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 mb-6">
              <button
                type="button"
                aria-expanded={contasAbertas}
                aria-controls="hmo-contas-a-pagar"
                onClick={() => setContasAbertas((v) => !v)}
                className="w-full text-left flex items-center justify-between flex-wrap gap-3"
              >
                <span>
                  <span className="block text-lg font-bold text-slate-900">
                    Contas a pagar
                  </span>
                  <span className="block text-sm text-slate-600 mt-1">
                    {contasPendentes.length} parcela(s) em aberto ·{" "}
                    {vencemPeriodo} com vencimento no período
                  </span>
                </span>
                <span className="flex items-center gap-3 font-bold text-amber-700">
                  {moeda(valorPendente)}{" "}
                  <span aria-hidden="true">{contasAbertas ? "▲" : "▼"}</span>
                </span>
              </button>
              {contasAbertas && (
                <div id="hmo-contas-a-pagar" className="mt-4">
                  <DespesasProgramadas
                    contas={contasPendentes}
                    onAtualizar={() => setRevisao((v) => v + 1)}
                    permitido={podeLancar}
                  />
                </div>
              )}
            </section>

            {extrato.custos && (
              <section className="bg-white border border-slate-200 rounded-xl p-4 mb-6">
                <h2 className="text-lg font-bold text-slate-900 mb-3">
                  Custos e margem de mercadorias
                </h2>
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                  {[
                    [
                      "Receita de produtos (sem frete)",
                      moeda(extrato.custos.receita_produtos),
                    ],
                    [
                      Number(extrato.custos.vendas_sem_custo) > 0
                        ? "CMV conhecido (parcial)"
                        : "CMV",
                      moeda(extrato.custos.cmv_conhecido),
                    ],
                    [
                      "Margem bruta dos produtos",
                      extrato.custos.margem_bruta == null
                        ? "Custo incompleto"
                        : moeda(extrato.custos.margem_bruta),
                    ],
                    ["Baixas de estoque", moeda(extrato.custos.baixas_valor)],
                  ].map(([nome, valor]) => (
                    <div
                      key={nome}
                      className="border border-slate-200 rounded-lg p-3"
                    >
                      <p className="text-sm text-slate-500">{nome}</p>
                      <p className="font-bold text-slate-900">{valor}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-3">
                  Baixas: {extrato.custos.baixas_quantidade} unidade(s). As
                  perdas entram nas despesas gerenciais, sem novo desembolso. O
                  CMV é mostrado separadamente, sem duplicar o custo da NF no
                  caixa.
                </p>
                {extrato.custos.baixas_por_motivo?.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {extrato.custos.baixas_por_motivo.map((m) => (
                      <div
                        key={m.motivo}
                        className="rounded-lg border border-slate-200 p-2 text-sm"
                      >
                        <p>
                          {m.motivo} · {m.quantidade} un.
                        </p>
                        <p className="font-semibold text-red-600">
                          {moeda(m.valor)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {Number(extrato.custos.vendas_sem_custo) > 0 && (
                  <p className="text-sm text-amber-700 mt-2">
                    {extrato.custos.vendas_sem_custo} venda(s) recebida(s) sem
                    custo completo. A margem só será calculada quando todos os
                    custos do período forem conhecidos.
                  </p>
                )}
              </section>
            )}
            <GraficoFinanceiro movimentacoes={movimentacoesGerenciais} />
            <MovimentacoesFinanceiras
              movimentacoes={movimentacoes}
              inicio={inicio}
              fim={fim}
            />
          </>
        )}

        {mostrarFormulario && (
          <LancamentoDespesa
            onClose={fecharFormulario}
            onSave={adicionarDespesa}
          />
        )}
      </section>
    </main>
  );
};

export default FinanceiroPage;
