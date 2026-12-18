const normalizar = (valor) => String(valor ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export const filtrarMateriais = (produtos, pesquisa) => {
  const termos = normalizar(pesquisa).split(/\s+/).filter(Boolean);
  if (!termos.length) return produtos;

  return produtos.filter((p) => {
    const sku = normalizar(p.sku);
    const texto = normalizar([p.sku, p.nome, p.familia, p.id, `#${p.id}`].filter((v) => v != null).join(" "));
    const codigo = sku.replace(/[^a-z0-9]/g, "");
    return termos.every((termo) => {
      const codigoBusca = termo.replace(/[^a-z0-9]/g, "");
      return texto.includes(termo) || (codigoBusca.length > 0 && codigo.includes(codigoBusca));
    });
  });
};

export const rotuloMaterial = (p) => p ? `${p.sku || `#${p.id}`} · ${p.nome}` : "";
