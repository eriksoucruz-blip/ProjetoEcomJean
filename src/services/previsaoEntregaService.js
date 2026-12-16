import { supabase } from "../lib/supabase";

export const LIMITE_BUSCA_ENTREGA_DIAS = 84;

// ==========================================
// FUNÇÕES AUXILIARES DE DATA
// ==========================================

const dataUTC = (ano, mes, dia) => new Date(Date.UTC(ano, mes - 1, dia));

const lerData = (valor) => {
  const [ano, mes, dia] = valor.split("-").map(Number);
  return dataUTC(ano, mes, dia);
};

const formatarDataISO = (data) => data.toISOString().slice(0, 10);

const adicionarDias = (data, quantidade) => {
  const nova = new Date(data);
  nova.setUTCDate(nova.getUTCDate() + quantidade);
  return nova;
};

const diferencaDias = (inicio, fim) =>
  Math.round((fim.getTime() - inicio.getTime()) / 86400000);

// ==========================================
// OBTER DATA E HORA NO FUSO DA CIDADE
// ==========================================

const obterHorarioLocal = (instante, fuso = "America/Sao_Paulo") => {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instante);

  const valores = Object.fromEntries(
    partes.map((parte) => [parte.type, parte.value]),
  );

  const data = [valores.year, valores.month, valores.day].join("-");

  return {
    data,
    minutos: Number(valores.hour) * 60 + Number(valores.minute),
  };
};

// ==========================================
// CALCULAR PREVISÃO
// ==========================================

export const calcularPrevisaoEntrega = (
  configuracao,
  datasBloqueadas = [],
  instantePedido = new Date(),
) => {
  const { dia_entrega, dia_limite, horario_limite, fuso_horario } =
    configuracao;

  const local = obterHorarioLocal(instantePedido, fuso_horario);

  const hoje = lerData(local.data);

  const [hora, minuto] = horario_limite.split(":").map(Number);

  const limiteMinutos = hora * 60 + minuto;

  const bloqueios = new Set(
    datasBloqueadas.map((item) =>
      typeof item === "string" ? item : item.data_bloqueada,
    ),
  );

  // Próximo dia de entrega, incluindo hoje
  const diasAteEntrega = (dia_entrega - hoje.getUTCDay() + 7) % 7;

  let entrega = adicionarDias(hoje, diasAteEntrega);

  // Verifica as próximas datas dentro de 84 dias
  while (diferencaDias(hoje, entrega) <= LIMITE_BUSCA_ENTREGA_DIAS) {
    // Data limite correspondente a essa entrega
    const diasEntreLimiteEEntrega = (dia_entrega - dia_limite + 7) % 7;

    const dataLimite = adicionarDias(entrega, -diasEntreLimiteEEntrega);

    const hojeISO = formatarDataISO(hoje);
    const limiteISO = formatarDataISO(dataLimite);

    const dentroDoPrazo =
      hojeISO < limiteISO ||
      (hojeISO === limiteISO && local.minutos <= limiteMinutos);

    const entregaISO = formatarDataISO(entrega);

    if (dentroDoPrazo && !bloqueios.has(entregaISO)) {
      return {
        tipo: "automatico",
        freteGratis: true,
        necessitaCotacao: false,
        necessitaDefinicaoManual: false,
        dataEntrega: entregaISO,
        mensagem: "Entrega disponível",
      };
    }

    // Procura o próximo dia semanal de entrega
    entrega = adicionarDias(entrega, 7);
  }

  return {
    tipo: "manual",
    freteGratis: true,
    necessitaCotacao: false,
    necessitaDefinicaoManual: true,
    dataEntrega: null,
    mensagem: "Nenhuma data disponível nas próximas 12 semanas.",
  };
};

// ==========================================
// CONSULTAR CONFIGURAÇÃO DA CIDADE
// ==========================================

export const consultarPrevisaoEntrega = async (
  codigoIbge,
  instantePedido = new Date(),
) => {
  if (!codigoIbge) {
    throw new Error("Informe o código IBGE da cidade.");
  }

  // 1. Consulta cidade cadastrada
  const { data: cidade, error: erroCidade } = await supabase
    .from("cidades_entrega")
    .select("*")
    .eq("codigo_ibge", String(codigoIbge))
    .maybeSingle();

  if (erroCidade) throw erroCidade;

  // 2. Cidade sem entrega automática
  if (!cidade || !cidade.ativo || !cidade.frete_gratis) {
    return {
      tipo: "cotacao",
      freteGratis: false,
      necessitaCotacao: true,
      necessitaDefinicaoManual: false,
      dataEntrega: null,
      mensagem: "Consulte a disponibilidade e o valor da entrega.",
    };
  }

  // 3. Consultar datas bloqueadas
  const { data: bloqueios, error: erroBloqueios } = await supabase
    .from("datas_entrega_bloqueadas")
    .select("data_bloqueada")
    .or(`cidade_id.is.null,cidade_id.eq.${cidade.id}`);

  if (erroBloqueios) throw erroBloqueios;

  // 4. Calcular previsão
  const resultado = calcularPrevisaoEntrega(
    cidade,
    bloqueios || [],
    instantePedido,
  );

  return {
    ...resultado,
    cidade: cidade.cidade,
    uf: cidade.uf,
  };
};
