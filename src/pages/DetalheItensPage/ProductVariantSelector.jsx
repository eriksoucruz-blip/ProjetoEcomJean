import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { buscarVariacoesFamilia } from "../../services/produtosService";

const ProductVariantSelector = ({ product }) => {
  const navigate = useNavigate();

  const [variacoes, setVariacoes] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  const familia = product.familia;

  // Carrega os SKUs da mesma família
  useEffect(() => {
    if (!product.familia_id || !familia) {
      setVariacoes([]);
      return;
    }

    let ativo = true;

    const carregarVariacoes = async () => {
      setCarregando(true);
      setErro(null);
      setVariacoes([]);

      try {
        const dados = await buscarVariacoesFamilia(product.familia_id);

        if (ativo) {
          setVariacoes(dados);
        }
      } catch (error) {
        console.error("Erro ao buscar variações:", error);

        if (ativo) {
          setErro("Não foi possível carregar as variações.");
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    };

    carregarVariacoes();

    return () => {
      ativo = false;
    };
  }, [product.familia_id, familia?.id]);

  if (!familia) return null;

  // Campos definidos pela família
  const atributos = [
    {
      campo: "color",
      titulo: "Cor",
      habilitado: familia.varia_cor,
    },
    {
      campo: "tamanho",
      titulo: "Tamanho",
      habilitado: familia.varia_tamanho,
    },
    {
      campo: "caseMaterial",
      titulo: "Material da caixa",
      habilitado: familia.varia_material_caixa,
    },
    {
      campo: "strapMaterial",
      titulo: "Material da pulseira",
      habilitado: familia.varia_material_pulseira,
    },
  ].filter((atributo) => atributo.habilitado);

  if (atributos.length === 0) return null;

  // Seleciona uma combinação existente
  const selecionarVariacao = (campo, valor) => {
    const atributosRestantes = atributos.filter(
      (atributo) => atributo.campo !== campo,
    );

    // Prioriza manter as outras características selecionadas
    const encontrada = variacoes.find(
      (item) =>
        item[campo] === valor &&
        atributosRestantes.every(
          (atributo) => item[atributo.campo] === product[atributo.campo],
        ),
    );

    // Se não existir a combinação, seleciona outra disponível
    const alternativa = variacoes.find((item) => item[campo] === valor);

    const destino = encontrada || alternativa;

    if (!destino || destino.id === product.id) return;

    navigate(`/ProdutoSelect/${destino.id}`);
  };

  return (
    <div className="w-full bg-white border border-slate-200 rounded-lg p-3 space-y-3">
      <h2 className="text-sm font-semibold text-slate-900">
        Opções disponíveis
      </h2>

      {carregando && (
        <p className="text-sm text-slate-500">Carregando opções...</p>
      )}

      {erro && (
        <p role="alert" className="text-sm text-red-600">
          {erro}
        </p>
      )}

      {!carregando &&
        !erro &&
        variacoes.length > 0 &&
        atributos.map((atributo) => {
          // Valores únicos da característica
          const valores = [
            ...new Set(
              variacoes.map((item) => item[atributo.campo]).filter(Boolean),
            ),
          ];

          if (valores.length === 0) return null;

          return (
            <div key={atributo.campo}>
              <p className="text-sm font-medium text-slate-700 mb-2">
                {atributo.titulo}:
                <span className="ml-2 text-slate-900">
                  {product[atributo.campo] || "Não informado"}
                </span>
              </p>

              <div className="flex flex-wrap gap-2">
                {valores.map((valor) => {
                  const selecionado = product[atributo.campo] === valor;

                  const disponivel = variacoes.some(
                    (item) => item[atributo.campo] === valor && item.stock > 0,
                  );

                  return (
                    <button
                      key={valor}
                      type="button"
                      onClick={() => selecionarVariacao(atributo.campo, valor)}
                      aria-pressed={selecionado}
                      className={`px-4 py-2 rounded-lg border-2
                        text-sm font-medium cursor-pointer
                        transition duration-200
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
    </div>
  );
};

export default ProductVariantSelector;
