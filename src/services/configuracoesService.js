import { supabase } from "../lib/supabase";

// ==========================================
// CONSULTAR CIDADES
// ==========================================

export const listarCidadesEntrega = async () => {
  const { data, error } = await supabase
    .from("cidades_entrega")
    .select("*")
    .order("cidade", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ==========================================
// SALVAR CIDADE
// ==========================================

export const salvarCidadeEntrega = async (cidade) => {
  const dados = {
    codigo_ibge: String(cidade.codigo_ibge).trim(),
    cidade: cidade.cidade.trim(),
    uf: cidade.uf.trim().toUpperCase(),
    ativo: cidade.ativo,
    frete_gratis: cidade.frete_gratis,
    dia_entrega: Number(cidade.dia_entrega),
    dia_limite: Number(cidade.dia_limite),
    horario_limite: cidade.horario_limite,
    fuso_horario: cidade.fuso_horario,
  };

  // EDIÇÃO
  if (cidade.id) {
    const { data, error } = await supabase
      .from("cidades_entrega")
      .update(dados)
      .eq("id", cidade.id)
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  // NOVO CADASTRO
  const { data, error } = await supabase
    .from("cidades_entrega")
    .insert(dados)
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ==========================================
// LISTAR DATAS BLOQUEADAS
// ==========================================

export const listarDatasBloqueadas = async () => {
  const { data, error } = await supabase
    .from("datas_entrega_bloqueadas")
    .select(
      `
      id,
      cidade_id,
      data_bloqueada,
      motivo,
      cidade:cidades_entrega (
        id,
        cidade,
        uf
      )
    `,
    )
    .order("data_bloqueada", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ==========================================
// CADASTRAR DATA BLOQUEADA
// ==========================================

export const cadastrarDataBloqueada = async (dados) => {
  const registro = {
    cidade_id: dados.cidade_id ? Number(dados.cidade_id) : null,

    data_bloqueada: dados.data_bloqueada,

    motivo: dados.motivo.trim() || null,
  };

  const { data, error } = await supabase
    .from("datas_entrega_bloqueadas")
    .insert(registro)
    .select()
    .single();

  if (error) throw error;

  return data;
};

// ==========================================
// EXCLUIR DATA BLOQUEADA
// ==========================================

export const excluirDataBloqueada = async (id) => {
  const { data, error } = await supabase
    .from("datas_entrega_bloqueadas")
    .delete()
    .eq("id", id)
    .select("id")
    .single();

  if (error) throw error;

  return data;
};
