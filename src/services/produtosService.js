import { supabase } from "../lib/supabase";

const BUCKET = "produtos";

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

export const cadastrarProduto = async (dados) => {
  const { image, images = [], ...produto } = dados;

  if (!image) {
    throw new Error("Selecione uma imagem de capa.");
  }

  // Valida os arquivos antes de criar o produto.
  extensaoImagem(image);
  images.forEach(extensaoImagem);

  // 1. Cadastrar produto para gerar ID e SKU.
  const { data: novoProduto, error: erroCadastro } = await supabase
    .from("produtos")
    .insert(produto)
    .select("id, sku")
    .single();

  if (erroCadastro) throw erroCadastro;

  const { id, sku } = novoProduto;
  const caminhosEnviados = [];

  try {
    // 2. Enviar imagem de capa.
    const extensaoCapa = extensaoImagem(image);

    const caminhoCapa = `${sku}/capa/${sku}-01.${extensaoCapa}`;

    await enviarImagem(image, caminhoCapa);
    caminhosEnviados.push(caminhoCapa);

    // 3. Enviar imagens adicionais.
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

    // 4. Atualizar os caminhos no banco.
    const { data: produtoCompleto, error: erroAtualizacao } = await supabase
      .from("produtos")
      .update({
        image: caminhoCapa,
        images: caminhosExtras,
      })
      .eq("id", id)
      .select()
      .single();

    if (erroAtualizacao) throw erroAtualizacao;

    return produtoCompleto;
  } catch (error) {
    console.error("Erro ao enviar imagens:", error);

    // Remove os arquivos enviados parcialmente.
    if (caminhosEnviados.length > 0) {
      const { error: erroRemocao } = await supabase.storage
        .from(BUCKET)
        .remove(caminhosEnviados);

      if (erroRemocao) {
        console.error("Erro ao limpar imagens:", erroRemocao);
      }
    }

    // Remove o cadastro incompleto, caso a política permita.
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

// CONSULTA PAGINADA DE PRODUTOS

export const listarProdutos = async (
  inicio = 0,
  quantidade = 15,
  filtro = null,
) => {
  const fim = inicio + quantidade - 1;

  let consulta = supabase.from("produtos").select("*").eq("active", true);

  // Filtros aplicados diretamente no banco
  if (filtro === "Masc") {
    consulta = consulta.in("gender", ["Masculino", "Unissex"]);
  }

  if (filtro === "Fem") {
    consulta = consulta.in("gender", ["Feminino", "Unissex"]);
  }

  const { data, error } = await consulta
    .order("id", { ascending: true })
    .range(inicio, fim);

  if (error) throw error;

  const obterUrl = (caminho) => {
    if (!caminho) return null;

    const { data } = supabase.storage.from("produtos").getPublicUrl(caminho);

    return data.publicUrl;
  };

  return (data || []).map((produto) => ({
    ...produto,
    image: obterUrl(produto.image),
    images: (produto.images || []).map(obterUrl),
  }));
};
