import { useState, useEffect, useRef } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faFloppyDisk,
  faImage,
  faImages,
} from "@fortawesome/free-solid-svg-icons";

import { supabase } from "../../../lib/supabase";

import ProductImages from "./ProductImages";
import FamilySelector from "./FamilySelector";

const estadoInicial = {
  name: "",
  description: "",
  price: "",
  preco_pix: "",
  feminine: false,
  gender: "Unissex",
  atributos_valores: {},
  active: true,
  destaque: false,
};

const ProductForm = ({ onSave }) => {
  const [produto, setProduto] = useState(estadoInicial);

  const [familiaSelecionada, setFamiliaSelecionada] = useState(null);
  const [atributos, setAtributos] = useState([]);
  const [carregandoAtributos, setCarregandoAtributos] = useState(false);
  const [erroAtributos, setErroAtributos] = useState("");
  useEffect(() => {
    let ativo = true;
    setAtributos([]);
    setErroAtributos("");
    if (!familiaSelecionada?.id) return;
    setCarregandoAtributos(true);
    const carregar = async () => {
      try {
        const { data: familia, error: erroFamilia } = await supabase
          .from("familias_produtos")
          .select("atributos_configurados,categoria_id")
          .eq("id", familiaSelecionada.id)
          .single();
        if (erroFamilia) throw erroFamilia;
        const slugs = Object.entries(familia.atributos_configurados || {})
          .filter(([, habilitado]) => habilitado === true)
          .map(([slug]) => slug);
        if (!slugs.length) return;
        const { data: catalogo, error: erroCatalogo } = await supabase
          .from("atributos_produtos")
          .select("id,nome,slug,ordem")
          .in("slug", slugs)
          .order("ordem");
        if (erroCatalogo) throw erroCatalogo;
        let obrigatorios = new Set();
        if (familia.categoria_id) {
          const { data: regras, error: erroRegras } = await supabase
            .from("categoria_atributos")
            .select("atributo_id,obrigatorio")
            .eq("categoria_id", familia.categoria_id)
            .eq("disponivel", true);
          if (erroRegras) throw erroRegras;
          obrigatorios = new Set(
            (regras || [])
              .filter((r) => r.obrigatorio)
              .map((r) => Number(r.atributo_id)),
          );
        }
        if (ativo)
          setAtributos(
            (catalogo || []).map((a) => ({
              ...a,
              obrigatorio: obrigatorios.has(Number(a.id)),
            })),
          );
      } catch (e) {
        if (ativo)
          setErroAtributos(e.message || "Falha ao carregar características.");
      } finally {
        if (ativo) setCarregandoAtributos(false);
      }
    };
    carregar();
    return () => {
      ativo = false;
    };
  }, [familiaSelecionada?.id]);

  const [formKey, setFormKey] = useState(0);

  const inputCapaRef = useRef(null);
  const inputExtrasRef = useRef(null);

  const [imagemCapa, setImagemCapa] = useState(null);
  const [imagensExtras, setImagensExtras] = useState([]);

  const [previewCapa, setPreviewCapa] = useState(null);

  const [salvando, setSalvando] = useState(false);

  const inputClass =
    "w-full border border-slate-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500";

  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  // URL PÚBLICA DO STORAGE

  const obterUrlImagem = (caminho) => {
    if (!caminho) return null;

    const { data } = supabase.storage.from("produtos").getPublicUrl(caminho);

    return data.publicUrl;
  };

  // ATUALIZAR CAMPOS

  const atualizarCampo = (e) => {
    const { name, value, type, checked } = e.target;

    setProduto((anterior) => ({
      ...anterior,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // SELECIONAR FAMÍLIA

  const selecionarFamilia = (familia) => {
    setFamiliaSelecionada(familia);

    setProduto((anterior) => ({
      ...anterior,
      name: familia?.tipo_agrupamento === "generica" ? "" : familia?.nome || "",
      atributos_valores: {},
    }));

    // Limpa imagens individuais ao trocar de família
    setImagemCapa(null);
    setImagensExtras([]);

    if (inputCapaRef.current) {
      inputCapaRef.current.value = "";
    }

    if (inputExtrasRef.current) {
      inputExtrasRef.current.value = "";
    }
  };

  // SELECIONAR CAPA

  const selecionarCapa = (e) => {
    const arquivo = e.target.files?.[0];

    if (arquivo) {
      setImagemCapa(arquivo);
    }
  };

  // SELECIONAR IMAGENS ADICIONAIS

  const selecionarExtras = (e) => {
    const arquivos = Array.from(e.target.files || []);

    setImagensExtras((anterior) => [...anterior, ...arquivos]);

    e.target.value = "";
  };

  // PRÉ-VISUALIZAÇÃO DA CAPA

  useEffect(() => {
    if (!imagemCapa) {
      setPreviewCapa(null);
      return;
    }

    const url = URL.createObjectURL(imagemCapa);

    setPreviewCapa(url);

    return () => URL.revokeObjectURL(url);
  }, [imagemCapa]);

  // REMOVER IMAGEM ADICIONAL

  const removerImagem = (index) => {
    setImagensExtras((anterior) => anterior.filter((_, i) => i !== index));
  };

  // LIMPAR FORMULÁRIO

  const limparFormulario = () => {
    setProduto({ ...estadoInicial });
    setFamiliaSelecionada(null);

    setImagemCapa(null);
    setImagensExtras([]);

    if (inputCapaRef.current) {
      inputCapaRef.current.value = "";
    }

    if (inputExtrasRef.current) {
      inputExtrasRef.current.value = "";
    }

    setFormKey((anterior) => anterior + 1);
  };

  // SALVAR PRODUTO

  const salvarProduto = async (e) => {
    e.preventDefault();

    if (salvando) return;

    if (!familiaSelecionada) {
      alert("Selecione uma família.");
      return;
    }

    const imagensCompartilhadas =
      familiaSelecionada.tipo_agrupamento !== "generica" &&
      familiaSelecionada.imagens_compartilhadas;

    // Validação da capa
    if (!imagensCompartilhadas && !imagemCapa) {
      alert("Selecione uma imagem de capa.");
      return;
    }

    if (imagensCompartilhadas && !familiaSelecionada.image) {
      alert("A família selecionada não possui imagem de capa.");
      return;
    }

    if (carregandoAtributos || erroAtributos) return;
    for (const atributo of atributos) {
      if (
        atributo.obrigatorio &&
        !String(produto.atributos_valores[atributo.slug] || "").trim()
      ) {
        alert(`Informe ${atributo.nome}.`);
        return;
      }
    }

    const preco = Number(produto.price);

    if (
      produto.price === "" ||
      !Number.isFinite(preco) ||
      preco <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(produto.price))
    ) {
      alert(
        "O preço deve ser maior que zero e ter no máximo duas casas decimais.",
      );
      return;
    }

    const pix = produto.preco_pix === "" ? null : Number(produto.preco_pix);
    if (
      pix !== null &&
      (!Number.isFinite(pix) ||
        pix <= 0 ||
        pix > preco ||
        !/^\d+(\.\d{1,2})?$/.test(String(produto.preco_pix)))
    ) {
      alert(
        "O preço Pix deve ser positivo, ter até duas casas decimais e não superar o preço normal.",
      );
      return;
    }
    // DADOS DO PRODUTO

    const dadosProduto = {
      ...produto,

      familia_id: familiaSelecionada.id,

      brand: familiaSelecionada.brand,
      category: familiaSelecionada.category,
      type: familiaSelecionada.tipo,

      feminine: produto.gender === "Feminino",

      price: preco,
      preco_pix: pix,
      stock: 0,

      atributos_valores: Object.fromEntries(
        atributos
          .map((a) => [
            a.slug,
            String(produto.atributos_valores[a.slug] || "").trim(),
          ])
          .filter(([, valor]) => valor.length > 0),
      ),

      image: imagensCompartilhadas ? null : imagemCapa,
      images: imagensCompartilhadas ? [] : imagensExtras,
    };

    setSalvando(true);

    try {
      const sucesso = await onSave(dadosProduto);

      if (sucesso === true) {
        limparFormulario();
      }
    } catch (error) {
      console.error("Erro ao salvar produto:", error);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form
      key={formKey}
      onSubmit={salvarProduto}
      className="max-w-5xl mx-auto space-y-6"
    >
      {/* FAMÍLIA */}

      <FamilySelector
        familiaSelecionada={familiaSelecionada}
        onChange={selecionarFamilia}
      />

      {/* DEMAIS CAMPOS */}

      {familiaSelecionada && (
        <>
          {/* IDENTIFICAÇÃO E CAPA */}
          <section className="bg-[#353537] text-white rounded-xl shadow-md p-5 sm:p-6">
            <h2 className="text-xl font-bold mb-5">Identificação do produto</h2>
            <div className="grid grid-cols-1 sm:grid-cols-[120px_minmax(0,1fr)] gap-5">
              <div>
                <p className="text-xs font-medium mb-2">Imagem de capa</p>
                {familiaSelecionada.imagens_compartilhadas ? (
                  familiaSelecionada.image ? (
                    <img
                      src={obterUrlImagem(familiaSelecionada.image)}
                      alt="Capa compartilhada"
                      className="w-[120px] h-[120px] object-contain rounded-xl border border-white/20 bg-[#292929]"
                    />
                  ) : (
                    <p className="text-xs text-slate-300">
                      Capa definida pela família.
                    </p>
                  )
                ) : (
                  <>
                    <label
                      htmlFor="capa-produto"
                      className="flex w-[120px] h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-500 bg-[#292929] text-slate-300 hover:border-amber-400"
                    >
                      {previewCapa ? (
                        <img
                          src={previewCapa}
                          alt="Prévia da capa"
                          className="h-full w-full rounded-xl object-contain"
                        />
                      ) : (
                        <>
                          <FontAwesomeIcon
                            icon={faImage}
                            className="text-2xl"
                          />
                          <span className="text-[11px] text-center">
                            Selecionar capa
                          </span>
                        </>
                      )}
                    </label>
                    <input
                      id="capa-produto"
                      ref={inputCapaRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={selecionarCapa}
                      className="sr-only"
                    />
                    <p className="mt-2 text-[11px] text-center text-slate-300 max-w-[120px]">
                      Clique para selecionar ou substituir.
                    </p>
                  </>
                )}
              </div>
              <div>
                <label
                  htmlFor="nome-produto"
                  className="block text-xs font-medium mb-2"
                >
                  Nome do produto
                </label>
                <input
                  id="nome-produto"
                  name="name"
                  value={produto.name}
                  onChange={atualizarCampo}
                  required
                  className="w-full rounded-lg border border-slate-500 bg-[#292929] px-3 py-2 text-white focus:ring-2 focus:ring-amber-500"
                />
                <p className="text-xs text-slate-300 mt-2">
                  {familiaSelecionada.tipo_agrupamento === "generica"
                    ? "Informe o nome individual deste produto."
                    : "Nome preenchido automaticamente pela família."}
                </p>
              </div>
            </div>
          </section>

          {/* CARACTERÍSTICAS DINÂMICAS */}
          <section className="bg-[#353537] text-white rounded-xl shadow-md p-5 sm:p-6">
            <h2 className="text-xl font-bold mb-5">Características</h2>
            {carregandoAtributos && (
              <p role="status">Carregando características...</p>
            )}
            {erroAtributos && (
              <p role="alert" className="text-red-300">
                {erroAtributos}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  className="block text-xs font-medium mb-2"
                  htmlFor="genero-produto"
                >
                  Gênero
                </label>
                <select
                  id="genero-produto"
                  name="gender"
                  value={produto.gender}
                  onChange={atualizarCampo}
                  className="w-full rounded-lg border border-slate-500 bg-[#292929] px-3 py-2 text-white"
                >
                  <option value="Unissex">Unissex</option>
                  <option value="Masculino">Masculino</option>
                  <option value="Feminino">Feminino</option>
                </select>
              </div>
              {atributos.map((atributo) => (
                <div key={atributo.id}>
                  <label
                    className="block text-xs font-medium mb-2"
                    htmlFor={`atributo-${atributo.id}`}
                  >
                    {atributo.nome}
                    {atributo.obrigatorio ? " *" : ""}
                  </label>
                  <input
                    id={`atributo-${atributo.id}`}
                    type="text"
                    required={atributo.obrigatorio}
                    maxLength={250}
                    value={produto.atributos_valores[atributo.slug] || ""}
                    onChange={(e) =>
                      setProduto((anterior) => ({
                        ...anterior,
                        atributos_valores: {
                          ...anterior.atributos_valores,
                          [atributo.slug]: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-500 bg-[#292929] px-3 py-2 text-white focus:ring-2 focus:ring-amber-500"
                    placeholder={`Informe ${atributo.nome.toLowerCase()}`}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* DESCRIÇÃO */}

          <section className="bg-stone-100 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-5">Descrição do produto</h2>

            <textarea
              name="description"
              value={produto.description}
              onChange={atualizarCampo}
              placeholder="Descreva os diferenciais e características do produto..."
              rows={5}
              maxLength={2000}
              className={`${inputClass} resize-y`}
            />

            <p className="text-xs text-slate-500 mt-2 text-right">
              {produto.description.length}/2000 caracteres
            </p>
          </section>

          {/* INFORMAÇÕES COMERCIAIS */}
          <section className="bg-stone-100 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-5">Informações comerciais</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="preco-normal" className={labelClass}>
                  Preço normal (R$)
                </label>
                <input
                  id="preco-normal"
                  type="number"
                  name="price"
                  min="0.01"
                  step="0.01"
                  value={produto.price}
                  onChange={atualizarCampo}
                  className={inputClass}
                  placeholder="229.90"
                  required
                />
              </div>
              <div>
                <label htmlFor="preco-pix" className={labelClass}>
                  Preço no Pix (R$), opcional
                </label>
                <input
                  id="preco-pix"
                  type="number"
                  name="preco_pix"
                  min="0.01"
                  step="0.01"
                  value={produto.preco_pix}
                  onChange={atualizarCampo}
                  className={inputClass}
                  placeholder="Sem desconto"
                />
              </div>
            </div>
            {Number(produto.price) > 0 &&
              Number(produto.preco_pix) > 0 &&
              Number(produto.preco_pix) <= Number(produto.price) && (
                <p className="mt-3 text-sm text-green-700">
                  Desconto no Pix:{" "}
                  {(
                    (1 - Number(produto.preco_pix) / Number(produto.price)) *
                    100
                  ).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
                  % OFF
                  {" · "}Economia de{" "}
                  {(
                    Number(produto.price) - Number(produto.preco_pix)
                  ).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </p>
              )}
            <label className="mt-5 flex items-center gap-3 font-medium">
              <input
                type="checkbox"
                name="active"
                checked={produto.active}
                onChange={atualizarCampo}
                className="w-5 h-5 accent-green-600"
              />
              Produto ativo
            </label>
            <label className="mt-3 flex items-center gap-3 font-medium">
              <input
                type="checkbox"
                name="destaque"
                checked={produto.destaque}
                onChange={atualizarCampo}
                className="w-5 h-5 accent-amber-500"
              />
              Produto em destaque na vitrine
            </label>
          </section>

          {/* IMAGENS */}

          <section className="bg-stone-100 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-5">Imagens do produto</h2>

            {familiaSelecionada.imagens_compartilhadas ? (
              <>
                {/* AVISO */}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-5">
                  <p className="text-sm font-medium text-blue-800">
                    Este produto utiliza as imagens compartilhadas da família.
                  </p>

                  <p className="text-xs text-blue-600 mt-1">
                    Para alterar essas imagens, edite a família do produto.
                  </p>
                </div>

                {/* CAPA */}

                {familiaSelecionada.image && (
                  <div className="mb-5">
                    <p className="text-sm font-medium text-slate-700 mb-2">
                      Imagem de capa
                    </p>

                    <img
                      src={obterUrlImagem(familiaSelecionada.image)}
                      alt="Capa da família"
                      className="w-40 h-40 object-contain rounded-lg border border-slate-300 bg-white p-2"
                    />
                  </div>
                )}

                {/* GALERIA */}

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {(familiaSelecionada.images || []).map((caminho) => (
                    <img
                      key={caminho}
                      src={obterUrlImagem(caminho)}
                      alt="Imagem adicional da família"
                      className="w-full h-24 object-contain rounded-lg border border-slate-300 bg-white p-2"
                    />
                  ))}
                </div>
              </>
            ) : (
              <>
                {/* UPLOAD INDIVIDUAL */}

                <div className="mb-6">
                  <label className={labelClass}>
                    <FontAwesomeIcon icon={faImages} /> Adicionar imagens ao
                    carrossel
                  </label>

                  <input
                    ref={inputExtrasRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={selecionarExtras}
                    className={inputClass}
                  />
                </div>

                <ProductImages
                  imagemCapa={imagemCapa}
                  imagensExtras={imagensExtras}
                  removerImagem={removerImagem}
                />
              </>
            )}
          </section>

          {/* SALVAR */}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={salvando}
              className="bg-slate-950 hover:bg-slate-700 text-white px-8 py-3 rounded-lg flex items-center gap-2 cursor-pointer transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FontAwesomeIcon icon={faFloppyDisk} />

              {salvando ? "Salvando..." : "Cadastrar produto"}
            </button>
          </div>
        </>
      )}
    </form>
  );
};

export default ProductForm;
