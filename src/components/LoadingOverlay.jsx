import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useLoading } from "../contexts/LoadingContext";

const LoadingOverlay = () => {
  const { loading, loadingMessage } = useLoading();
  // Não mexe no overflow do body: os modais já fazem isso e suas limpezas podem conflitar.
  useEffect(() => {
    if (!loading) return;
    const bloquear = e => {
      if (["Tab","Enter"," ","Escape","PageUp","PageDown","Home","End","ArrowUp","ArrowDown"].includes(e.key)) {
        e.preventDefault(); e.stopImmediatePropagation();
      }
    };
    const impedirRolagem = e => e.preventDefault();
    document.addEventListener("keydown",bloquear,true);
    window.addEventListener("wheel",impedirRolagem,{passive:false});
    window.addEventListener("touchmove",impedirRolagem,{passive:false});
    return () => {
      document.removeEventListener("keydown",bloquear,true);
      window.removeEventListener("wheel",impedirRolagem);
      window.removeEventListener("touchmove",impedirRolagem);
    };
  }, [loading]);
  if (!loading) return null;
  return createPortal(
    <div role="status" aria-live="polite" aria-busy="true"
      className="fixed inset-0 z-[20000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="flex flex-col items-center gap-4 rounded-2xl border shadow-2xl max-w-[90vw] px-8 py-7"
        style={{background:"var(--hmo-card,#35363a)",color:"var(--hmo-texto,#f4f1eb)",borderColor:"var(--hmo-linha,#666)"}}>
        <div className="w-14 h-14 rounded-full border-4 border-slate-500/30 border-t-amber-400 animate-spin"/>
        <h2 className="text-lg font-semibold">Aguarde um momento</h2>
        <p className="text-sm text-center">{loadingMessage || "Carregando..."}</p>
      </div>
    </div>, document.body
  );
};
export default LoadingOverlay;
