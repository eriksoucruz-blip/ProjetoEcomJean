// Cálculo em centavos: o valor definitivo é conferido pelas RPCs do Supabase.
const LIMITE_CENTAVOS = 99_999_999_999_999; // numeric(14,2)

const emCentavos = (valor) => {
  if (valor == null || valor === "" || !["number", "string"].includes(typeof valor)) {
    return null;
  }
  if (typeof valor === "string" && !valor.trim()) return null;
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero < 0) return null;
  const centavos = Math.round(numero * 100);
  return Number.isSafeInteger(centavos) && centavos <= LIMITE_CENTAVOS
    ? centavos
    : null;
};

export const calcularValoresProduto = (produto, formaPagamento, quantidade) => {
  if (!Number.isSafeInteger(quantidade) || quantidade <= 0) return null;
  const original = emCentavos(produto?.price);
  if (original === null) return null;
  const pix = emCentavos(produto?.preco_pix);
  const efetivo =
    formaPagamento === "pix" && pix !== null && pix > 0 && pix < original
      ? pix
      : original;
  const originalTotal = original * quantidade;
  const efetivoTotal = efetivo * quantidade;
  if (
    !Number.isSafeInteger(originalTotal) ||
    !Number.isSafeInteger(efetivoTotal) ||
    originalTotal > LIMITE_CENTAVOS ||
    efetivoTotal > LIMITE_CENTAVOS
  ) return null;
  return {
    precoOriginal: original / 100,
    precoUnitario: efetivo / 100,
    subtotalOriginal: originalTotal / 100,
    subtotal: efetivoTotal / 100,
    descontoPix: (originalTotal - efetivoTotal) / 100,
    subtotalOriginalCentavos: originalTotal,
    subtotalCentavos: efetivoTotal,
  };
};

export const calcularTotaisVenda = (produtos) => {
  const valores = produtos.map((produto) => produto.valoresVenda);
  if (!valores.length || valores.some((item) => item === null || item === undefined)) return null;
  const original = valores.reduce((total, item) => total + item.subtotalOriginalCentavos, 0);
  const efetivo = valores.reduce((total, item) => total + item.subtotalCentavos, 0);
  if (
    !Number.isSafeInteger(original) ||
    !Number.isSafeInteger(efetivo) ||
    original > LIMITE_CENTAVOS ||
    efetivo > LIMITE_CENTAVOS
  ) return null;
  return {
    subtotalOriginal: original / 100,
    subtotal: efetivo / 100,
    descontoPix: (original - efetivo) / 100,
  };
};
