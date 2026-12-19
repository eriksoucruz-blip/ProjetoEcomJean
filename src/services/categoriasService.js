import { supabase } from "../lib/supabase";

// ==========================================
// LISTAR CATEGORIAS
// ==========================================

export const listarCategorias = async () => {
  const { data, error } = await supabase
    .from("categorias_produtos")
    .select("id, nome, slug, ativo, ordem, mostrar_filtro, destacar_filtro")
    .order("ordem", { ascending: true })
    .order("nome", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ==========================================
// LISTAR ATRIBUTOS DISPONÍVEIS
// ==========================================

export const listarAtributosProdutos = async () => {
  const { data, error } = await supabase
    .from("atributos_produtos")
    .select("id, nome, slug, ativo, ordem")
    .eq("ativo", true)
    .order("ordem", { ascending: true })
    .order("nome", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ==========================================
// CONSULTAR CONFIGURAÇÃO DA CATEGORIA
// ==========================================

export const consultarConfiguracaoCategoria = async (categoriaId) => {
  if (!categoriaId) {
    return {
      tipos: [],
      configuracoes: [],
    };
  }

  const [respostaTipos, respostaAtributos] = await Promise.all([
    supabase
      .from("tipos_produtos")
      .select("id, categoria_id, nome, slug, ativo, ordem")
      .eq("categoria_id", categoriaId)
      .order("ordem", { ascending: true }),

    supabase
      .from("categoria_atributos")
      .select(
        "categoria_id, atributo_id, disponivel, gera_variacao, obrigatorio, ordem",
      )
      .eq("categoria_id", categoriaId),
  ]);

  if (respostaTipos.error) {
    throw respostaTipos.error;
  }

  if (respostaAtributos.error) {
    throw respostaAtributos.error;
  }

  return {
    tipos: respostaTipos.data || [],
    configuracoes: respostaAtributos.data || [],
  };
};

// ==========================================
// SALVAR CONFIGURAÇÃO COMPLETA
// ==========================================

export const salvarConfiguracaoCategoria = async ({
  categoria,
  tipos = [],
  atributos = [],
}) => {
  if (!categoria) {
    throw new Error("Dados da categoria não informados.");
  }

  const nome = String(categoria.nome || "").trim();
  const slug = String(categoria.slug || "").trim();

  const ordem = Number(categoria.ordem);

  if (nome.length < 2 || nome.length > 80) {
    throw new Error("O nome da categoria deve ter entre 2 e 80 caracteres.");
  }

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Identificador da categoria inválido.");
  }

  if (!Number.isSafeInteger(ordem) || ordem < 0) {
    throw new Error("Ordem de exibição inválida.");
  }

  // ========================================
  // PREPARAR CATEGORIA
  // ========================================

  const dadosCategoria = {
    id: categoria.id ?? null,
    nome,
    slug,
    ativo: categoria.ativo === true,
    ordem,
    mostrar_filtro: categoria.mostrar_filtro !== false,
    destacar_filtro:
      categoria.mostrar_filtro !== false && categoria.destacar_filtro === true,
  };

  // ========================================
  // PREPARAR TIPOS
  // ========================================

  const dadosTipos = tipos.map((tipo) => ({
    id: tipo.id ?? null,
    nome: String(tipo.nome || "").trim(),
    slug: String(tipo.slug || "").trim(),
    ativo: tipo.ativo === true,
    ordem: Number(tipo.ordem),
  }));

  // ========================================
  // PREPARAR ATRIBUTOS
  // ========================================

  const dadosAtributos = atributos.map((atributo) => {
    const disponivel = atributo.disponivel === true;

    return {
      atributo_id: Number(atributo.atributo_id),
      disponivel,
      gera_variacao: disponivel && atributo.gera_variacao === true,
      obrigatorio: disponivel && atributo.obrigatorio === true,
      ordem: Number(atributo.ordem),
    };
  });

  // ========================================
  // EXECUTAR RPC TRANSACIONAL
  // ========================================

  const { data, error } = await supabase.rpc("salvar_configuracao_categoria", {
    p_categoria: dadosCategoria,
    p_tipos: dadosTipos,
    p_atributos: dadosAtributos,
  });

  if (error) {
    console.error("Erro ao salvar configuração da categoria:", error);

    throw error;
  }

  return data;
};

// ==========================================
// COMPATIBILIDADE COM CADASTRO ANTERIOR
// ==========================================

export const salvarCategoria = async (categoria) => {
  const configuracao = await consultarConfiguracaoCategoria(categoria.id);

  const atributosDisponiveis = await listarAtributosProdutos();

  const atributos = atributosDisponiveis.map((atributo) => {
    const existente = configuracao.configuracoes.find(
      (item) => Number(item.atributo_id) === Number(atributo.id),
    );

    return {
      atributo_id: atributo.id,
      disponivel: existente?.disponivel === true,
      gera_variacao: existente?.gera_variacao === true,
      obrigatorio: existente?.obrigatorio === true,
      ordem: existente?.ordem ?? atributo.ordem,
    };
  });

  return salvarConfiguracaoCategoria({
    categoria,
    tipos: configuracao.tipos,
    atributos,
  });
};

export const listarCategoriasFiltro = async () => {
  const { data, error } = await supabase
    .from("categorias_produtos")
    .select("id, nome, slug, ordem, destacar_filtro")
    .eq("ativo", true)
    .eq("mostrar_filtro", true)
    .order("ordem", { ascending: true })
    .order("nome", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ==========================================
// LISTAR CATEGORIAS ATIVAS
// ==========================================

export const listarCategoriasAtivas = async () => {
  const { data, error } = await supabase
    .from("categorias_produtos")
    .select("id, nome, slug, ativo, ordem")
    .eq("ativo", true)
    .order("ordem", { ascending: true })
    .order("nome", { ascending: true });

  if (error) throw error;

  return data || [];
};

// ==========================================
// LISTAR TIPOS ATIVOS POR CATEGORIA
// ==========================================

export const listarTiposAtivosCategoria = async (categoriaId) => {
  if (!categoriaId) return [];

  const { data, error } = await supabase
    .from("tipos_produtos")
    .select("id, categoria_id, nome, slug, ativo, ordem")
    .eq("categoria_id", categoriaId)
    .eq("ativo", true)
    .order("ordem", { ascending: true })
    .order("nome", { ascending: true });

  if (error) throw error;

  return data || [];
};
