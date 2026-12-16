import { supabase } from "../lib/supabase";

export const STATUS_PEDIDO = {
  aguardando_cotacao: "Aguardando cotação de frete",
  aguardando_pagamento: "Aguardando pagamento",
  pagamento_confirmado: "Pagamento confirmado",
  em_separacao: "Em separação",
  em_entrega: "Em entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const criarPedido = async (dados) => {
  const { data, error } = await supabase.functions.invoke("criar-pedido", {
    body: dados,
  });
  if (error) {
    let mensagem = error.message;
    try {
      if (error.context?.json)
        mensagem = (await error.context.json()).erro || mensagem;
    } catch {}
    const status = error.context?.status;
    throw new Error(
      `${mensagem || "Não foi possível criar o pedido."}${status ? ` (HTTP ${status})` : ""}`,
    );
  }
  if (!data?.pedido?.id)
    throw new Error(data?.erro || "Resposta inválida do pedido.");
  return data.pedido;
};

export const listarPedidos = async (usuarioId = null) => {
  let consulta = supabase
    .from("pedidos")
    .select("*,pedidos_itens(*)")
    .order("criado_em", { ascending: false })
    .limit(100);
  if (usuarioId) consulta = consulta.eq("usuario_id", usuarioId);
  const { data, error } = await consulta;
  if (error) throw error;
  return data || [];
};

export const cotarFretePedido = async (id, frete, previsao) => {
  const { error } = await supabase.rpc("cotar_frete_pedido", {
    p_pedido: id,
    p_frete: frete,
    p_previsao: previsao,
  });
  if (error) throw error;
};
export const confirmarSeparacaoPedido = async (id, previsao) => {
  const { error } = await supabase.rpc("confirmar_separacao_pedido", {
    p_pedido: id,
    p_previsao: previsao,
  });
  if (error) throw error;
};

// ==========================================
// CANCELAR PEDIDO DO CLIENTE
// ==========================================

export const cancelarPedidoCliente = async (pedidoId) => {
  const { data, error } = await supabase.rpc("cancelar_pedido_cliente", {
    p_pedido_id: pedidoId,
  });

  if (error) {
    console.error("Erro ao cancelar pedido:", error);
    throw error;
  }

  return data === true;
};
