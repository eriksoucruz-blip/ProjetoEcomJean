import { supabase } from "../lib/supabase";

const BUCKET = "produtos";

const extensaoImagem = (arquivo) => {
  const tipos = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  const extensao = tipos[arquivo.type];

  if (!extensao) {
    throw new Error("Formato de imagem não permitido.");
  }

  if (arquivo.size > 5 * 1024 * 1024) {
    throw new Error("Cada imagem deve ter no máximo 5 MB.");
  }

  return extensao;
};

export const cadastrarFamilia = async (
  dadosFamilia,
  imagemCapa,
  imagensExtras = [],
) => {
  const tipoAgrupamento = dadosFamilia.tipo_agrupamento ?? "variacoes";
  if (!["variacoes", "generica"].includes(tipoAgrupamento)) {
    throw new Error("Finalidade da família inválida.");
  }
  const generica = tipoAgrupamento === "generica";
  const compartilhar =
    !generica && dadosFamilia.imagens_compartilhadas === true;

  if (compartilhar && !imagemCapa) {
    throw new Error("Selecione uma imagem de capa para a família.");
  }

  if (compartilhar) {
    extensaoImagem(imagemCapa);
    imagensExtras.forEach(extensaoImagem);
  }

  // Enviar somente campos existentes na tabela e manter os legados sincronizados.
  const atributos = dadosFamilia.atributos_configurados || {};
  const dados = {
    ...dadosFamilia,
    atributos_configurados: Object.fromEntries(
      Object.entries(atributos).filter(
        ([, selecionado]) => selecionado === true,
      ),
    ),
    varia_cor: atributos.cor === true,
    varia_tamanho: atributos.tamanho === true,
    varia_material_caixa: atributos["material-caixa"] === true,
    varia_material_pulseira: atributos["material-pulseira"] === true,
  };
  // 1. Cadastrar família
  const { data: familia, error: erroCadastro } = await supabase
    .from("familias_produtos")
    .insert(dados)
    .select()
    .single();

  if (erroCadastro) throw erroCadastro;

  if (!compartilhar) {
    return familia;
  }

  const caminhosEnviados = [];

  try {
    // 2. Enviar capa
    const extensaoCapa = extensaoImagem(imagemCapa);

    const caminhoCapa = `familias/${familia.id}/capa/capa-${crypto.randomUUID()}.${extensaoCapa}`;

    const { error: erroCapa } = await supabase.storage
      .from(BUCKET)
      .upload(caminhoCapa, imagemCapa, {
        contentType: imagemCapa.type,
        upsert: false,
      });

    if (erroCapa) throw erroCapa;

    caminhosEnviados.push(caminhoCapa);

    // 3. Enviar imagens adicionais
    const caminhosExtras = [];

    for (const arquivo of imagensExtras) {
      const extensao = extensaoImagem(arquivo);

      const caminho = `familias/${familia.id}/galeria/${crypto.randomUUID()}.${extensao}`;

      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(caminho, arquivo, {
          contentType: arquivo.type,
          upsert: false,
        });

      if (error) throw error;

      caminhosEnviados.push(caminho);
      caminhosExtras.push(caminho);
    }

    // 4. Atualizar família
    const { data: familiaAtualizada, error: erroAtualizacao } = await supabase
      .from("familias_produtos")
      .update({
        image: caminhoCapa,
        images: caminhosExtras,
      })
      .eq("id", familia.id)
      .select()
      .single();

    if (erroAtualizacao) throw erroAtualizacao;

    return familiaAtualizada;
  } catch (error) {
    // Limpeza dos arquivos enviados
    if (caminhosEnviados.length > 0) {
      const { error: erroLimpeza } = await supabase.storage
        .from(BUCKET)
        .remove(caminhosEnviados);

      if (erroLimpeza) {
        console.error("Erro ao limpar imagens:", erroLimpeza);
      }
    }

    console.error("Erro ao cadastrar imagens da família:", error);

    throw error;
  }
};
