import { supabase } from "../lib/supabase";
import { criarRequisicaoDespesa } from "./financeiroService";
import { limparCacheProdutos } from "./cacheService";

const rpc = async (nome, params) => {
  const { data, error } = await supabase.rpc(nome, params);
  if (error) throw error;
  return data;
};
export const buscarClientesBalcao = async (termo) =>
  termo.trim().length < 2
    ? []
    : (await rpc("pesquisar_clientes_balcao", { p_termo: termo.trim() })) || [];
export const buscarEnderecoClienteBalcao = async (id) =>
  rpc("obter_endereco_cliente_balcao", { p_cliente_id: id });
export const confirmarRetiradaBalcao = async (id) =>
  rpc("confirmar_retirada_balcao", { p_pedido: id });
export const buscarProdutoAdmin = async (id) =>
  rpc("obter_produto_admin", { p_id: id });
export const registrarVendaBalcao = async ({
  requisicao,
  produto,
  quantidade,
  clienteId,
  nome,
  forma,
  preco,
  referencia,
  verificado,
  retirada,
  endereco,
  tipoFrete,
}) => {
  const id = await rpc("registrar_venda_balcao", {
    p_requisicao: requisicao,
    p_produto: produto,
    p_quantidade: Number(quantidade),
    p_cliente_id: clienteId || null,
    p_cliente_nome: nome.trim(),
    p_forma: forma,
    p_preco_esperado: preco,
    p_referencia: verificado ? referencia.trim() : "",
    p_verificado: verificado === true,
    p_retirada: retirada === true,
    p_endereco: retirada ? null : endereco,
    p_tipo_frete: tipoFrete,
  });
  if (!id)
    throw new Error(
      "Venda não confirmada. Confira Gestão de vendas antes de repetir.",
    );
  limparCacheProdutos();
  return id;
};

export const urlImagemProduto = (caminho) =>
  caminho
    ? supabase.storage.from("produtos").getPublicUrl(caminho).data.publicUrl
    : "";
export const validarImagemProduto = (arquivo) => {
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[
    arquivo.type
  ];
  if (!ext || arquivo.size > 5 * 1024 * 1024)
    throw new Error("Use imagens JPEG, PNG ou WebP de até 5 MB.");
  return ext;
};
const uploadImagem = async (sku, arquivo) => {
  const ext = validarImagemProduto(arquivo);
  const caminho = `${sku}/edicao/${criarRequisicaoDespesa()}.${ext}`;
  const { error } = await supabase.storage
    .from("produtos")
    .upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });
  if (error) throw error;
  return caminho;
};
export const editarProdutoAdmin = async ({
  produto,
  familia,
  dados,
  capaNova,
  galeria,
  extras,
}) => {
  const payload = { ...dados, destaque: dados.destaque === true };
  // Não removemos objetos anteriores do Storage: eles podem ter sido referenciados e a rede pode falhar após o commit.
  if (!familia.imagens_compartilhadas) {
    const paths = [...galeria];
    if (paths.length + extras.length > 50)
      throw new Error("O limite é de 50 imagens adicionais.");
    payload.image = capaNova
      ? await uploadImagem(produto.sku, capaNova)
      : produto.image;
    for (const arquivo of extras)
      paths.push(await uploadImagem(produto.sku, arquivo));
    payload.images = paths;
  }
  const id = await rpc("editar_produto_admin", {
    p_id: produto.id,
    p_original: produto,
    p_dados: payload,
  });
  if (!id) throw new Error("Não foi possível confirmar a alteração.");
  limparCacheProdutos();
  return id;
};
