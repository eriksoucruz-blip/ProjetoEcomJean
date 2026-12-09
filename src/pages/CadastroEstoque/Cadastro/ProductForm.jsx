import { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import ProductImages from "./ProductImages";

import {
  faFloppyDisk,
  faImage,
  faImages,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";

const estadoInicial = {
  brand: "",
  name: "",
  price: "",
  feminine: false,
  gender: "Unissex",
  color: "",
  caseMaterial: "",
  strapMaterial: "",
  type: "Analógico",
  stock: "",
  active: true,
};

const ProductForm = ({ onSave }) => {
  const [produto, setProduto] = useState(estadoInicial);

  const [imagemCapa, setImagemCapa] = useState(null);
  const [imagensExtras, setImagensExtras] = useState([]);

  const [previewCapa, setPreviewCapa] = useState(null);
  const [previewExtras, setPreviewExtras] = useState([]);

  // Atualização dos campos
  const atualizarCampo = (e) => {
    const { name, value, type, checked } = e.target;

    setProduto((anterior) => ({
      ...anterior,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Selecionar imagem principal
  const selecionarCapa = (e) => {
    const arquivo = e.target.files?.[0];

    if (!arquivo) return;

    setImagemCapa(arquivo);
  };

  // Selecionar imagens adicionais
  const selecionarExtras = (e) => {
    const arquivos = Array.from(e.target.files || []);

    setImagensExtras((anterior) => [...anterior, ...arquivos]);

    e.target.value = "";
  };

  // Pré-visualização da capa
  useEffect(() => {
    if (!imagemCapa) {
      setPreviewCapa(null);
      return;
    }

    const url = URL.createObjectURL(imagemCapa);

    setPreviewCapa(url);

    return () => URL.revokeObjectURL(url);
  }, [imagemCapa]);

  // Pré-visualização das imagens adicionais
  useEffect(() => {
    const urls = imagensExtras.map((arquivo) => URL.createObjectURL(arquivo));

    setPreviewExtras(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagensExtras]);

  // Remover imagem adicional
  const removerImagem = (index) => {
    setImagensExtras((anterior) => anterior.filter((_, i) => i !== index));
  };

  // Salvar produto
  const salvarProduto = (e) => {
    e.preventDefault();

    if (!imagemCapa) {
      alert("Selecione uma imagem de capa.");
      return;
    }

    const dadosProduto = {
      ...produto,
      price: Number(produto.price),
      stock: Number(produto.stock),
      image: imagemCapa,
      images: imagensExtras,
    };

    // ID e SKU serão gerados no backend.
    onSave?.(dadosProduto);
  };

  const inputClass =
    "w-full border border-slate-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500";

  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <form onSubmit={salvarProduto} className="max-w-5xl mx-auto space-y-6">
      {/* IDENTIFICAÇÃO DO PRODUTO */}

      <section className="bg-stone-100 rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold mb-5">Identificação do produto</h2>

        <div className="flex flex-col md:flex-row gap-6">
          {/* IMAGEM DE CAPA */}

          <div className="flex flex-col items-center md:items-start">
            <label className="text-sm font-medium text-slate-700 mb-2">
              Imagem de capa
            </label>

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

                  <span className="text-xs text-center">Selecionar capa</span>
                </div>
              )}

              <input
                type="file"
                accept="image/*"
                onChange={selecionarCapa}
                className="sr-only"
              />
            </label>

            <p className="text-xs text-slate-500 mt-2 max-w-40 text-center">
              Clique para selecionar ou substituir.
            </p>
          </div>

          {/* DADOS DO PRODUTO */}

          <div className="flex-1 flex flex-col gap-4">
            <div>
              <label className={labelClass}>Nome do produto</label>

              <input
                name="name"
                value={produto.name}
                onChange={atualizarCampo}
                className={inputClass}
                placeholder="Ex: Sand Coast"
                required
              />
            </div>

            <div>
              <label className={labelClass}>Marca</label>

              <input
                name="brand"
                value={produto.brand}
                onChange={atualizarCampo}
                className={inputClass}
                placeholder="Ex: AltoMar"
                required
              />
            </div>
          </div>
        </div>
      </section>

      {/* CARACTERÍSTICAS */}

      <section className="bg-stone-100 rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold mb-5">Características</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

          <div>
            <label className={labelClass}>Cor</label>
            <input
              name="color"
              value={produto.color}
              onChange={atualizarCampo}
              className={inputClass}
              placeholder="Ex: Bege"
            />
          </div>

          <div>
            <label className={labelClass}>Material da caixa</label>
            <input
              name="caseMaterial"
              value={produto.caseMaterial}
              onChange={atualizarCampo}
              className={inputClass}
              placeholder="Ex: Aço inoxidável"
            />
          </div>

          <div>
            <label className={labelClass}>Material da pulseira</label>
            <input
              name="strapMaterial"
              value={produto.strapMaterial}
              onChange={atualizarCampo}
              className={inputClass}
              placeholder="Ex: Tecido"
            />
          </div>

          <div>
            <label className={labelClass}>Tipo</label>
            <select
              name="type"
              value={produto.type}
              onChange={atualizarCampo}
              className={inputClass}
            >
              <option value="Analógico">Analógico</option>
              <option value="Digital">Digital</option>
              <option value="Híbrido">Híbrido</option>
            </select>
          </div>

          <div className="flex items-center gap-3 pt-6">
            <input
              type="checkbox"
              name="feminine"
              checked={produto.feminine}
              onChange={atualizarCampo}
              className="w-5 h-5 accent-blue-600"
            />

            <label className="text-sm font-medium">Produto feminino</label>
          </div>
        </div>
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
      {/* IMAGENS DO PRODUTO */}

      <section className="bg-stone-100 rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold mb-5">Imagens do produto</h2>

        {/* ANEXOS ADICIONAIS */}

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            <FontAwesomeIcon icon={faImages} /> Adicionar imagens ao carrossel
          </label>

          <input
            type="file"
            accept="image/*"
            multiple
            onChange={selecionarExtras}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
          />

          <p className="text-xs text-slate-500 mt-2">
            Selecione uma ou várias imagens adicionais.
          </p>
        </div>

        {/* CARROSSEL */}

        <ProductImages
          imagemCapa={imagemCapa}
          imagensExtras={imagensExtras}
          removerImagem={removerImagem}
        />
      </section>

      {/* SALVAR */}

      <div className="flex justify-end">
        <button
          type="submit"
          className="bg-slate-950 hover:bg-slate-700 text-white px-8 py-3 rounded-lg flex items-center gap-2 cursor-pointer transition duration-300"
        >
          <FontAwesomeIcon icon={faFloppyDisk} />
          Cadastrar produto
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
