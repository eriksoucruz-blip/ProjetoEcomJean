import { supabase } from "../lib/supabase";

export const listarRepassesFretePedidos = async (ids) => {
  if (!ids.length) return [];
  const { data, error } = await supabase.rpc("listar_repasses_frete_pedidos", {
    p_pedidos: ids,
  });
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error("Controle de fretes indisponível.");
  return data;
};

export const confirmarRepasseFrete = async (pedidoId, requisicao, dados) => {
  const { data, error } = await supabase.rpc("confirmar_repasse_frete", {
    p_pedido: pedidoId,
    p_requisicao: requisicao,
    p_data: dados.data,
    p_valor: dados.valor,
    p_transportadora: dados.transportadora.trim(),
    p_forma_pagamento: dados.formaPagamento,
    p_referencia: dados.referencia.trim(),
    p_observacao: dados.observacao.trim() || null,
    p_verificado: dados.verificado === true,
  });
  if (error) throw error;
  if (data == null) throw new Error("O repasse não foi confirmado.");
  return data;
};
