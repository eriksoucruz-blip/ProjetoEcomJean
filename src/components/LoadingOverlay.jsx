import { useEffect } from "react";
import { createPortal } from "react-dom";

import { useLoading } from "../contexts/LoadingContext";

const LoadingOverlay = () => {
  const { loading, mensagem } = useLoading();

  useEffect(() => {
    if (!loading) return;

    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = overflowAnterior;
    };
  }, [loading]);

  if (!loading) return null;

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={mensagem}
      aria-busy="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-5 rounded-2xl bg-white px-10 py-8 shadow-2xl max-w-[90vw]">
        {/* ANIMAÇÃO */}

        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-full border-4 border-slate-200 border-t-blue-600 animate-spin" />

          <div className="text-center">
            <h2 className="text-lg font-semibold text-slate-900 mt-5">
              Aguarde um momento
            </h2>

            <p className="text-sm text-slate-500 mt-2">{mensagem}</p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default LoadingOverlay;
