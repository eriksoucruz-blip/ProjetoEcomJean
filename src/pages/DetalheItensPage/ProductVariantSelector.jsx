import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { buscarVariacoesFamilia } from "../../services/produtosService";

const ProductVariantSelector = ({ product }) => {
  const navigate = useNavigate();
  const [variacoes, setVariacoes] = useState([]);
  const [nomes, setNomes] = useState({});
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const familia = product.familia;
  const slugs = Object.entries(familia?.atributos_configurados || {})
    .filter(([, habilitado]) => habilitado === true)
    .map(([slug]) => slug);
  const chave = slugs.join("|");

  useEffect(() => {
    let ativo = true;
    setVariacoes([]);
    setErro("");
    if (
      !product.familia_id ||
      !familia ||
      familia.tipo_agrupamento === "generica"
    )
      return;
    setCarregando(true);
    Promise.all([
      buscarVariacoesFamilia(product.familia_id),
      import("../../lib/supabase").then(async ({ supabase }) => {
        if (!slugs.length) return [];
        const { data, error } = await supabase
          .from("atributos_produtos")
          .select("slug,nome")
          .in("slug", slugs);
        if (error) throw error;
        return data || [];
      }),
    ])
      .then(([itens, catalogo]) => {
        if (!ativo) return;
        setVariacoes(itens);
        setNomes(Object.fromEntries(catalogo.map((a) => [a.slug, a.nome])));
      })
      .catch((e) => {
        if (ativo) setErro(e.message || "Não foi possível carregar as opções.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [product.familia_id, familia?.id, familia?.tipo_agrupamento, chave]);

  if (!familia || familia.tipo_agrupamento === "generica" || !slugs.length)
    return null;
  const valoresProduto = product.atributos_valores || {};
  const selecionar = (slug, valor) => {
    const candidatos = variacoes.filter(
      (item) => item.atributos_valores?.[slug] === valor,
    );
    const pontuacao = (item) =>
      slugs.filter(
        (outro) =>
          outro !== slug &&
          item.atributos_valores?.[outro] === valoresProduto[outro],
      ).length;
    const destino = [...candidatos].sort(
      (a, b) =>
        pontuacao(b) - pontuacao(a) ||
        Number(b.stock > 0) - Number(a.stock > 0),
    )[0];
    if (destino && destino.id !== product.id)
      navigate(`/ProdutoSelect/${destino.id}`);
  };
  // Exibir somente atributos com duas ou mais opções distintas.
  // Os atributos fixos continuam disponíveis nas especificações do produto.
  const opcoesVisiveis = slugs
    .map((slug) => ({
      slug,
      valores: [
        ...new Set(
          variacoes
            .map((item) => item.atributos_valores?.[slug])
            .filter(Boolean),
        ),
      ],
    }))
    .filter(({ valores }) => valores.length > 1);

  if (!carregando && !erro && opcoesVisiveis.length === 0) return null;

  return (
    <section className="w-full bg-white border border-slate-200 rounded-lg p-3 space-y-3">
      <h2 className="text-sm font-semibold text-slate-900">
        Opções disponíveis
      </h2>
      {carregando && (
        <p role="status" className="text-sm">
          Carregando opções...
        </p>
      )}
      {erro && (
        <p role="alert" className="text-sm text-red-600">
          {erro}
        </p>
      )}
      {!carregando &&
        !erro &&
        opcoesVisiveis.map(({ slug, valores }) => {
          const atual = valoresProduto[slug];
          return (
            <div key={slug}>
              <p className="text-sm font-medium text-slate-700 mb-2">
                {nomes[slug] || slug}:
                <span className="ml-2 text-slate-900">
                  {atual || "Não informado"}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {valores.map((valor) => {
                  const selecionado = atual === valor;
                  const disponivel = variacoes.some(
                    (p) => p.atributos_valores?.[slug] === valor && p.stock > 0,
                  );
                  return (
                    <button
                      key={valor}
                      type="button"
                      aria-pressed={selecionado}
                      onClick={() => selecionar(slug, valor)}
                      className={`px-4 py-2 rounded-lg border-2
                        text-sm font-medium cursor-pointer transition duration-200
                        ${
                          selecionado
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-slate-300 bg-white text-slate-700 hover:border-blue-400"
                        }`}
                    >
                      {valor}
                      {!disponivel && (
                        <span className="ml-2 text-xs text-red-500">
                          Esgotado
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
    </section>
  );
};
export default ProductVariantSelector;
