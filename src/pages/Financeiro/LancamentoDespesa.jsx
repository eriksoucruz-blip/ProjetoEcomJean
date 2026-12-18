import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { criarRequisicaoDespesa, dataLocal, FORMAS_PAGAMENTO } from "../../services/financeiroService";

const CATEGORIAS = ["Transporte", "Embalagens", "Marketing", "Taxas", "Outros"];

const LancamentoDespesa = ({ onClose, onSave }) => {
  const [despesa, setDespesa] = useState({
    descricao: "", categoria: "Outros", valor: "", data: dataLocal(),
    formaPagamento: "pix", observacoes: "",
  });
  const [requisicao] = useState(criarRequisicaoDespesa);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const bloqueio = useRef(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    const focoAnterior = document.activeElement;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector("input")?.focus();
    const teclado = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (!bloqueio.current) onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const controles = Array.from(dialogRef.current?.querySelectorAll(
        "button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])",
      ) || []).filter((el) => !el.matches(":disabled"));
      if (!controles.length) {
        e.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const primeiro = controles[0], ultimo = controles[controles.length - 1];
      if (!controles.includes(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? ultimo : primeiro).focus();
      } else if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault(); ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault(); primeiro.focus();
      }
    };
    document.addEventListener("keydown", teclado);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", teclado);
      focoAnterior?.focus?.();
    };
  }, [onClose]);

  const atualizarCampo = (e) => {
    const { name, value } = e.target;
    setDespesa((anterior) => ({ ...anterior, [name]: value }));
  };

  const salvar = async (e) => {
    e.preventDefault();
    if (bloqueio.current) return;
    const valor = Number(despesa.valor);
    if (!despesa.descricao.trim() || !Number.isFinite(valor) || valor <= 0 ||
        !despesa.data || despesa.data > dataLocal()) {
      setErro("Informe descrição, valor positivo e data válida.");
      return;
    }
    bloqueio.current = true;
    setOcupado(true);
    setErro("");
    try {
      await onSave({ ...despesa, descricao: despesa.descricao.trim(), valor }, requisicao);
    } catch (error) {
      setErro(error.message || "Não foi possível salvar. Confira as movimentações antes de repetir um lançamento.");
      bloqueio.current = false;
      setOcupado(false);
    }
  };

  const inputClass = "w-full border border-slate-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500";
  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  return createPortal(
    <div className="fixed inset-0 z-[10000] bg-black/60 flex items-center justify-center p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !bloqueio.current) onClose(); }}>
      <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-busy={ocupado}
        aria-labelledby="titulo-despesa"
        className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90dvh] overflow-y-auto p-6">
        <div className="mb-5">
          <h2 id="titulo-despesa" className="text-2xl font-bold text-slate-900">Nova despesa</h2>
        </div>
        <form onSubmit={salvar} className="space-y-4">
          <fieldset disabled={ocupado} className="space-y-4">
            <label className={labelClass}>
              Descrição *
              <input className={inputClass} name="descricao" value={despesa.descricao}
                onChange={atualizarCampo} maxLength={150} required placeholder="Ex.: Compra de embalagens" />
            </label>
            <label className={labelClass}>
              Categoria
              <select className={inputClass} name="categoria" value={despesa.categoria} onChange={atualizarCampo}>
                {CATEGORIAS.map((categoria) => <option key={categoria} value={categoria}>{categoria}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className={labelClass}>
                Valor (R$) *
                <input type="number" name="valor" min="0.01" max="999999999999.99" step="0.01" required
                  value={despesa.valor} onChange={atualizarCampo} className={inputClass} placeholder="0,00" />
              </label>
              <label className={labelClass}>
                Data *
                <input type="date" name="data" value={despesa.data} max={dataLocal()} required
                  onChange={atualizarCampo} className={inputClass} />
              </label>
            </div>
            <label className={labelClass}>
              Forma de pagamento
              <select className={inputClass} name="formaPagamento" value={despesa.formaPagamento} onChange={atualizarCampo}>
                {Object.entries(FORMAS_PAGAMENTO).map(([codigo, nome]) => <option key={codigo} value={codigo}>{nome}</option>)}
              </select>
            </label>
            <label className={labelClass}>
              Observações (opcional)
              <textarea className={`${inputClass} resize-y`} rows={3} name="observacoes"
                maxLength={500} value={despesa.observacoes} onChange={atualizarCampo}
                placeholder="Informações adicionais..." />
            </label>
          </fieldset>
          {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={onClose} disabled={ocupado}
              className="border border-slate-300 px-5 py-2 rounded-lg text-slate-700 cursor-pointer disabled:opacity-50">Cancelar</button>
            <button type="submit" disabled={ocupado}
              className="bg-slate-950 hover:bg-slate-700 text-white px-5 py-2 rounded-lg cursor-pointer disabled:opacity-50">
              {ocupado ? "Salvando..." : "Salvar despesa"}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
};

export default LancamentoDespesa;
