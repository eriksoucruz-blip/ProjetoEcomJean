import { useLoading } from "../../contexts/LoadingContext";
import { useCallback, useEffect, useState } from "react";

import DespesasProgramadas from "./DespesasProgramadas";
import ResumoFinanceiro from "./ResumoFinanceiro";
import GraficoFinanceiro from "./GraficoFinanceiro";
import MovimentacoesFinanceiras from "./MovimentacoesFinanceiras";
import LancamentoDespesa from "./LancamentoDespesa";
import { listarCustosEstoqueFinanceiro, moeda } from "../../services/estoqueService";
import {
  dataLocal, obterConfiguracaoPagamentos, listarMovimentacoesFinanceiras,
  registrarDespesaFinanceira,
} from "../../services/financeiroService";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const FinanceiroPage = () => {
  const { withLoading } = useLoading();
  const [anoAtual, mesAtual] = dataLocal().split("-");
  const [mes, setMes] = useState(String(Number(mesAtual)));
  const [ano, setAno] = useState(anoAtual);
  const ambiente = "real";
  const [config, setConfig] = useState(null);
  const [erroConfig, setErroConfig] = useState("");
  const [versaoConfig, setVersaoConfig] = useState(0);
  const [revisao, setRevisao] = useState(0);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [extrato, setExtrato] = useState({
    chave: null, carregando: true, erro: "", movimentacoes: [], pedidosSemRegistro: 0,
  });
  const fecharFormulario = useCallback(() => setMostrarFormulario(false), []);
  const chave = `${ano}-${mes}-${ambiente}-${revisao}`;

  useEffect(() => {
    let ativo = true;
    setErroConfig("");
    obterConfiguracaoPagamentos().then((dados) => {
      if (!ativo) return;
      setConfig(dados);
    }).catch((error) => {
      if (ativo) {
        setConfig(null);
        setErroConfig(error.message || "Não foi possível consultar a configuração.");
      }
    });
    return () => { ativo = false; };
  }, [versaoConfig]);

  useEffect(() => {
    if (!ambiente || !config) return;
    let ativo = true;
    setExtrato({ chave, carregando: true, erro: "", movimentacoes: [], pedidosSemRegistro: 0 });
    withLoading(() => Promise.all([
      listarMovimentacoesFinanceiras(ano, mes, ambiente),
      listarCustosEstoqueFinanceiro(ano, mes, ambiente),
    ]), "Consultando financeiro...").then(([dados, custos]) => {
      if (ativo) setExtrato({ chave, carregando: false, erro: "", ...dados, custos });
    }).catch((error) => {
      if (ativo) setExtrato({
        chave, carregando: false, erro: error.message || "Não foi possível consultar o financeiro.",
        movimentacoes: [], pedidosSemRegistro: 0,
      });
    });
    return () => { ativo = false; };
  }, [ano, mes, ambiente, config, chave, withLoading]);

  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === "visible") setRevisao((v) => v + 1);
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, []);

  const carregando = !config || !ambiente || extrato.chave !== chave || extrato.carregando;
  const erro = extrato.chave === chave ? extrato.erro : "";
  const pronto = !carregando && !erro;
  const movimentacoes = pronto ? extrato.movimentacoes : [];
  const soma = (tipo) => movimentacoes
    .filter((item) => item.tipo === tipo)
    .reduce((total, item) => total + Math.round(item.valor * 100), 0) / 100;
  const receitas = soma("Entrada");
  const despesas = soma("Saída");
  const saldo = Math.round((receitas - despesas) * 100) / 100;
  const despesasCaixa = movimentacoes.filter((i)=>i.tipo==="Saída" && i.natureza==="caixa").reduce((t,i)=>t+Math.round(i.valor*100),0)/100;
  const vendas = movimentacoes.filter((item) => item.tipo === "Entrada" && item.categoria === "Vendas").length;

  const podeLancar = Boolean(config && ambiente &&
    config.financeiro_real_habilitado);

  const adicionarDespesa = async (despesa, requisicao) => {
    if (!podeLancar) throw new Error("Lançamentos estão desativados.");
    await withLoading(() => registrarDespesaFinanceira(despesa, requisicao, ambiente), "Registrando despesa...");
    // Exibe o período da despesa, inclusive quando lançada retroativamente.
    const [a, m] = despesa.data.split("-");
    setAno(a);
    setMes(String(Number(m)));
    setMostrarFormulario(false);
    setMensagem("Despesa registrada.");
    setRevisao((v) => v + 1);
  };

  const anos = [...new Set([Number(ano), ...Array.from({ length: 5 }, (_, i) => Number(anoAtual) - i)])].sort((a,b) => b-a);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <section className="max-w-7xl mx-auto">
        <div className="flex justify-between items-start flex-wrap gap-3 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Gestão Financeira</h1>
            <p className="text-slate-500 mt-2">Controle de receitas, despesas e saldo do período.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button"
              onClick={() => { setVersaoConfig((v) => v + 1); setRevisao((v) => v + 1); setMensagem(""); }}
              className="border border-slate-300 rounded-lg px-4 py-2.5 cursor-pointer">
              Atualizar
            </button>
            <button type="button" disabled={!podeLancar || carregando}
              onClick={() => { setMensagem(""); setMostrarFormulario(true); }}
              className="bg-slate-950 hover:bg-slate-700 text-white rounded-lg px-5 py-2.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
              + Nova despesa
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-4">
          <label className="block text-sm">
            Mês
            <select value={mes} onChange={(e) => { setMes(e.target.value); setMensagem(""); }}
              className="mt-1 block border border-slate-300 bg-white rounded-lg px-4 py-2">
              {MESES.map((nome, i) => <option key={nome} value={i+1}>{nome}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            Ano
            <select value={ano} onChange={(e) => { setAno(e.target.value); setMensagem(""); }}
              className="mt-1 block border border-slate-300 bg-white rounded-lg px-4 py-2">
              {anos.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
            </select>
          </label>
        </div>
        {config && !config.financeiro_real_habilitado && <p className="mb-4 text-sm text-slate-500">Novos lançamentos estão desativados.</p>}
        {mensagem && <p role="status" className="mb-4 text-sm font-medium text-green-700">{mensagem}</p>}

        {erroConfig || erro ? (
          <p role="alert" className="text-red-600 mb-4">{erroConfig || erro}</p>
        ) : carregando ? (
          <p role="status" className="text-slate-500">Carregando movimentações...</p>
        ) : (
          <>
            {extrato.pedidosSemRegistro > 0 && (
              <p className="mb-4 text-sm text-amber-700">
                {extrato.pedidosSemRegistro} pedido(s) pago(s) do período sem registro financeiro classificado.
                Esses pedidos antigos não estão incluídos automaticamente nos totais.
              </p>
            )}
            <ResumoFinanceiro receitas={receitas} despesas={despesas} saldo={saldo} vendas={vendas} />
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="rounded-xl bg-white border border-slate-200 p-4"><p className="text-sm text-slate-500">Desembolsos confirmados</p><p className="text-xl font-bold text-red-600">{moeda(despesasCaixa)}</p></div>
              <div className="rounded-xl bg-white border border-slate-200 p-4"><p className="text-sm text-slate-500">Saldo de caixa do período</p><p className="text-xl font-bold">{moeda(receitas-despesasCaixa)}</p></div>
            </div>
            <DespesasProgramadas contas={extrato.programadas || []} onAtualizar={()=>setRevisao(v=>v+1)} permitido={podeLancar}/>

            {extrato.custos && (
              <section className="bg-white border border-slate-200 rounded-xl p-4 mb-6">
                <h2 className="text-lg font-bold text-slate-900 mb-3">Custos e margem de mercadorias</h2>
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                  {[
                    ["Receita de produtos (sem frete)", moeda(extrato.custos.receita_produtos)],
                    [Number(extrato.custos.vendas_sem_custo)>0?"CMV conhecido (parcial)":"CMV", moeda(extrato.custos.cmv_conhecido)],
                    ["Margem bruta dos produtos", extrato.custos.margem_bruta==null?"Custo incompleto":moeda(extrato.custos.margem_bruta)],
                    ["Baixas de estoque", moeda(extrato.custos.baixas_valor)],
                  ].map(([nome,valor])=>(
                    <div key={nome} className="border border-slate-200 rounded-lg p-3">
                      <p className="text-sm text-slate-500">{nome}</p>
                      <p className="font-bold text-slate-900">{valor}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-3">
                  Baixas: {extrato.custos.baixas_quantidade} unidade(s). As perdas entram nas despesas gerenciais, sem novo desembolso. O CMV é mostrado separadamente, sem duplicar o custo da NF no caixa.
                </p>
                {extrato.custos.baixas_por_motivo?.length>0 && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {extrato.custos.baixas_por_motivo.map((m)=>(
                      <div key={m.motivo} className="rounded-lg border border-slate-200 p-2 text-sm">
                        <p>{m.motivo} · {m.quantidade} un.</p>
                        <p className="font-semibold text-red-600">{moeda(m.valor)}</p>
                      </div>
                    ))}
                  </div>
                )}
                {Number(extrato.custos.vendas_sem_custo)>0 && (
                  <p className="text-sm text-amber-700 mt-2">
                    {extrato.custos.vendas_sem_custo} venda(s) recebida(s) sem custo completo. A margem só será calculada quando todos os custos do período forem conhecidos.
                  </p>
                )}
              </section>
            )}
            <GraficoFinanceiro movimentacoes={movimentacoes} />
            <MovimentacoesFinanceiras movimentacoes={movimentacoes} />
          </>
        )}

        {mostrarFormulario && (
          <LancamentoDespesa onClose={fecharFormulario} onSave={adicionarDespesa} />
        )}
      </section>
    </main>
  );
};

export default FinanceiroPage;
