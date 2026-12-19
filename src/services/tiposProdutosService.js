import { supabase } from "../lib/supabase";

// ==========================================
// LISTAR TIPOS
// ==========================================

export const listarTiposProdutos = async (categoriaId = null) => {
  let consulta = supabase
    .from("tipos_produtos")
    .select(
      `
      id,
      categoria_id,
      nome,
      slug,
      ativo,
      ordem,
      categoria:categorias_produtos (
        id,
        nome,
        ativo
      )
    `,
    )
    .order("ordem", { ascending: true })
    .order("nome", { ascending: true });

  if (categoriaId != null && categoriaId !== "") {
    consulta = consulta.eq("categoria_id", categoriaId);
  }

  const { data, error } = await consulta;

  if (error) throw error;

  return data || [];
};

// ==========================================
// SALVAR TIPO
// ==========================================

export const salvarTipoProduto = async (tipo) => {
  const nome = String(tipo.nome || "").trim();
  const slug = String(tipo.slug || "")
    .trim()
    .toLowerCase();
  const categoriaId = Number(tipo.categoria_id);
  const ordem = Number(tipo.ordem);

  if (nome.length < 2 || nome.length > 80) {
    throw new Error("O nome deve ter entre 2 e 80 caracteres.");
  }

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Identificador inválido.");
  }

  if (!Number.isSafeInteger(categoriaId) || categoriaId <= 0) {
    throw new Error("Selecione uma categoria válida.");
  }

  if (!Number.isSafeInteger(ordem) || ordem < 0) {
    throw new Error("Informe uma ordem válida.");
  }

  const dados = {
    categoria_id: categoriaId,
    nome,
    slug,
    ativo: Boolean(tipo.ativo),
    ordem,
  };

  if (tipo.id) {
    const { data, error } = await supabase
      .from("tipos_produtos")
      .update(dados)
      .eq("id", tipo.id)
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  const { data, error } = await supabase
    .from("tipos_produtos")
    .insert(dados)
    .select()
    .single();

  if (error) throw error;

  return data;
};
