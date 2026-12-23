import { supabase } from "../lib/supabase";

export const STATUS_PEDIDO = {
  aguardando_cotacao: "Aguardando cotação de frete",
  aguardando_pagamento: "Aguardando pagamento",
  pagamento_confirmado: "Pagamento confirmado",
  em_separacao: "Em separação",
  em_entrega: "Em entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
  recusado: "Recusado",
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
  const pedidos = data || [];
  // Somente na listagem administrativa: complementa com telefones dos perfis
  // que a política RLS autorizar o usuário atual a consultar.
  if (usuarioId || pedidos.length === 0) return pedidos;
  const ids = pedidos.map((p) => p.id).filter((id) => id != null);
  if (!ids.length) return pedidos;
  const { data: contatos, error: erroContatos } = await supabase.rpc(
    "listar_telefones_pedidos_vendas",
    { p_pedidos: ids },
  );
  if (erroContatos) {
    console.warn("Contatos de pedidos indisponíveis:", erroContatos.message);
    return pedidos;
  }
  const telefones = new Map(
    (contatos || []).map((item) => [String(item.pedido_id), item.telefone]),
  );
  return pedidos.map((pedido) => ({
    ...pedido,
    telefone_cliente: telefones.get(String(pedido.id)) || null,
  }));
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

export const cancelarPedidoCliente = async (
  pedidoId,
  motivo,
  observacao = "",
) => {
  if (!motivo || !motivo.trim() || motivo.length > 150) {
    throw new Error("Selecione um motivo válido para cancelar.");
  }
  if (observacao.trim().length > 300) {
    throw new Error("A observação deve ter até 300 caracteres.");
  }
  const { data, error } = await supabase.rpc("cancelar_pedido_cliente", {
    p_pedido_id: pedidoId,
    p_motivo: motivo.trim(),
    p_observacao: observacao.trim() || null,
  });

  if (error) {
    console.error("Erro ao cancelar pedido:", error);
    throw error;
  }

  return data === true;
};

// RECUSA ADMINISTRATIVA
export const recusarPedidoVendedor = async (
  pedidoId,
  motivo,
  observacao = "",
) => {
  if (
    typeof motivo !== "string" ||
    !motivo.trim() ||
    motivo.trim().length > 150
  ) {
    throw new Error("Selecione um motivo válido para recusa.");
  }
  if (typeof observacao !== "string" || observacao.trim().length > 300) {
    throw new Error("A observação deve ter até 300 caracteres.");
  }
  const { data, error } = await supabase.rpc("recusar_pedido_vendedor", {
    p_pedido_id: pedidoId,
    p_motivo: motivo.trim(),
    p_observacao: observacao.trim() || null,
  });
  if (error) throw error;
  return data === true;
};

// ALTERAR PREVISAO DE ENTREGA (ADMINISTRACAO)
export const atualizarEntregaPedido = async (pedidoId, previsao, motivo) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(previsao || "")) {
    throw new Error("Informe uma data de entrega válida.");
  }
  if (
    typeof motivo !== "string" ||
    motivo.trim().length < 5 ||
    motivo.trim().length > 500
  ) {
    throw new Error("Informe um motivo entre 5 e 500 caracteres.");
  }
  const { data, error } = await supabase.rpc("atualizar_entrega_pedido", {
    p_pedido_id: pedidoId,
    p_previsao: previsao,
    p_motivo: motivo.trim(),
  });
  if (error) throw error;
  if (data !== true) throw new Error("A previsão não foi atualizada.");
  return true;
};

// FINALIZAR SEPARAÇÃO E INICIAR ENTREGA (ADMIN/VENDAS)
export const finalizarSeparacaoPedido = async (pedidoId, observacao = "") => {
  const nota = (observacao ?? "").trim();
  if (nota.length > 500) {
    throw new Error("A observação deve ter até 500 caracteres.");
  }
  const { data, error } = await supabase.rpc("finalizar_separacao_pedido", {
    p_pedido: pedidoId,
    p_observacao: nota || null,
  });
  if (error) throw error;
  if (data !== true) throw new Error("Não foi possível confirmar o envio.");
  return true;
};

// CONFIRMAR ENTREGA (ADMIN/VENDAS)
export const confirmarEntregaPedido = async (
  pedidoId,
  dataEntrega,
  recebidoPor = "",
  observacao = "",
) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataEntrega || "")) {
    throw new Error("Informe uma data válida de entrega.");
  }
  const recebedor = (recebidoPor ?? "").trim();
  const nota = (observacao ?? "").trim();
  if (recebedor.length > 150 || nota.length > 500) {
    throw new Error("Nome ou observação excedem o limite permitido.");
  }
  const { data, error } = await supabase.rpc("confirmar_entrega_pedido", {
    p_pedido: pedidoId,
    p_data_entrega: dataEntrega,
    p_recebido_por: recebedor || null,
    p_observacao: nota || null,
  });
  if (error) throw error;
  if (data !== true) throw new Error("Não foi possível confirmar a entrega.");
  return true;
};

// CONFIRMAR PAGAMENTO ADMINISTRATIVO (somente ADMIN no servidor)
export const confirmarPagamentoManual = async (
  pedidoId,
  {
    origem,
    formaPagamento,
    observacao = "",
    referencia = "",
    verificado = false,
  },
) => {
  if (!["simulado", "manual"].includes(origem)) {
    throw new Error("Origem de pagamento inválida.");
  }
  if (
    !["pix", "cartao", "dinheiro", "transferencia", "boleto"].includes(
      formaPagamento,
    )
  ) {
    throw new Error("Forma de pagamento inválida.");
  }
  if (observacao.trim().length > 500 || referencia.trim().length > 150) {
    throw new Error("Observação ou referência excede o limite.");
  }
  if (origem === "manual" && (!verificado || !referencia.trim())) {
    throw new Error(
      "Confirme a conferência do recebimento real e informe a referência.",
    );
  }

  const { data, error } = await supabase.rpc("confirmar_pagamento_manual", {
    p_pedido: pedidoId,
    p_origem: origem,
    p_forma_pagamento: formaPagamento,
    p_observacao: observacao.trim() || null,
    p_referencia: origem === "manual" ? referencia.trim() : null,
    p_recebimento_verificado: origem === "manual" && verificado === true,
  });
  if (error) throw error;
  if (data !== true) throw new Error("Não foi possível confirmar o pagamento.");
  return true;
};
