import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faLayerGroup,
  faPlus,
  faRotate,
} from "@fortawesome/free-solid-svg-icons";

import { supabase } from "../../../lib/supabase";

const FamilySelector = ({ familiaSelecionada, onChange }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [familias, setFamilias] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const familiaIdRecebida = location.state?.familiaId;

  const carregarFamilias = async () => {
    setCarregando(true);
    setErro(null);

    try {
      const { data, error } = await supabase
        .from("familias_produtos")
        .select(
          `
          id,
          nome,
          brand,
          category,
          tipo,
          varia_tamanho,
          varia_cor,
          varia_material_caixa,
          varia_material_pulseira,
          tipo_agrupamento,
          exibicao_vitrine,
          atributos_configurados,
          imagens_compartilhadas,
          image,
          images,
          ativo
        `,
        )
        .eq("ativo", true)
        .order("nome", { ascending: true });

      if (error) throw error;

      const lista = data || [];

      setFamilias(lista);

      // Seleciona automaticamente a família recém-criada
      if (familiaIdRecebida) {
        const encontrada = lista.find(
          (item) => String(item.id) === String(familiaIdRecebida),
        );

        if (encontrada) {
          onChange(encontrada);
        }
      }
    } catch (error) {
      console.error("Erro ao consultar famílias:", error);

      setErro("Não foi possível carregar as famílias.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarFamilias();
  }, [familiaIdRecebida]);

  const selecionarFamilia = (e) => {
    const id = e.target.value;

    const encontrada = familias.find((item) => String(item.id) === id);

    onChange(encontrada || null);
  };

  const criarNovaFamilia = () => {
    navigate("/admin/familias", {
      state: {
        retornarPara: "/admin/produtos/novo",
      },
    });
  };

  const inputClass =
    "w-full border border-slate-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500";

  const mostrarSimNao = (valor) => (valor ? "Sim" : "Não");

  return (
    <section className="bg-stone-100 rounded-xl shadow-md p-6">
      {/* CABEÇALHO */}

      <div className="flex items-center gap-3 mb-5">
        <FontAwesomeIcon
          icon={faLayerGroup}
          className="text-blue-600 text-xl"
        />

        <h2 className="text-xl font-bold text-slate-900">Família do produto</h2>
      </div>

      {/* SELEÇÃO */}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label
            htmlFor="familia-produto"
            className="block text-sm font-medium text-slate-700 mb-2"
          >
            Selecione uma família
          </label>

          <select
            id="familia-produto"
            value={familiaSelecionada?.id ?? ""}
            onChange={selecionarFamilia}
            disabled={carregando}
            className={inputClass}
            required
          >
            <option value="">
              {carregando ? "Carregando famílias..." : "Selecione uma família"}
            </option>

            {familias.map((familia) => (
              <option key={familia.id} value={familia.id}>
                {familia.nome} - {familia.brand}
              </option>
            ))}
          </select>
        </div>

        {/* BOTÕES */}

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={carregarFamilias}
            disabled={carregando}
            title="Atualizar famílias"
            aria-label="Atualizar famílias"
            className="border border-slate-300 bg-white hover:bg-slate-200 rounded-lg px-4 py-3 cursor-pointer transition disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faRotate} />
          </button>

          <button
            type="button"
            onClick={criarNovaFamilia}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-3 flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <FontAwesomeIcon icon={faPlus} />
            Nova família
          </button>
        </div>
      </div>

      {/* ERRO */}

      {erro && (
        <p
          role="alert"
          className="mt-4 bg-red-100 text-red-700 rounded-lg p-3 text-sm"
        >
          {erro}
        </p>
      )}

      {/* NENHUMA FAMÍLIA */}

      {!carregando && !erro && familias.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">
          Nenhuma família ativa cadastrada.
        </p>
      )}

      {/* INFORMAÇÕES DA FAMÍLIA */}

      {familiaSelecionada && (
        <div className="mt-6 border-t border-slate-300 pt-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Informações da família selecionada
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">Nome</p>
              <p className="font-medium">{familiaSelecionada.nome}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Marca</p>
              <p className="font-medium">{familiaSelecionada.brand}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Categoria</p>
              <p className="font-medium">{familiaSelecionada.category}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Tipo</p>
              <p className="font-medium">{familiaSelecionada.tipo}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Variação de tamanho</p>
              <p className="font-medium">
                {mostrarSimNao(familiaSelecionada.varia_tamanho)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Variação de cor</p>
              <p className="font-medium">
                {mostrarSimNao(familiaSelecionada.varia_cor)}
              </p>
            </div>

            {familiaSelecionada.category === "Relógios" && (
              <>
                <div>
                  <p className="text-xs text-slate-500">
                    Variação do material da caixa
                  </p>
                  <p className="font-medium">
                    {mostrarSimNao(familiaSelecionada.varia_material_caixa)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Variação do material da pulseira
                  </p>
                  <p className="font-medium">
                    {mostrarSimNao(familiaSelecionada.varia_material_pulseira)}
                  </p>
                </div>
              </>
            )}

            <div>
              <p className="text-xs text-slate-500">Imagens compartilhadas</p>

              <p className="font-medium">
                {mostrarSimNao(familiaSelecionada.imagens_compartilhadas)}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default FamilySelector;
