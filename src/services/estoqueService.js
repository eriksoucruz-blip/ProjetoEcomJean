import { supabase } from "../lib/supabase";
import { criarRequisicaoDespesa, dataLocal } from "./financeiroService";

export { dataLocal };
export const novaRequisicaoEstoque = criarRequisicaoDespesa;
export const MOTIVOS_SAIDA = ["Extravio", "Quebra", "Garantia", "Brinde"];
export const TIPOS_ESTOQUE = {
  abertura: "Saldo de abertura",
  entrada_nf: "Entrada NF",
  saida_manual: "Saída manual",
  reserva: "Reserva de pedido",
  liberacao: "Devolução de reserva",
  venda_confirmada: "Venda confirmada",
};

export const moeda = (valor) =>
  valor == null
    ? "Sem custo"
    : Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
export const dataBR = (valor) =>
  valor ? String(valor).slice(0, 10).split("-").reverse().join("/") : "—";

export const listarPosicaoEstoque = async () => {
  const { data, error } = await supabase.rpc("listar_posicao_estoque");
  if (error) throw error;
  if (
    !Array.isArray(data?.produtos) ||
    typeof data.simulacao_habilitada !== "boolean" ||
    typeof data.real_habilitado !== "boolean"
  )
    throw new Error("Posição de estoque inválida.");
  // Complementa apenas as capas; a RPC continua sendo a fonte dos saldos e custos.
  const ids = data.produtos.map((p) => p.id).filter((id) => id != null);
  if (ids.length) {
    const { data: capas, error: erroCapas } = await supabase
      .from("produtos")
      .select(
        "id, image, familia:familias_produtos!familia_id(image, imagens_compartilhadas)",
      )
      .in("id", ids);
    if (erroCapas) {
      console.warn(
        "Não foi possível consultar as capas do estoque:",
        erroCapas.message,
      );
    } else {
      const porId = new Map(
        (capas || []).map((item) => [String(item.id), item]),
      );
      data.produtos = data.produtos.map((p) => {
        const item = porId.get(String(p.id));
        const familia = Array.isArray(item?.familia)
          ? item.familia[0]
          : item?.familia;
        const caminho = familia?.imagens_compartilhadas
          ? familia.image
          : item?.image;
        return {
          ...p,
          imagem_url: caminho
            ? supabase.storage.from("produtos").getPublicUrl(caminho).data
                .publicUrl
            : "",
        };
      });
    }
  }
  return data;
};

export const listarDocumentosEstoque = async (limite = 100) => {
  const { data, error } = await supabase.rpc("listar_documentos_estoque", {
    p_limite: limite,
  });
  if (error) throw error;
  if (!Array.isArray(data))
    throw new Error("Histórico de estoque indisponível.");
  return data;
};

export const registrarMovimentacaoEstoque = async ({
  requisicao,
  tipo,
  ambiente,
  dados,
  itens,
}) => {
  if (
    !["entrada_nf", "saida_manual"].includes(tipo) ||
    !["simulado", "real"].includes(ambiente) ||
    !requisicao ||
    !Array.isArray(itens) ||
    itens.length < 1 ||
    itens.length > 100
  ) {
    throw new Error("Documento inválido.");
  }
  if (tipo === "saida_manual" && !MOTIVOS_SAIDA.includes(dados.motivo))
    throw new Error("Selecione um motivo válido.");
  const ids = new Set();
  const linhas = itens.map((item) => {
    const id = String(item.produto_id || "");
    const qtd = Number(item.quantidade);
    if (
      !/^\d+$/.test(id) ||
      BigInt(id) <= 0n ||
      ids.has(id) ||
      !Number.isInteger(qtd) ||
      qtd < 1 ||
      qtd > 1000000
    ) {
      throw new Error(
        "Selecione materiais distintos e quantidades inteiras positivas.",
      );
    }
    ids.add(id);
    const linha = { produto_id: id, quantidade: qtd };
    if (tipo === "entrada_nf") {
      const custo = String(item.custo_unitario ?? "").replace(",", ".");
      if (!/^\d+(\.\d{1,4})?$/.test(custo) || Number(custo) > 99999999.9999) {
        throw new Error(
          "Informe custos unitários válidos, com até quatro casas decimais.",
        );
      }
      linha.custo_unitario = custo;
    }
    return linha;
  });
  const { data, error } = await supabase.rpc("registrar_movimentacao_estoque", {
    p_requisicao: requisicao,
    p_tipo: tipo,
    p_ambiente: ambiente,
    p_dados: dados,
    p_itens: linhas,
  });
  if (error) throw error;
  if (data == null) throw new Error("O documento não foi registrado.");
  return data;
};

export const listarCustosEstoqueFinanceiro = async (ano, mes, ambiente) => {
  const { data, error } = await supabase.rpc(
    "listar_custos_estoque_financeiro",
    {
      p_ano: Number(ano),
      p_mes: Number(mes),
      p_ambiente: ambiente,
    },
  );
  if (error) throw error;
  if (!data || data.baixas_valor == null || data.cmv_conhecido == null)
    throw new Error("Indicadores de custo indisponíveis.");
  return data;
};
