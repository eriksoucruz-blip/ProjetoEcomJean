// Regra única de entrega utilizada na vitrine e no checkout.
export const TELEFONE_VENDEDOR = "5524999448208";

export const limparCep = (cep) => String(cep ?? "").replace(/\D/g, "");

export const normalizarLocalidade = (valor) =>
  String(valor ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ");

export const classificarFrete = (cidade, uf) => {
  const gratis = normalizarLocalidade(uf) === "RJ" &&
    ["VOLTA REDONDA", "BARRA MANSA"].includes(normalizarLocalidade(cidade));
  return {
    tipo: gratis ? "gratis" : "vendedor",
    mensagem: gratis ? "Frete grátis para sua região 🚚" : "Consulte um vendedor para verificar disponibilidade de entrega.",
    cidade, uf,
  };
};

export const consultarFretePorCep = async (cep, { signal } = {}) => {
  const cepLimpo = limparCep(cep);
  if (cepLimpo.length !== 8) return { tipo: "erro", mensagem: "CEP inválido." };

  try {
    const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`, { signal });
    if (!response.ok) throw new Error("Falha na consulta do CEP");

    const endereco = await response.json();
    if (endereco.erro === true || endereco.erro === "true" || !endereco.localidade || !endereco.uf) {
      return { tipo: "erro", mensagem: "CEP não encontrado." };
    }

    return { ...classificarFrete(endereco.localidade, endereco.uf), cep: cepLimpo };
  } catch (error) {
    if (signal?.aborted) throw error;
    console.error("Erro ao consultar CEP:", error);
    return { tipo: "erro", mensagem: "Erro ao consultar CEP. Tente novamente." };
  }
};
