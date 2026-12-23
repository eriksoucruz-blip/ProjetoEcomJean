import { supabase } from "../lib/supabase";
import { FORMAS_PAGAMENTO } from "./financeiroService";

const dataValida = (data) => {
  if (typeof data !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  if (data < "2000-01-01" || data > "9999-12-31") return false;
  const instante = new Date(data + "T00:00:00Z");
  return Number.isFinite(instante.getTime()) &&
    instante.toISOString().slice(0, 10) === data;
};

export const periodoValido = (inicio, fim) =>
  dataValida(inicio) && dataValida(fim) && inicio <= fim;

const validarPeriodo = (inicio, fim) => {
  if (!periodoValido(inicio, fim)) throw new Error("Período inválido.");
};

export const listarMovimentacoesFinanceirasPeriodo = async (inicio, fim, ambiente) => {
  validarPeriodo(inicio, fim);
  const { data, error } = await supabase.rpc("listar_movimentacoes_financeiras_frete_periodo", {
    p_inicio: inicio,
    p_fim: fim,
    p_ambiente: ambiente,
  });
  if (error) throw error;
  if (!Array.isArray(data?.movimentacoes)) {
    throw new Error("Não foi possível consultar as movimentações.");
  }
  const movimentacoes = data.movimentacoes.map((item) => {
    const valor = Number(item.valor);
    if (item.valor == null || !Number.isFinite(valor) || valor < 0) {
      throw new Error("Movimentação com valor inválido.");
    }
    return {
      ...item,
      valor,
      formaPagamento: item.formaPagamento === "nao_aplicavel" ? "Não se aplica" : FORMAS_PAGAMENTO[item.formaPagamento] || item.formaPagamento || "Não informada",
    };
  });
  const controleFrete = data.controle_frete;
  if (!controleFrete || !Array.isArray(controleFrete.pendencias)
      || !Number.isFinite(Number(controleFrete.saldo_pendente))
      || !Number.isFinite(Number(controleFrete.quantidade))) {
    throw new Error("Controle de repasses indisponível.");
  }
  return {
    movimentacoes,
    programadas: Array.isArray(data.programadas) ? data.programadas : [],
    pedidosSemRegistro: Number(data.pedidos_sem_registro || 0),
    controleFrete,
  };
};

export const listarCustosEstoqueFinanceiroPeriodo = async (inicio, fim, ambiente) => {
  validarPeriodo(inicio, fim);
  const { data, error } = await supabase.rpc(
    "listar_custos_estoque_financeiro_periodo",
    {
      p_inicio: inicio,
      p_fim: fim,
      p_ambiente: ambiente,
    },
  );
  if (error) throw error;
  if (!data || data.baixas_valor == null || data.cmv_conhecido == null)
    throw new Error("Indicadores de custo indisponíveis.");
  return data;
};
