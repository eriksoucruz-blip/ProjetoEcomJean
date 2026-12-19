import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
const ProductSpecifications = ({ product }) => {
  const [nomes, setNomes] = useState({});
  const valores = product.atributos_valores || {};
  const slugs = Object.keys(valores);
  const chave = slugs.join("|");
  useEffect(() => {
    let ativo = true;
    if (!slugs.length) {
      setNomes({});
      return;
    }
    supabase
      .from("atributos_produtos")
      .select("slug,nome")
      .in("slug", slugs)
      .then(({ data, error }) => {
        if (error) throw error;
        if (ativo)
          setNomes(
            Object.fromEntries((data || []).map((a) => [a.slug, a.nome])),
          );
      })
      .catch((e) => console.error("Erro ao consultar nomes dos atributos:", e));
    return () => {
      ativo = false;
    };
  }, [chave]);
  const especificacoes = [
    { nome: "Gênero", valor: product.gender },
    ...Object.entries(valores).map(([slug, valor]) => ({
      nome:
        nomes[slug] ||
        slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()),
      valor,
    })),
    { nome: "Tipo", valor: product.familia?.tipo || product.type },
    { nome: "Marca", valor: product.brand },
  ].filter((item) => item.valor != null && String(item.valor).trim());
  return (
    <section className="mt-6 bg-stone-100 rounded-xl shadow-md p-6">
      <h2 className="text-xl font-bold mb-4">Especificações do produto</h2>
      <div className="divide-y divide-slate-300">
        {especificacoes.map((item) => (
          <div key={item.nome} className="flex justify-between gap-4 py-3">
            <span className="text-slate-700">{item.nome}</span>
            <span className="text-slate-900 text-right font-medium">
              {item.valor}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
export default ProductSpecifications;
