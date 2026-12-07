import { useState, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";

const ProductImageCarousel = ({ product }) => {
  const images = product.images?.length ? product.images : [product.image].filter(Boolean);
  const [indice, setIndice] = useState(0);
  const inicioToque = useRef(null);
  const total = images.length;
  const mover = (direcao) => setIndice((atual) => (atual + direcao + total) % total);

  if (!total) return null;

  return (
    <div className="w-full min-w-0 flex flex-col justify-center gap-3">
      <div
        className="relative w-full aspect-[4/3] overflow-hidden rounded-xl bg-white touch-pan-y"
        onTouchStart={(e) => { inicioToque.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (inicioToque.current === null) return;
          const distancia = inicioToque.current - e.changedTouches[0].clientX;
          if (total > 1 && Math.abs(distancia) > 45) mover(distancia > 0 ? 1 : -1);
          inicioToque.current = null;
        }}
        onTouchCancel={() => { inicioToque.current = null; }}
      >
        <img src={images[indice % total]} alt={`${product.name} - foto ${indice % total + 1}`} className="w-full h-full object-contain" />
        {total > 1 && (
          <>
            <button type="button" aria-label="Foto anterior" onClick={() => mover(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white cursor-pointer">
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>
            <button type="button" aria-label="Próxima foto" onClick={() => mover(1)} className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white cursor-pointer">
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
            <span className="absolute bottom-2 right-2 bg-slate-950/70 text-white text-xs rounded-full px-3 py-1">{indice % total + 1} / {total}</span>
          </>
        )}
      </div>
      {total > 1 && (
        <div className="flex gap-2 justify-center flex-wrap">
          {images.map((image, i) => (
            <button key={image} type="button" aria-label={`Exibir foto ${i + 1}`} aria-pressed={indice % total === i} onClick={() => setIndice(i)} className={`w-16 sm:w-20 aspect-[4/3] rounded-md overflow-hidden border-2 cursor-pointer ${indice % total === i ? "border-blue-600" : "border-slate-300 hover:border-blue-400"}`}>
              <img src={image} alt="" className="w-full h-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductImageCarousel;
