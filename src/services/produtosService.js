import { supabase } from "../lib/supabase";

const BUCKET = "produtos";

// =====================================================
// VALIDAR IMAGENS
// =====================================================

const extensaoImagem = (arquivo) => {
  const extensoes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  const extensao = extensoes[arquivo.type];

  if (!extensao) {
    throw new Error("Formato de imagem não permitido.");
  }

  if (arquivo.size > 5 * 1024 * 1024) {
    throw new Error("Cada imagem deve ter no máximo 5 MB.");
  }

  return extensao;
};

// =====================================================
// ENVIAR IMAGEM AO STORAGE
// =====================================================

const enviarImagem = async (arquivo, caminho) => {
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(caminho, arquivo, {
      contentType: arquivo.type,
      upsert: false,
    });

  if (error) throw error;

  return caminho;
};

// =====================================================
// CADASTRAR PRODUTO
// =====================================================

export const cadastrarProduto = async (dados) => {
  const { image, images = [], ...produto } = dados;

  // ---------------------------------------------------
  // 1. CONSULTAR CONFIGURAÇÕES DA FAMÍLIA
  // ---------------------------------------------------

  if (!produto.familia_id) {
    throw new Error("Selecione uma família para o produto.");
  }

  const { data: familia, error: erroFamilia } = await supabase
    .from("familias_produtos")
    .select(
      `
        id,
        nome,
        brand,
        category,
        tipo,
        ativo,
        imagens_compartilhadas,
        image,
        atributos_configurados,
        categoria_id
      `,
    )
    .eq("id", produto.familia_id)
    .single();

  if (erroFamilia) throw erroFamilia;

  if (!familia.ativo) {
    throw new Error("A família selecionada está inativa.");
  }

  const slugs = Object.entries(familia.atributos_configurados || {})
    .filter(([, ativo]) => ativo === true)
    .map(([slug]) => slug);
  const valores = produto.atributos_valores || {};
  if (!valores || typeof valores !== "object" || Array.isArray(valores))
    throw new Error("Características inválidas.");
  const { data: atributosCatalogo, error: erroAtributos } = slugs.length
    ? await supabase
        .from("atributos_produtos")
        .select("id,slug")
        .in("slug", slugs)
    : { data: [], error: null };
  if (erroAtributos) throw erroAtributos;
  const validos = new Set((atributosCatalogo || []).map((a) => a.slug));
  if (validos.size !== slugs.length)
    throw new Error("Configuração da família incompleta.");
  let obrigatorios = new Set();
  if (familia.categoria_id) {
    const { data: regras, error: erroRegras } = await supabase
      .from("categoria_atributos")
      .select("atributo_id,obrigatorio")
      .eq("categoria_id", familia.categoria_id)
      .eq("disponivel", true);
    if (erroRegras) throw erroRegras;
    obrigatorios = new Set(
      (regras || [])
        .filter((r) => r.obrigatorio)
        .map((r) => Number(r.atributo_id)),
    );
  }
  for (const atributo of atributosCatalogo || []) {
    if (
      obrigatorios.has(Number(atributo.id)) &&
      !String(valores[atributo.slug] || "").trim()
    )
      throw new Error(
        `Preencha a característica obrigatória: ${atributo.slug}.`,
      );
  }
  const atributosValidados = Object.fromEntries(
    Object.entries(valores)
      .filter(
        ([slug, valor]) =>
          validos.has(slug) && typeof valor === "string" && valor.trim(),
      )
      .map(([slug, valor]) => [slug, valor.trim()]),
  );

  // ---------------------------------------------------
  // 2. DEFINIR O MODO DE IMAGENS
  // ---------------------------------------------------

  const imagensCompartilhadas =
    familia.tipo_agrupamento !== "generica" &&
    familia.imagens_compartilhadas === true;

  // Valida a capa compartilhada
  if (imagensCompartilhadas && !familia.image) {
    throw new Error("A família selecionada não possui imagem de capa.");
  }

  // Valida os arquivos individuais
  if (!imagensCompartilhadas) {
    if (!image) {
      throw new Error("Selecione uma imagem de capa.");
    }

    extensaoImagem(image);

    images.forEach(extensaoImagem);
  }

  // ---------------------------------------------------
  // 3. PREPARAR DADOS DO PRODUTO
  // ---------------------------------------------------

  const dadosProduto = {
    ...produto,
    stock: 0,
    destaque: produto.destaque === true,
    preco_pix:
      produto.preco_pix == null || produto.preco_pix === ""
        ? null
        : Number(produto.preco_pix),
    atributos_valores: atributosValidados,
    categoria_id: familia.categoria_id,

    // Informações definidas pela família
    brand: familia.brand,
    category: familia.category,
    type: familia.tipo,

    // Os caminhos das imagens serão definidos depois
    image: null,
    images: [],
  };

  // ---------------------------------------------------
  // 4. CADASTRO COM IMAGENS COMPARTILHADAS
  // ---------------------------------------------------

  if (imagensCompartilhadas) {
    const { data: produtoCadastrado, error } = await supabase
      .from("produtos")
      .insert(dadosProduto)
      .select()
      .single();

    if (error) throw error;

    return produtoCadastrado;
  }

  // ---------------------------------------------------
  // 5. CADASTRO COM IMAGENS INDIVIDUAIS
  // ---------------------------------------------------

  const { data: novoProduto, error: erroCadastro } = await supabase
    .from("produtos")
    .insert(dadosProduto)
    .select("id, sku")
    .single();

  if (erroCadastro) throw erroCadastro;

  const { id, sku } = novoProduto;

  const caminhosEnviados = [];

  try {
    // -------------------------------------------------
    // 6. ENVIAR IMAGEM DE CAPA
    // -------------------------------------------------

    const extensaoCapa = extensaoImagem(image);

    const caminhoCapa = `${sku}/capa/${sku}-01.${extensaoCapa}`;

    await enviarImagem(image, caminhoCapa);

    caminhosEnviados.push(caminhoCapa);

    // -------------------------------------------------
    // 7. ENVIAR IMAGENS ADICIONAIS
    // -------------------------------------------------

    const caminhosExtras = [];

    for (let index = 0; index < images.length; index++) {
      const arquivo = images[index];

      const numero = String(index + 2).padStart(2, "0");

      const extensao = extensaoImagem(arquivo);

      const caminho = `${sku}/galeria/${sku}-${numero}.${extensao}`;

      await enviarImagem(arquivo, caminho);

      caminhosEnviados.push(caminho);

      caminhosExtras.push(caminho);
    }

    // -------------------------------------------------
    // 8. ATUALIZAR CAMINHOS DAS IMAGENS
    // -------------------------------------------------

    const { data: produtoCompleto, error: erroAtualizacao } = await supabase
      .from("produtos")
      .update({
        image: caminhoCapa,
        images: caminhosExtras,
      })
      .eq("id", id)
      .select()
      .single();

    if (erroAtualizacao) {
      throw erroAtualizacao;
    }

    return produtoCompleto;
  } catch (error) {
    console.error("Erro ao enviar imagens do produto:", error);

    // -------------------------------------------------
    // 9. LIMPAR IMAGENS ENVIADAS PARCIALMENTE
    // -------------------------------------------------

    if (caminhosEnviados.length > 0) {
      const { error: erroRemocao } = await supabase.storage
        .from(BUCKET)
        .remove(caminhosEnviados);

      if (erroRemocao) {
        console.error("Erro ao remover imagens:", erroRemocao);
      }
    }

    // -------------------------------------------------
    // 10. REMOVER CADASTRO INCOMPLETO
    // -------------------------------------------------

    const { error: erroExclusao } = await supabase
      .from("produtos")
      .delete()
      .eq("id", id);

    if (erroExclusao) {
      console.error("Erro ao remover produto incompleto:", erroExclusao);
    }

    throw new Error("Não foi possível concluir o cadastro do produto.");
  }
};

