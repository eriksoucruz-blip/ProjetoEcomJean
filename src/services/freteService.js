import { consultarPrevisaoEntrega } from "./previsaoEntregaService";

export const TELEFONE_VENDEDOR = "5524999448208";

export const limparCep = (cep) => String(cep ?? "").replace(/\D/g, "");

export const normalizarLocalidade = (valor) =>
  String(valor ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/\s+/g, " ");

// ==========================================
// CONSULTAR FRETE DINÂMICO
// ==========================================

export const consultarFretePorCep = async (cep, { signal } = {}) => {
  const cepLimpo = limparCep(cep);

  if (cepLimpo.length !== 8) {
    return {
      tipo: "erro",
      mensagem: "Informe um CEP válido.",
    };
  }

  try {
    // CONSULTAR MUNICÍPIO
    const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`, {
      signal,
    });

    if (!response.ok) {
      throw new Error("Falha ao consultar o CEP.");
    }

    const endereco = await response.json();

    if (
      endereco.erro === true ||
      endereco.erro === "true" ||
      !endereco.ibge ||
      !endereco.localidade ||
      !endereco.uf
    ) {
      return {
        tipo: "erro",
        mensagem: "CEP não encontrado ou município não identificado.",
      };
    }

    // CONSULTAR CONFIGURAÇÕES DO SUPABASE
    const previsao = await consultarPrevisaoEntrega(endereco.ibge);

    // FRETE GRÁTIS COM PREVISÃO
    if (previsao.tipo === "automatico") {
      return {
        tipo: "gratis",
        mensagem: "Frete grátis disponível para sua região.",
        cidade: endereco.localidade,
        uf: endereco.uf,
        cep: cepLimpo,
        codigoIbge: endereco.ibge,
        freteGratis: true,
        valorFrete: 0,
        dataEntrega: previsao.dataEntrega,
        necessitaDefinicaoManual: false,
      };
    }

    // FRETE GRÁTIS SEM DATA DISPONÍVEL
    if (previsao.tipo === "manual") {
      return {
        tipo: "manual",
        mensagem:
          "Frete grátis disponível. A previsão será definida pela administração.",
        cidade: endereco.localidade,
        uf: endereco.uf,
        cep: cepLimpo,
        codigoIbge: endereco.ibge,
        freteGratis: true,
        valorFrete: 0,
        dataEntrega: null,
        necessitaDefinicaoManual: true,
      };
    }

    // CIDADE COM COTAÇÃO
    return {
      tipo: "vendedor",
      mensagem: "Entrega mediante cotação de frete.",
      cidade: endereco.localidade,
      uf: endereco.uf,
      cep: cepLimpo,
      codigoIbge: endereco.ibge,
      freteGratis: false,
      valorFrete: null,
      dataEntrega: null,
      necessitaDefinicaoManual: false,
    };
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    console.error("Erro ao consultar frete:", error);

    return {
      tipo: "erro",
      mensagem:
        "Não foi possível consultar as condições de entrega. Tente novamente.",
    };
  }
};

// ==========================================
// COMPATIBILIDADE COM O SERVIÇO NOVO
// ==========================================

export const consultarFreteDinamico = async (cep, opcoes) =>
  consultarFretePorCep(cep, opcoes);

// ==========================================
// FORMATAR PREVISÃO
// ==========================================

export const formatarPrevisaoEntrega = (dataISO) => {
  if (!dataISO) return null;

  const [ano, mes, dia] = dataISO.split("-").map(Number);

  const data = new Date(Date.UTC(ano, mes - 1, dia, 12));

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(data);
};
