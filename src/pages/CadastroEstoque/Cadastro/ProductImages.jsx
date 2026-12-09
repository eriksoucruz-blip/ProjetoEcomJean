import { useState, useEffect } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faChevronLeft,
  faChevronRight,
  faTrash,
  faImages,
} from "@fortawesome/free-solid-svg-icons";

const ProductImages = ({ imagemCapa, imagensExtras, removerImagem }) => {
  const [imagemAtual, setImagemAtual] = useState(0);

  const [imagens, setImagens] = useState([]);

  useEffect(() => {
    const arquivos = [...(imagemCapa ? [imagemCapa] : []), ...imagensExtras];

    const urls = arquivos.map((arquivo) => URL.createObjectURL(arquivo));

    setImagens(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagemCapa, imagensExtras]);

  useEffect(() => {
    setImagemAtual((atual) => Math.min(atual, Math.max(imagens.length - 1, 0)));
  }, [imagens.length]);

  const proximaImagem = () => {
    setImagemAtual((atual) => (atual + 1) % imagens.length);
  };

  const imagemAnterior = () => {
    setImagemAtual((atual) => (atual - 1 + imagens.length) % imagens.length);
  };

  if (imagens.length === 0) {
    return (
      <div className="bg-white border-2 border-dashed border-slate-300 rounded-xl h-64 flex flex-col items-center justify-center text-slate-400">
        <FontAwesomeIcon icon={faImages} size="3x" />

        <p className="mt-3 text-sm">Nenhuma imagem selecionada</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* IMAGEM PRINCIPAL DO CARROSSEL */}

      <div className="relative bg-white border border-slate-200 rounded-xl h-72 flex items-center justify-center overflow-hidden">
        <img
          src={imagens[imagemAtual]}
          alt={`Imagem ${imagemAtual + 1}`}
          className="w-full h-full object-contain p-4"
        />

        {imagens.length > 1 && (
          <>
            <button
              type="button"
              onClick={imagemAnterior}
              aria-label="Imagem anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 bg-slate-900/70 hover:bg-slate-900 text-white rounded-full w-9 h-9 cursor-pointer"
            >
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>

            <button
              type="button"
              onClick={proximaImagem}
              aria-label="Próxima imagem"
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-slate-900/70 hover:bg-slate-900 text-white rounded-full w-9 h-9 cursor-pointer"
            >
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
          </>
        )}
      </div>

      {/* MINIATURAS */}

      <div className="flex gap-3 overflow-x-auto pb-2">
        {imagens.map((url, index) => (
          <div key={url} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setImagemAtual(index)}
              className={`w-20 h-20 rounded-lg border-2 overflow-hidden cursor-pointer ${
                imagemAtual === index ? "border-blue-600" : "border-slate-300"
              }`}
            >
              <img
                src={url}
                alt={`Miniatura ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </button>

            {/* REMOVER SOMENTE IMAGENS EXTRAS */}

            {index > (imagemCapa ? 0 : -1) && (
              <button
                type="button"
                onClick={() => removerImagem(index - (imagemCapa ? 1 : 0))}
                aria-label="Remover imagem"
                className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-700 text-white rounded-full w-6 h-6 text-xs cursor-pointer"
              >
                <FontAwesomeIcon icon={faTrash} />
              </button>
            )}
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500">
        Imagem {imagemAtual + 1} de {imagens.length}
      </p>
    </div>
  );
};

export default ProductImages;
