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
  feminine: false,
  gender: "Unissex",
  color: "",
  caseMaterial: "",
  strapMaterial: "",
  material: "",
  banho: "",
  tamanho: "",
  stock: "",
  active: true,
};

const ProductForm = ({ onSave }) => {
  const [produto, setProduto] = useState(estadoInicial);

  const [familiaSelecionada, setFamiliaSelecionada] = useState(null);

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
      name: familia?.nome || "",
      color: "",
      tamanho: "",
      caseMaterial: "",
      strapMaterial: "",
      material: "",
      banho: "",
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

    const imagensCompartilhadas = familiaSelecionada.imagens_compartilhadas;

    // Validação da capa
    if (!imagensCompartilhadas && !imagemCapa) {
      alert("Selecione uma imagem de capa.");
      return;
    }

    if (imagensCompartilhadas && !familiaSelecionada.image) {
      alert("A família selecionada não possui imagem de capa.");
      return;
    }

    // Validação das variações
    if (familiaSelecionada.varia_cor && !produto.color.trim()) {
      alert("Informe a cor do produto.");
      return;
    }

    if (familiaSelecionada.varia_tamanho && !produto.tamanho.trim()) {
      alert("Informe o tamanho do produto.");
      return;
    }

    if (
      familiaSelecionada.varia_material_caixa &&
      !produto.caseMaterial.trim()
    ) {
      alert("Informe o material da caixa.");
      return;
    }

    if (
      familiaSelecionada.varia_material_pulseira &&
      !produto.strapMaterial.trim()
    ) {
      alert("Informe o material da pulseira.");
      return;
    }

    const estoque = Number(produto.stock);

    if (produto.stock === "" || !Number.isInteger(estoque) || estoque < 0) {
      alert("O estoque deve ser um número inteiro maior ou igual a zero.");
      return;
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

    // DADOS DO PRODUTO

    const dadosProduto = {
      ...produto,

      familia_id: familiaSelecionada.id,

      brand: familiaSelecionada.brand,
      category: familiaSelecionada.category,
      type: familiaSelecionada.tipo,

      feminine: produto.gender === "Feminino",

      price: preco,
      stock: estoque,

      caseMaterial:
        familiaSelecionada.category === "Relógios"
          ? produto.caseMaterial
          : null,

      strapMaterial:
        familiaSelecionada.category === "Relógios"
          ? produto.strapMaterial
          : null,

      material:
        familiaSelecionada.category === "Semijoias" ? produto.material : null,

      banho: familiaSelecionada.category === "Semijoias" ? produto.banho : null,

      tamanho:
        familiaSelecionada.category === "Semijoias" ? produto.tamanho : null,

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
          {/* IDENTIFICAÇÃO */}

          <section className="bg-stone-100 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-5">Identificação do produto</h2>

            <div className="flex flex-col md:flex-row gap-6">
              {/* CAPA INDIVIDUAL */}

              {!familiaSelecionada.imagens_compartilhadas && (
                <div className="flex flex-col items-center md:items-start">
                  <span className={labelClass}>Imagem de capa</span>

                  <label className="relative flex items-center justify-center w-40 h-40 bg-white border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl cursor-pointer overflow-hidden transition">
                    {previewCapa ? (
                      <img
                        src={previewCapa}
                        alt="Imagem de capa"
                        className="w-full h-full object-contain p-2"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <FontAwesomeIcon icon={faImage} size="2x" />

                        <span className="text-xs text-center">
                          Selecionar capa
                        </span>
                      </div>
                    )}

                    <input
                      ref={inputCapaRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={selecionarCapa}
                      className="sr-only"
                    />
                  </label>

                  <p className="text-xs text-slate-500 mt-2 max-w-40 text-center">
                    Clique para selecionar ou substituir.
                  </p>
                </div>
              )}

              {/* NOME */}

              <div className="flex-1">
                <label className={labelClass}>Nome do produto</label>

                <input
                  name="name"
                  value={produto.name}
                  onChange={atualizarCampo}
                  className={inputClass}
                  placeholder="Nome do produto"
                  required
                />

                <p className="text-xs text-slate-500 mt-2">
                  Nome preenchido automaticamente pela família.
                </p>
              </div>
            </div>
          </section>

          {/* CARACTERÍSTICAS */}

          <section className="bg-stone-100 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-5">Características</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* GÊNERO */}

              <div>
                <label className={labelClass}>Gênero</label>

                <select
                  name="gender"
                  value={produto.gender}
                  onChange={atualizarCampo}
                  className={inputClass}
                >
                  <option value="Masculino">Masculino</option>
                  <option value="Feminino">Feminino</option>
                  <option value="Unissex">Unissex</option>
                </select>
              </div>

              {/* COR */}

              <div>
                <label className={labelClass}>
                  Cor
                  {familiaSelecionada.varia_cor && " *"}
                </label>

                <input
                  name="color"
                  value={produto.color}
                  onChange={atualizarCampo}
                  className={inputClass}
                  placeholder="Cor do produto"
                  required={familiaSelecionada.varia_cor}
                />
              </div>

              {/* TAMANHO - SEMIJOIAS */}

              {familiaSelecionada.category === "Semijoias" && (
                <div>
                  <label className={labelClass}>
                    Tamanho / comprimento
                    {familiaSelecionada.varia_tamanho && " *"}
                  </label>

                  <input
                    name="tamanho"
                    value={produto.tamanho}
                    onChange={atualizarCampo}
                    className={inputClass}
                    placeholder="Ex: Aro 18 ou 20 cm"
                    required={familiaSelecionada.varia_tamanho}
                  />
                </div>
              )}

              {/* RELÓGIOS */}

              {familiaSelecionada.category === "Relógios" && (
                <>
                  <div>
                    <label className={labelClass}>
                      Material da caixa
                      {familiaSelecionada.varia_material_caixa && " *"}
                    </label>

                    <input
                      name="caseMaterial"
                      value={produto.caseMaterial}
                      onChange={atualizarCampo}
                      className={inputClass}
                      placeholder="Ex: Aço inoxidável"
                      required={familiaSelecionada.varia_material_caixa}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Material da pulseira
                      {familiaSelecionada.varia_material_pulseira && " *"}
                    </label>

                    <input
                      name="strapMaterial"
                      value={produto.strapMaterial}
                      onChange={atualizarCampo}
                      className={inputClass}
                      placeholder="Ex: Couro"
                      required={familiaSelecionada.varia_material_pulseira}
                    />
                  </div>
                </>
              )}

              {/* SEMIJOIAS */}

              {familiaSelecionada.category === "Semijoias" && (
                <>
                  <div>
                    <label className={labelClass}>Material</label>

                    <input
                      name="material"
                      value={produto.material}
                      onChange={atualizarCampo}
                      className={inputClass}
                      placeholder="Ex: Liga metálica"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Banho</label>

                    <select
                      name="banho"
                      value={produto.banho}
                      onChange={atualizarCampo}
                      className={inputClass}
                    >
                      <option value="">Selecione</option>
                      <option value="Ouro 18k">Ouro 18k</option>
                      <option value="Ródio">Ródio</option>
                      <option value="Prata">Prata</option>
                      <option value="Sem banho">Sem banho</option>
                    </select>
                  </div>
                </>
              )}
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Preço (R$)</label>

                <input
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
                <label className={labelClass}>Estoque</label>

                <input
                  type="number"
                  name="stock"
                  min="0"
                  step="1"
                  value={produto.stock}
                  onChange={atualizarCampo}
                  className={inputClass}
                  required
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="active"
                  checked={produto.active}
                  onChange={atualizarCampo}
                  className="w-5 h-5 accent-green-600"
                />

                <label className="font-medium">Produto ativo</label>
              </div>
            </div>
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
