import { supabase } from "../lib/supabase";

export const FORMAS_PAGAMENTO = {
  pix: "Pix",
  cartao: "Cartão",
  dinheiro: "Dinheiro",
  transferencia: "Transferência",
  boleto: "Boleto",
};

export const dataLocal = () =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

export const obterConfiguracaoPagamentos = async () => {
  const { data, error } = await supabase.rpc("obter_configuracao_pagamentos");
  if (error) throw error;
  if (!data || typeof data.simulacao_habilitada !== "boolean" ||
      typeof data.manual_real_habilitado !== "boolean" ||
      typeof data.financeiro_real_habilitado !== "boolean") {
    throw new Error("Configuração de pagamentos indisponível.");
  }
  return data;
};

export const listarMovimentacoesFinanceiras = async (ano, mes, ambiente) => {
  const { data, error } = await supabase.rpc("listar_movimentacoes_financeiras", {
    p_ano: Number(ano),
    p_mes: Number(mes),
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
  return {
    movimentacoes,
    programadas: Array.isArray(data.programadas) ? data.programadas : [],
    pedidosSemRegistro: Number(data.pedidos_sem_registro || 0),
  };
};

export const criarRequisicaoDespesa = () => {
  // Compatível com HTTP local quando randomUUID não está disponível.
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

export const registrarDespesaFinanceira = async (despesa, requisicao, ambiente) => {
  const valor = Number(despesa.valor);
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error("Informe um valor válido.");
  }
  const { data, error } = await supabase.rpc("registrar_despesa_financeira", {
    p_requisicao: requisicao,
    p_data: despesa.data,
    p_descricao: despesa.descricao.trim(),
    p_categoria: despesa.categoria,
    p_valor: valor,
    p_forma_pagamento: despesa.formaPagamento,
    p_ambiente: ambiente,
    p_observacao: despesa.observacoes?.trim() || null,
  });
  if (error) throw error;
  if (!data) throw new Error("A despesa não foi registrada.");
  return data;
};

export const confirmarDespesaProgramada = async (id, dataPagamento) => {
  const { data, error } = await supabase.rpc("confirmar_pagamento_despesa_programada", {p_id:id,p_data:dataPagamento});
  if (error) throw error;
  if (data !== true) throw new Error("Não foi possível confirmar o pagamento.");
  return true;
};
