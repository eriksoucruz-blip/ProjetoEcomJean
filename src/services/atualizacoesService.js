import { supabase } from "../lib/supabase";
import { INTERVALO_VERIFICACAO } from "./cacheService";

let ultimaVerificacao = null;
let consultaEmAndamento = null;

export const consultarVersaoCatalogo = async () => {
  // Compartilha uma única requisição entre chamadas simultâneas.
  if (consultaEmAndamento) return consultaEmAndamento;

  if (
    ultimaVerificacao &&
    Date.now() - ultimaVerificacao.verificadoEm < INTERVALO_VERIFICACAO
  ) {
    return ultimaVerificacao.versao;
  }

  consultaEmAndamento = (async () => {
    const { data, error } = await supabase
      .from("controle_atualizacoes")
      .select("versao")
      .eq("modulo", "catalogo")
      .single();

    if (error) throw error;
    if (data?.versao == null) {
      throw new Error("Versão do catálogo não encontrada.");
    }

    const versao = String(data.versao);

    ultimaVerificacao = {
      versao,
      verificadoEm: Date.now(),
    };

    return versao;
  })();

  try {
    return await consultaEmAndamento;
  } finally {
    consultaEmAndamento = null;
  }
};
