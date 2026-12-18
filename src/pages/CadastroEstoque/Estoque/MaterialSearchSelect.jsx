import { useEffect, useId, useMemo, useRef, useState } from "react";
import { filtrarMateriais, rotuloMaterial } from "./pesquisaMaterial";

const LIMITE = 60;

const MaterialSearchSelect = ({ produtos, value, onChange, disabled, motivoIndisponivel, label, className = "" }) => {
  const id = useId();
  const raiz = useRef(null);
  const entrada = useRef(null);
  const listaRef = useRef(null);
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [ativo, setAtivo] = useState("");
  const [acima, setAcima] = useState(false);

  const selecionado = produtos.find((p) => String(p.id) === String(value));
  const encontrados = useMemo(() => filtrarMateriais(produtos, busca), [produtos, busca]);
  const visiveis = encontrados.slice(0, LIMITE);
  const disponiveis = visiveis.filter((p) => !motivoIndisponivel(p));
  const escolhido = disponiveis.find((p) => String(p.id) === ativo);
  const destacado = escolhido || disponiveis.find((p) => String(p.id) === String(value)) || disponiveis[0];

  const abrir = () => {
    if (disabled || aberto) return;
    const rect = entrada.current?.getBoundingClientRect();
    if (rect) setAcima(window.innerHeight - rect.bottom < 260 && rect.top > window.innerHeight - rect.bottom);
    if (selecionado) setBusca("");
    setAtivo(String(value || ""));
    setAberto(true);
  };

  const fechar = () => { setAberto(false); setAtivo(""); };

  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => { if (!raiz.current?.contains(e.target)) fechar(); };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberto]);

  useEffect(() => {
    if (disabled) setAberto(false);
  }, [disabled]);

  useEffect(() => {
    if (!aberto || !ativo || !listaRef.current) return;
    const el = document.getElementById(`${id}-opcao-${ativo}`);
    if (!el || !listaRef.current.contains(el)) return;
    const lista = listaRef.current;
    const item = el.getBoundingClientRect();
    const caixa = lista.getBoundingClientRect();
    if (item.bottom > caixa.bottom) lista.scrollTop += item.bottom - caixa.bottom;
    else if (item.top < caixa.top) lista.scrollTop -= caixa.top - item.top;
  }, [aberto, ativo, id]);

  const selecionar = (p) => {
    if (disabled || !p || motivoIndisponivel(p)) return;
    onChange(String(p.id));
    setBusca("");
    fechar();
  };

  const digitar = (e) => {
    if (!aberto) abrir();
    setBusca(e.target.value);
    setAtivo("");
    if (value) onChange("");
  };

  const teclado = (e) => {
    if (e.key === "Escape" && aberto) { e.preventDefault(); fechar(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberto) { abrir(); return; }
      if (!disponiveis.length) return;
      const atual = disponiveis.findIndex((p) => String(p.id) === String(destacado?.id));
      const proximo = Math.max(0, Math.min(disponiveis.length - 1, atual + (e.key === "ArrowDown" ? 1 : -1)));
      setAtivo(String(disponiveis[proximo].id));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (!aberto) abrir();
      else selecionar(destacado);
    }
  };

  return (
    <div ref={raiz} className={`min-w-0 ${className}`}
      onBlur={(e) => { if (!raiz.current?.contains(e.relatedTarget)) fechar(); }}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <div className="relative mt-1">
        <input ref={entrada} id={id} type="text" autoComplete="off" role="combobox"
          aria-autocomplete="list" aria-expanded={aberto && !disabled} aria-controls={`${id}-lista`}
          aria-activedescendant={aberto && destacado ? `${id}-opcao-${destacado.id}` : undefined}
          aria-required="true" disabled={disabled}
          value={aberto ? busca : selecionado ? rotuloMaterial(selecionado) : busca}
          placeholder="Pesquisar nome, família ou código"
          onFocus={abrir} onClick={abrir} onChange={digitar} onKeyDown={teclado}
          className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-9 text-sm"/>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true">⌕</span>
        {aberto && !disabled && (
          <div className={`absolute z-30 left-0 right-0 rounded-lg border border-slate-300 bg-white shadow-lg ${acima ? "bottom-full mb-1" : "top-full mt-1"}`}>
            <div id={`${id}-lista`} role="listbox" aria-label="Materiais encontrados" ref={listaRef}
              className="max-h-56 overflow-y-auto overscroll-contain rounded-lg">
              {visiveis.map((p) => {
                const motivo = motivoIndisponivel(p);
                const destaque = String(destacado?.id) === String(p.id) && !motivo;
                return (
                  <button key={p.id} id={`${id}-opcao-${p.id}`} type="button" role="option" tabIndex={-1}
                    aria-selected={String(value) === String(p.id)} disabled={!!motivo}
                    onMouseDown={(e) => e.preventDefault()} onClick={() => selecionar(p)}
                    onMouseEnter={() => { if (!motivo) setAtivo(String(p.id)); }}
                    className={`block w-full text-left px-3 py-2 border-b border-slate-200 last:border-0 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed ${destaque ? "bg-blue-50" : ""}`}>
                    <span className="block text-sm font-semibold break-words">{rotuloMaterial(p)}</span>
                    <span className="block text-xs text-slate-500 break-words">
                      {p.familia || "Sem família"} · {p.disponivel} disponíveis{!p.ativo ? " · Inativo" : ""}{motivo ? ` · ${motivo}` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
            {!encontrados.length && <p role="status" className="p-3 text-sm text-slate-500">Nenhum material encontrado.</p>}
            {encontrados.length > LIMITE && <p className="border-t border-slate-200 p-2 text-xs text-slate-500">Exibindo {LIMITE} de {encontrados.length} materiais. Refine a pesquisa.</p>}
          </div>
        )}
      </div>
      {selecionado && <p className="mt-1 text-xs text-slate-500 break-words">{selecionado.familia ? `${selecionado.familia} · ` : ""}{selecionado.disponivel} disponíveis · {selecionado.reservado} reservados</p>}
    </div>
  );
};

export default MaterialSearchSelect;
