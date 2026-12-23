import { useState, useRef, useEffect } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faFloppyDisk, faLayerGroup } from "@fortawesome/free-solid-svg-icons";

import { supabase } from "../../../lib/supabase";

import { useLoading } from "../../../contexts/LoadingContext";
import { useAlert } from "../../../contexts/AlertContext";
import { cadastrarFamilia } from "../../../services/familiasService";

import ProductImages from "./ProductImages";
import {
  listarCategoriasAtivas,
  listarTiposAtivosCategoria,
} from "../../../services/categoriasService";

const estadoInicial = {
  nome: "",
  tipo_agrupamento: "variacoes",
  exibicao_vitrine: "individual",
  brand: "",
  category: "",
  imagens_compartilhadas: false,
  tipo: "",
  varia_tamanho: false,
  varia_cor: false,
  varia_material_caixa: false,
  varia_material_pulseira: false,
  ativo: true,
  atributos_configurados: {},
};

const FamilyForm = ({ onSuccess, onCancel }) => {
  const [familia, setFamilia] = useState(estadoInicial);
  const [salvando, setSalvando] = useState(false);
  const generica = familia.tipo_agrupamento === "generica";
  const [categorias, setCategorias] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [carregandoCategorias, setCarregandoCategorias] = useState(true);
  const [carregandoTipos, setCarregandoTipos] = useState(false);
  const [erroCatalogo, setErroCatalogo] = useState("");
  useEffect(() => {
    let ativo = true;
    listarCategoriasAtivas()
      .then((d) => {
        if (ativo) setCategorias(d);
      })
      .catch((e) => {
        if (ativo)
          setErroCatalogo(e.message || "Erro ao consultar categorias.");
      })
      .finally(() => {
        if (ativo) setCarregandoCategorias(false);
      });
    return () => {
      ativo = false;
    };
  }, []);
  const categoriaSelecionada = categorias.find(
    (c) => c.nome === familia.category,
  );
  useEffect(() => {
    let ativo = true;
    setTipos([]);
    if (!categoriaSelecionada?.id) {
      setCarregandoTipos(false);
      return;
    }
    setCarregandoTipos(true);
    setErroCatalogo("");
    listarTiposAtivosCategoria(categoriaSelecionada.id)
      .then((d) => {
        if (ativo) setTipos(d);
      })
      .catch((e) => {
        if (ativo) setErroCatalogo(e.message || "Erro ao consultar tipos.");
      })
      .finally(() => {
        if (ativo) setCarregandoTipos(false);
      });
    return () => {
      ativo = false;
    };
  }, [categoriaSelecionada?.id]);

  const [atributos, setAtributos] = useState([]);
  const [carregandoAtributos, setCarregandoAtributos] = useState(false);
  useEffect(() => {
    let ativo = true;
    setAtributos([]);
    if (!categoriaSelecionada?.id) return;
    setCarregandoAtributos(true);
    supabase
      .from("categoria_atributos")
      .select(
        "atributo_id, obrigatorio, atributo:atributos_produtos(id,nome,slug,ativo,ordem)",
      )
      .eq("categoria_id", categoriaSelecionada.id)
      .eq("disponivel", true)
      .then(({ data, error }) => {
        if (error) throw error;
        if (ativo)
          setAtributos(
            (data || [])
              .filter((x) => x.atributo?.ativo)
              .sort((a, b) => a.atributo.ordem - b.atributo.ordem),
          );
      })
      .catch((e) => {
        if (ativo)
          setErroCatalogo(e.message || "Erro ao carregar características.");
      })
      .finally(() => {
        if (ativo) setCarregandoAtributos(false);
      });
    return () => {
      ativo = false;
    };
  }, [categoriaSelecionada?.id]);
  const camposLegados = {
    cor: "varia_cor",
    tamanho: "varia_tamanho",
    "material-caixa": "varia_material_caixa",
    "material-pulseira": "varia_material_pulseira",
  };
  const alterarAtributo = (slug, marcado) => {
    setFamilia((anterior) => ({
      ...anterior,
      atributos_configurados: {
        ...anterior.atributos_configurados,
        [slug]: marcado,
      },
      ...(camposLegados[slug] ? { [camposLegados[slug]]: marcado } : {}),
    }));
  };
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
  const alterarFinalidade = (tipo) => {
    setFamilia((anterior) => ({
      ...anterior,
      tipo_agrupamento: tipo,
      ...(tipo === "generica"
        ? {
            exibicao_vitrine: "individual",
            imagens_compartilhadas: false,
          }
        : {}),
    }));
    if (tipo === "generica") {
      setImagemCapa(null);
      setImagensExtras([]);
      if (inputCapaRef.current) inputCapaRef.current.value = "";
      if (inputExtrasRef.current) inputExtrasRef.current.value = "";
    }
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
          atributos_configurados: {},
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

    if (
      !nome ||
      !brand ||
      !categoriaSelecionada ||
      !tipos.some((t) => t.nome === familia.tipo)
    ) {
      await alert({
        tipo: "aviso",
        titulo: "Campos obrigatórios",
        mensagem: "Preencha nome, marca, categoria e tipo.",
      });
      return;
    }

    if (
      carregandoCategorias ||
      carregandoTipos ||
      carregandoAtributos ||
      erroCatalogo
    )
      return;
    if (familia.imagens_compartilhadas && !imagemCapa) {
      await alert({
        tipo: "aviso",
        titulo: "Imagem obrigatória",
        mensagem: "Selecione a imagem de capa da família.",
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
              disabled={carregandoCategorias || salvando}
              required
            >
              <option value="">
                {carregandoCategorias
                  ? "Carregando categorias..."
                  : "Selecione a categoria"}
              </option>

              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.nome}>
                  {categoria.nome}
                </option>
              ))}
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
              disabled={!familia.category || carregandoTipos}
              required
            >
              <option value="">Selecione o tipo</option>

              {tipos.map((t) => (
                <option key={t.id} value={t.nome}>
                  {t.nome}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* CONFIGURAÇÕES */}

      {/* FINALIDADE DA FAMÍLIA */}
      <section className="bg-stone-100 rounded-xl shadow-md p-6 space-y-4">
        <h2 className="text-xl font-bold">Finalidade da família</h2>
        <p className="text-sm text-slate-500">
          Defina se os produtos serão relacionados como variações ou apenas
          organizados sob uma classificação comum.
        </p>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="radio"
            name="tipo_agrupamento"
            value="variacoes"
            checked={!generica}
            onChange={() => alterarFinalidade("variacoes")}
            className="mt-1 w-5 h-5 accent-blue-600"
          />
          <span>
            <strong className="block">Produtos relacionados (variações)</strong>
            <small className="text-slate-500">
              Ex.: Classic 40 preto e marrom. Permite alternar entre SKUs da
              mesma família.
            </small>
          </span>
        </label>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="radio"
            name="tipo_agrupamento"
            value="generica"
            checked={generica}
            onChange={() => alterarFinalidade("generica")}
            className="mt-1 w-5 h-5 accent-blue-600"
          />
          <span>
            <strong className="block">Produtos independentes (genérica)</strong>
            <small className="text-slate-500">
              Ex.: Relógios Analógicos. Cada SKU terá seu próprio card, nome e
              imagens, sem seleção de variações.
            </small>
          </span>
        </label>
      </section>
      {/* CONFIGURAÇÕES DE VARIAÇÃO */}

      <section className="bg-stone-100 rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold mb-5">Variações da família</h2>

        <p className="text-sm text-slate-500 mb-5">
          Selecione as características que poderão variar entre os produtos
          desta família.
        </p>

        {carregandoAtributos && (
          <p role="status" className="text-sm text-slate-500">
            Carregando características...
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {atributos.map(({ atributo, obrigatorio }) => (
            <label
              key={atributo.id}
              className="flex items-center gap-3 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={familia.atributos_configurados[atributo.slug] === true}
                onChange={(e) =>
                  alterarAtributo(atributo.slug, e.target.checked)
                }
                className="w-5 h-5 accent-blue-600"
              />
              <span className="font-medium">
                {atributo.nome}
                {obrigatorio ? " (obrigatório no produto)" : ""}
              </span>
            </label>
          ))}
          {!carregandoAtributos &&
            familia.category &&
            atributos.length === 0 && (
              <p className="text-sm text-slate-500">
                Nenhuma característica habilitada para esta categoria.
              </p>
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
          disabled={
            salvando ||
            carregandoCategorias ||
            carregandoTipos ||
            carregandoAtributos ||
            !!erroCatalogo
          }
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
