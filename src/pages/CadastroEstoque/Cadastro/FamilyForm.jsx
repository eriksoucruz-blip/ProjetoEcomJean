
import { useState, useRef } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faFloppyDisk, faLayerGroup } from "@fortawesome/free-solid-svg-icons";

import { supabase } from "../../../lib/supabase";

import { useLoading } from "../../../contexts/LoadingContext";
import { useAlert } from "../../../contexts/AlertContext";
import { cadastrarFamilia } from "../../../services/familiasService";

import ProductImages from "./ProductImages";

const estadoInicial = {
  nome: "",
  brand: "",
  category: "",
  imagens_compartilhadas: false,
  tipo: "",
  varia_tamanho: false,
  varia_cor: false,
  varia_material_caixa: false,
  varia_material_pulseira: false,
  ativo: true,
};

const tiposProduto = {
  Relógios: ["Analógico", "Digital", "Híbrido"],
  Acessórios: [
    "Anel",
    "Colar",
    "Pulseira",
    "Brinco",
    "Tornozeleira",
    "Conjunto",
    "Pingente",
  ],
};

const FamilyForm = ({ onSuccess, onCancel }) => {
  const [familia, setFamilia] = useState(estadoInicial);
  const [salvando, setSalvando] = useState(false);

  const [imagemCapa, setImagemCapa] = useState(null);
  const [imagensExtras, setImagensExtras] = useState([]);

  const inputCapaRef = useRef(null);
  const inputExtrasRef = useRef(null);

  const { showLoading, hideLoading } = useLoading();
  const { alert, confirm } = useAlert();

  const inputClass =
    "w-full border border-slate-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500";

  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  const selecionarCapa = (e) => {
    const arquivo = e.target.files?.[0];

    if (arquivo) {
      setImagemCapa(arquivo);
    }
  };

  const selecionarExtras = (e) => {
    const arquivos = Array.from(e.target.files || []);

    setImagensExtras((anterior) => [...anterior, ...arquivos]);

    e.target.value = "";
  };

  const removerImagem = (index) => {
    setImagensExtras((anterior) => anterior.filter((_, i) => i !== index));
  };
  // ATUALIZAR CAMPOS
  const atualizarCampo = (e) => {
    const { name, value, type, checked } = e.target;

    setFamilia((anterior) => {
      if (name === "category") {
        return {
          ...anterior,
          category: value,
          tipo: "",
          varia_tamanho: false,
          varia_cor: false,
          varia_material_caixa: false,
          varia_material_pulseira: false,
        };
      }

      return {
        ...anterior,
        [name]: type === "checkbox" ? checked : value,
      };
    });
  };

  // SALVAR FAMÍLIA

  const salvarFamilia = async (e) => {
    e.preventDefault();

    if (salvando) return;

    const nome = familia.nome.trim();
    const brand = familia.brand.trim();

    if (!nome || !brand || !familia.category || !familia.tipo) {
      await alert({
        tipo: "aviso",
        titulo: "Campos obrigatórios",
        mensagem: "Preencha nome, marca, categoria e tipo.",
      });
      return;
    }

    const confirmado = await confirm({
      titulo: "Confirmar cadastro",
      mensagem: `Deseja cadastrar a família "${nome}"?`,
      textoConfirmar: "Sim, cadastrar",
      textoCancelar: "Não",
    });

    if (!confirmado) return;

    setSalvando(true);
    showLoading("Cadastrando família de produtos...");

    try {
      const data = await cadastrarFamilia(
        {
          ...familia,
          nome,
          brand,
        },
        imagemCapa,
        imagensExtras,
      );

      if (familia.imagens_compartilhadas && !imagemCapa) {
        await alert({
          tipo: "aviso",
          titulo: "Imagem obrigatória",
          mensagem: "Selecione a imagem de capa da família.",
        });

        return;
      }

      hideLoading();

      await alert({
        tipo: "sucesso",
        titulo: "Família cadastrada!",
        mensagem: `A família "${data.nome}" foi cadastrada com sucesso.`,
        textoBotao: "OK",
      });

      setFamilia({ ...estadoInicial });

      onSuccess?.(data);
    } catch (error) {
      console.error("Erro ao cadastrar família:", error);

      hideLoading();

      const mensagem =
        error.code === "23505"
          ? "Já existe uma família com esse nome e categoria."
          : error.message || "Não foi possível cadastrar a família.";

      await alert({
        tipo: "erro",
        titulo: "Erro no cadastro",
        mensagem,
      });
    } finally {
      hideLoading();
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={salvarFamilia} className="max-w-5xl mx-auto space-y-6">
      {/* IDENTIFICAÇÃO */}

      <section className="bg-stone-100 rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-5">
          <FontAwesomeIcon
            icon={faLayerGroup}
            className="text-blue-600 text-xl"
          />

          <h2 className="text-xl font-bold text-slate-900">
            Cadastro de família
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* NOME */}

          <div>
            <label className={labelClass}>Nome da família</label>

            <input
              name="nome"
              value={familia.nome}
              onChange={atualizarCampo}
              placeholder="Ex: Anel Elegance"
              className={inputClass}
              required
            />
          </div>

          {/* MARCA */}

          <div>
            <label className={labelClass}>Marca</label>

            <input
              name="brand"
              value={familia.brand}
              onChange={atualizarCampo}
              placeholder="Ex: AltoMar"
              className={inputClass}
              required
            />
          </div>

          {/* CATEGORIA */}

          <div>
            <label className={labelClass}>Categoria</label>

            <select
              name="category"
              value={familia.category}
              onChange={atualizarCampo}
              className={inputClass}
              required
            >
              <option value="">Selecione a categoria</option>

              <option value="Relógios">Relógios</option>

              <option value="Acessórios">Acessórios</option>
            </select>
          </div>

          {/* TIPO */}

          <div>
            <label className={labelClass}>Tipo de produto</label>

            <select
              name="tipo"
              value={familia.tipo}
              onChange={atualizarCampo}
              className={inputClass}
              disabled={!familia.category}
              required
            >
              <option value="">Selecione o tipo</option>

              {(tiposProduto[familia.category] || []).map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* CONFIGURAÇÕES */}

      {/* CONFIGURAÇÕES DE VARIAÇÃO */}

      <section className="bg-stone-100 rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold mb-5">Variações da família</h2>

        <p className="text-sm text-slate-500 mb-5">
          Selecione as características que poderão variar entre os produtos
          desta família.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* COR - AMBAS AS CATEGORIAS */}

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="varia_cor"
              checked={familia.varia_cor}
              onChange={atualizarCampo}
              className="w-5 h-5 accent-blue-600"
            />

            <span className="font-medium">Cor</span>
          </label>

          {/* TAMANHO - SOMENTE ACESSÓRIOS */}

          {familia.category === "Acessórios" && (
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="varia_tamanho"
                checked={familia.varia_tamanho}
                onChange={atualizarCampo}
                className="w-5 h-5 accent-blue-600"
              />

              <span className="font-medium">Tamanho / comprimento</span>
            </label>
          )}

          {/* MATERIAL DA CAIXA - RELÓGIOS */}

          {familia.category === "Relógios" && (
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="varia_material_caixa"
                checked={familia.varia_material_caixa}
                onChange={atualizarCampo}
                className="w-5 h-5 accent-blue-600"
              />

              <span className="font-medium">Material da caixa</span>
            </label>
          )}

          {/* MATERIAL DA PULSEIRA - RELÓGIOS */}

          {familia.category === "Relógios" && (
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="varia_material_pulseira"
                checked={familia.varia_material_pulseira}
                onChange={atualizarCampo}
                className="w-5 h-5 accent-blue-600"
              />

              <span className="font-medium">Material da pulseira</span>
            </label>
          )}
        </div>

        {/* STATUS */}

        <label className="flex items-center gap-3 cursor-pointer border-t border-slate-300 pt-5 mt-6">
          <input
            type="checkbox"
            name="ativo"
            checked={familia.ativo}
            onChange={atualizarCampo}
            className="w-5 h-5 accent-green-600"
          />

          <span className="font-medium">Família ativa</span>
        </label>
      </section>

      {/* EXIBIÇÃO NA LOJA */}

      <section className="bg-stone-100 rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold mb-4">Exibição na loja</h2>

        <p className="text-sm text-slate-500 mb-4">
          Defina como os produtos desta família serão apresentados no catálogo.
        </p>

        <div className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="radio"
              name="exibicao_vitrine"
              value="individual"
              checked={familia.exibicao_vitrine === "individual"}
              onChange={atualizarCampo}
              className="w-5 h-5 accent-blue-600"
            />

            <div>
              <p className="font-medium text-slate-900">
                Exibir cada produto separadamente
              </p>

              <p className="text-xs text-slate-500">
                Cada SKU terá seu próprio card na loja.
              </p>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="radio"
              name="exibicao_vitrine"
              value="agrupado"
              checked={familia.exibicao_vitrine === "agrupado"}
              onChange={atualizarCampo}
              className="w-5 h-5 accent-blue-600"
            />

            <div>
              <p className="font-medium text-slate-900">
                Agrupar produtos da família
              </p>

              <p className="text-xs text-slate-500">
                A loja exibirá apenas um card para toda a família. O cliente
                escolherá a variação na página de detalhes.
              </p>
            </div>
          </label>
        </div>
      </section>

      {/* CONFIGURAÇÃO DE IMAGENS */}

      <section className="bg-stone-100 rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold mb-5">Imagens da família</h2>

        <label className="flex items-center gap-3 cursor-pointer mb-5">
          <input
            type="checkbox"
            name="imagens_compartilhadas"
            checked={familia.imagens_compartilhadas}
            onChange={atualizarCampo}
            className="w-5 h-5 accent-blue-600"
          />

          <div>
            <span className="font-medium text-slate-900">
              Compartilhar imagens entre os produtos
            </span>

            <p className="text-xs text-slate-500">
              Todos os SKUs desta família utilizarão a mesma capa e o mesmo
              carrossel.
            </p>
          </div>
        </label>

        {familia.imagens_compartilhadas && (
          <div className="space-y-5 border-t border-slate-300 pt-5">
            {/* CAPA */}

            <div>
              <label className={labelClass}>Imagem de capa</label>

              <input
                ref={inputCapaRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={selecionarCapa}
                className={inputClass}
              />
            </div>

            {/* IMAGENS ADICIONAIS */}

            <div>
              <label className={labelClass}>Imagens adicionais</label>

              <input
                ref={inputExtrasRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={selecionarExtras}
                className={inputClass}
              />
            </div>

            {/* CARROSSEL */}

            <ProductImages
              imagemCapa={imagemCapa}
              imagensExtras={imagensExtras}
              removerImagem={removerImagem}
            />
          </div>
        )}
      </section>

      {/* BOTÕES */}

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={salvando}
            className="border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-6 py-3 rounded-lg cursor-pointer transition disabled:opacity-50"
          >
            Cancelar
          </button>
        )}

        <button
          type="submit"
          disabled={salvando}
          className="bg-slate-950 hover:bg-slate-700 text-white px-8 py-3 rounded-lg flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FontAwesomeIcon icon={faFloppyDisk} />

          {salvando ? "Salvando..." : "Cadastrar família"}
        </button>
      </div>
    </form>
  );
};

export default FamilyForm;
