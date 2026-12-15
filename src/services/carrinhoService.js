import { supabase } from "../lib/supabase";

// O UUID serve para conferir a sessao; o banco utiliza auth.uid() como proprietario.
export const operarCarrinho = async (usuarioId, acao, produtoId = null) => {
  const { data, error } = await supabase.rpc("operar_carrinho", {
    p_usuario_id: usuarioId,
    p_acao: acao,
    p_produto_id: produtoId === null ? null : String(produtoId),
  });

  if (error) throw error;

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Resposta invalida do carrinho.");
  }

  return data;
};