// =====================================================
// LISTAR PRODUTOS DA VITRINE
// =====================================================
export const listarProdutos = async (
  inicio = 0,
  quantidade = 15,
  filtros = {},
) => {
  const {
    genero = null,
    categoria = null,
    pesquisa = "",
    ordenacao = "recentes",
  } = filtros;

  const { data, error } = await supabase.rpc("listar_vitrine", {
    p_inicio: inicio,
    p_quantidade: quantidade,
    p_filtro: genero,
    p_categoria: categoria,
    p_pesquisa: pesquisa.trim(),
    p_ordenacao: ordenacao,
  });

  if (error) {
    console.error("Erro ao carregar produtos:", error);
    throw error;
  }

  const obterUrl = (caminho) => {
    if (!caminho) return null;

    const { data } = supabase.storage.from("produtos").getPublicUrl(caminho);

    return data.publicUrl;
  };

  return (data || []).map((item) => {
    const produto = item.produto;
    const familia = item.familia;

    const imagensCompartilhadas =
      familia?.tipo_agrupamento !== "generica" &&
      familia?.imagens_compartilhadas === true;

    const caminhoCapa = imagensCompartilhadas ? familia.image : produto.image;

    const caminhosGaleria = imagensCompartilhadas
      ? familia.images || []
      : produto.images || [];

    const exibicaoVitrine =
      familia?.tipo_agrupamento === "generica"
        ? "individual"
        : familia?.exibicao_vitrine || "individual";

    return {
      ...produto,
      familia,

      image: obterUrl(caminhoCapa),

      images: caminhosGaleria.map(obterUrl).filter(Boolean),

      imagens_compartilhadas: imagensCompartilhadas,

      exibicao_vitrine: exibicaoVitrine,

      produtoAgrupado: exibicaoVitrine === "agrupado",
    };
  });
};

