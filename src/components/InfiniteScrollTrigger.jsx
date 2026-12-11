import { useEffect, useRef } from "react";

const InfiniteScrollTrigger = ({ onLoadMore, carregando, temMais }) => {
  const elementoRef = useRef(null);

  useEffect(() => {
    if (!temMais || carregando) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          onLoadMore();
        }
      },
      {
        rootMargin: "300px",
        threshold: 0,
      },
    );

    const elemento = elementoRef.current;

    if (elemento) {
      observer.observe(elemento);
    }

    return () => {
      observer.disconnect();
    };
  }, [onLoadMore, carregando, temMais]);

  return (
    <div ref={elementoRef} className="w-full flex justify-center py-6">
      {carregando && (
        <div className="flex items-center gap-3 text-slate-500">
          <div className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-blue-600 animate-spin" />

          <span className="text-sm">Carregando mais produtos...</span>
        </div>
      )}

      {!temMais && (
        <p className="text-sm text-slate-400">
          Você visualizou todos os produtos.
        </p>
      )}
    </div>
  );
};

export default InfiniteScrollTrigger;
