import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const responder = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
const normalizar = (v: unknown) =>
  String(v ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/\s+/g, " ");
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return responder({ erro: "Método inválido" }, 405);
  try {
    const token = req.headers
      .get("Authorization")
      ?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return responder({ erro: "Sessão inválida" }, 401);
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const {
      data: { user },
      error: authError,
    } = await db.auth.getUser(token);
    if (authError || !user) return responder({ erro: "Sessão inválida" }, 401);
    const { requisicaoId, endereco, pagamento, carrinho, subtotal, tipoFrete } =
      await req.json();
    if (
      typeof requisicaoId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        requisicaoId,
      )
    )
      return responder({ erro: "Identificador inválido" }, 400);
    const { data: existente, error: erroBusca } = await db
      .from("pedidos")
      .select("*")
      .eq("usuario_id", user.id)
      .eq("requisicao_id", requisicaoId)
      .maybeSingle();
    if (erroBusca) throw erroBusca;
    if (existente) return responder({ pedido: existente });
    if (
      !endereco ||
      typeof endereco !== "object" ||
      !["cep", "rua", "numero", "bairro", "cidade", "estado"].every(
        (c) =>
          typeof endereco[c] === "string" &&
          endereco[c].trim().length > 0 &&
          endereco[c].length <= 250,
      )
    )
      return responder({ erro: "Endereço incompleto" }, 400);
    const cep = String(endereco.cep).replace(/\D/g, "");
    if (
      !/^\d{8}$/.test(cep) ||
      !["pix", "cartao"].includes(pagamento) ||
      !["gratis", "cotacao"].includes(tipoFrete) ||
      typeof subtotal !== "number" ||
      !Number.isFinite(subtotal) ||
      subtotal < 0 ||
      !carrinho ||
      Array.isArray(carrinho) ||
      typeof carrinho !== "object" ||
      !Object.keys(carrinho).length ||
      !Object.entries(carrinho).every(
        ([id, q]) =>
          /^[1-9]\d*$/.test(id) &&
          typeof q === "number" &&
          Number.isSafeInteger(q) &&
          q > 0 &&
          q <= 2147483647,
      )
    )
      return responder({ erro: "Dados do pedido inválidos" }, 400);
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok)
      return responder({ erro: "Não foi possível validar o CEP" }, 503);
    const local = await r.json();
    if (
      local.erro ||
      !local.localidade ||
      !local.uf ||
      !/^\d{7}$/.test(String(local.ibge ?? "")) ||
      normalizar(local.localidade) !== normalizar(endereco.cidade) ||
      normalizar(local.uf) !== normalizar(endereco.estado)
    )
      return responder({ erro: "CEP incompatível com o endereço" }, 400);
    const { data: cidade, error: erroCidade } = await db
      .from("cidades_entrega")
      .select("ativo, frete_gratis")
      .eq("codigo_ibge", String(local.ibge))
      .maybeSingle();

    if (erroCidade) {
      console.error("Erro ao consultar cidade:", erroCidade);
      return responder(
        { erro: "Não foi possível validar as condições de entrega." },
        503,
      );
    }

    const tipo =
      cidade?.ativo === true && cidade?.frete_gratis === true
        ? "gratis"
        : "cotacao";
    if (tipo !== tipoFrete)
      return responder(
        { erro: "A condição de frete mudou. Revise o endereço." },
        409,
      );
    const enderecoValidado = {
      cep,
      rua: endereco.rua.trim(),
      numero: endereco.numero.trim(),
      bairro: endereco.bairro.trim(),
      complemento: String(endereco.complemento ?? "").slice(0, 250),
      cidade: local.localidade,
      estado: local.uf,
      codigo_ibge: String(local.ibge),
    };
    const { data, error } = await db.rpc("criar_pedido", {
      p_usuario: user.id,
      p_requisicao: requisicaoId,
      p_endereco: enderecoValidado,
      p_tipo_frete: tipo,
      p_pagamento: pagamento,
      p_carrinho: carrinho,
      p_subtotal: subtotal,
    });
    if (error) {
      console.error("criar_pedido", error.code, error.message);
      return responder(
        {
          erro:
            error.code === "P0001"
              ? error.message
              : "Não foi possível criar o pedido.",
        },
        409,
      );
    }
    return responder({ pedido: data });
  } catch (e) {
    console.error("criar-pedido", String(e));
    return responder(
      { erro: "Não foi possível concluir. Tente novamente." },
      500,
    );
  }
});