export const buscarProdutoPorId = async (id) => {
  const { data: produto, error } = await supabase
    .from("produtos")
    .select(
      `
      *,
      familia:familias_produtos!familia_id (
          id,
          nome,
          tipo_agrupamento,
          tipo_agrupamento,
          brand,
          category,
          tipo,
          ativo,
          categoria_id,
          atributos_configurados,
          varia_tamanho,
          varia_cor,
          varia_material_caixa,
          varia_material_pulseira,
          imagens_compartilhadas,
          image,
          images
        )
    `,
    )
    .eq("id", id)
    .eq("active", true)
    .maybeSingle();

  if (error) throw error;

  if (!produto || !produto.familia?.ativo) return null;

  const familia = produto.familia;

  const imagensCompartilhadas =
    familia?.tipo_agrupamento !== "generica" &&
    familia?.imagens_compartilhadas === true;

  const obterUrl = (caminho) => {
    if (!caminho) return null;

    const { data } = supabase.storage.from("produtos").getPublicUrl(caminho);

    return data.publicUrl;
  };

  const caminhoCapa = imagensCompartilhadas ? familia.image : produto.image;

  const caminhosGaleria = imagensCompartilhadas
    ? familia.images || []
    : produto.images || [];

  return {
    ...produto,

    image: obterUrl(caminhoCapa),

    images: caminhosGaleria.map(obterUrl).filter(Boolean),

    imagens_compartilhadas: imagensCompartilhadas,
  };
};

// CONSULTAR VARIAÇÕES DE UMA FAMÍLIA
export const buscarVariacoesFamilia = async (familiaId) => {
  if (!familiaId) return [];
  const { data: familia, error: erroFamilia } = await supabase
    .from("familias_produtos")
    .select("tipo_agrupamento,ativo")
    .eq("id", familiaId)
    .maybeSingle();
  if (erroFamilia) throw erroFamilia;
  if (!familia?.ativo || familia.tipo_agrupamento === "generica") return [];
  const { data, error } = await supabase
    .from("produtos")
    .select("id, sku, name, atributos_valores, price, stock, active")
    .eq("familia_id", familiaId)
    .eq("active", true)
    .order("id");
  if (error) throw error;
  return data || [];
};

// CONSULTAR PRODUTOS DO CARRINHO
export const buscarProdutosCarrinho = async (ids) => {
  if (!ids.length) return [];

  const { data, error } = await supabase
    .from("produtos")
    .select(
      `
      id,
      sku,
      name,
      brand,
      price,
      preco_pix,
      stock,
      active,
      image,
      familia_id,
      familia:familias_produtos!familia_id (
        imagens_compartilhadas,
        image
      )
    `,
    )
    .in("id", ids);

  if (error) throw error;

  const obterUrl = (caminho) => {
    if (!caminho) return null;

    const { data } = supabase.storage.from("produtos").getPublicUrl(caminho);

    return data.publicUrl;
  };

  return (data || []).map((produto) => {
    const imagemCompartilhada =
      produto.familia?.imagens_compartilhadas === true;

    const caminhoCapa = imagemCompartilhada
      ? produto.familia.image
      : produto.image;

    return {
      ...produto,
      image: obterUrl(caminhoCapa),
    };
  });
};

// =====================================================
// LOCALIZAR PRODUTO DUPLICADO
// =====================================================
export const buscarProdutoDuplicado = async (dadosProduto) => {
  const { data, error } = await supabase.rpc("buscar_produto_duplicado", {
    p_brand: dadosProduto.brand ?? null,
    p_name: dadosProduto.name ?? null,
    p_gender: dadosProduto.gender ?? null,
    p_category: dadosProduto.category ?? null,
    p_familia_id: dadosProduto.familia_id ?? null,
    p_categoria_id: dadosProduto.categoria_id ?? null,
    p_atributos_valores: dadosProduto.atributos_valores ?? {},
  });

  if (error) throw error;

  return data?.[0] ?? null;
};
