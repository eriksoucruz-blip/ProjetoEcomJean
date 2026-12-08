import { useState, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
  faChevronUp,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";

const MINIATURAS_VISIVEIS = 4;

const ProductImageCarousel = ({ product }) => {
  const images = product.images?.length
    ? product.images
    : [product.image].filter(Boolean);

  const total = images.length;
  const maxInicio = Math.max(0, total - MINIATURAS_VISIVEIS);
  const [galeria, setGaleria] = useState({ indice: 0, inicio: 0 });
  const inicioToque = useRef(null);

  const indice = total ? galeria.indice % total : 0;
  const inicio = Math.min(galeria.inicio, maxInicio);

  // Seleciona uma foto e acompanha sua posição nas miniaturas.
  const selecionarFoto = (proximo) => {
    if (total < 2) return;

    setGaleria((atual) => {
      const destino =
        typeof proximo === "function" ? proximo(atual.indice % total) : proximo;
      const novoIndice = ((destino % total) + total) % total;
      let novoInicio = Math.min(atual.inicio, maxInicio);

      if (novoIndice < novoInicio) {
        novoInicio = novoIndice;
      } else if (novoIndice >= novoInicio + MINIATURAS_VISIVEIS) {
        novoInicio = novoIndice - MINIATURAS_VISIVEIS + 1;
      }

      return {
        indice: novoIndice,
        inicio: Math.max(0, Math.min(novoInicio, maxInicio)),
      };
    });
  };

  const mover = (direcao) => selecionarFoto((atual) => atual + direcao);

  // As setas da coluna movem apenas a janela de miniaturas.
  const moverMiniaturas = (direcao) => {
    setGaleria((atual) => ({
      ...atual,
      inicio: Math.max(
        0,
        Math.min(maxInicio, Math.min(atual.inicio, maxInicio) + direcao),
      ),
    }));
  };

  const setaMiniatura =
    "w-full h-7 shrink-0 flex items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-35 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-blue-600";
  const setaPrincipal =
    "absolute top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full bg-slate-950/70 hover:bg-slate-950 text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600";

  if (!total) return null;

  return (
    <div
      className={`w-full min-w-0 grid items-center gap-2 md:gap-3 ${
        total > 1
          ? "grid-cols-[56px_minmax(0,1fr)] md:grid-cols-[minmax(48px,17%)_minmax(0,1fr)]"
          : "grid-cols-1"
      }`}
      role="group"
      aria-label={`Galeria de imagens de ${product.name}`}
      onKeyDown={(e) => {
        if (total < 2) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          mover(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      {/* Miniaturas verticais: até quatro por vez, sem barra de rolagem */}
      {total > 1 && (
        <div className="flex flex-col gap-1.5 min-w-0">
          {total > MINIATURAS_VISIVEIS && (
            <button
              type="button"
              aria-label="Miniaturas anteriores"
              disabled={inicio === 0}
              onClick={() => moverMiniaturas(-1)}
              className={setaMiniatura}
            >
              <FontAwesomeIcon icon={faChevronUp} />
            </button>
          )}

          {images
            .slice(inicio, inicio + MINIATURAS_VISIVEIS)
            .map((image, i) => {
              const posicao = inicio + i;
              const selecionada = indice === posicao;

              return (
                <button
                  key={`${posicao}-${image}`}
                  type="button"
                  aria-label={`Exibir foto ${posicao + 1}`}
                  aria-pressed={selecionada}
                  onClick={() => selecionarFoto(posicao)}
                  className={`w-full aspect-[4/3] shrink-0 rounded-md overflow-hidden border-2 bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    selecionada
                      ? "border-blue-600"
                      : "border-slate-300 hover:border-blue-400"
                  }`}
                >
                  <img
                    src={image}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="block w-full h-full object-contain"
                  />
                </button>
              );
            })}

          {total > MINIATURAS_VISIVEIS && (
            <button
              type="button"
              aria-label="Próximas miniaturas"
              disabled={inicio >= maxInicio}
              onClick={() => moverMiniaturas(1)}
              className={setaMiniatura}
            >
              <FontAwesomeIcon icon={faChevronDown} />
            </button>
          )}
        </div>
      )}

      {/* Imagem principal em 4:3 */}
      <div
        className="relative w-full min-w-0 aspect-[4/3] overflow-hidden rounded-xl bg-white touch-pan-y"
        onTouchStart={(e) => {
          const toque = e.touches[0];
          inicioToque.current =
            e.touches.length === 1
              ? { x: toque.clientX, y: toque.clientY }
              : null;
        }}
        onTouchEnd={(e) => {
          if (!inicioToque.current) return;
          const toque = e.changedTouches[0];
          const dx = inicioToque.current.x - toque.clientX;
          const dy = inicioToque.current.y - toque.clientY;
          inicioToque.current = null;
          if (total > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            mover(dx > 0 ? 1 : -1);
          }
        }}
        onTouchCancel={() => {
          inicioToque.current = null;
        }}
      >
        <img
          src={images[indice]}
          alt={`${product.name} - foto ${indice + 1}`}
          draggable={false}
          className="block w-full h-full object-contain"
        />

        {total > 1 && (
          <>
            <button
              type="button"
              aria-label="Foto anterior"
              onClick={() => mover(-1)}
              className={`${setaPrincipal} left-2`}
            >
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>
            <button
              type="button"
              aria-label="Próxima foto"
              onClick={() => mover(1)}
              className={`${setaPrincipal} right-2`}
            >
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
            <span
              aria-live="polite"
              className="absolute bottom-2 right-2 bg-slate-950/70 text-white text-xs rounded-full px-3 py-1"
            >
              {indice + 1} / {total}
            </span>
          </>
        )}
      </div>
    </div>
  );
};

export default ProductImageCarousel;
