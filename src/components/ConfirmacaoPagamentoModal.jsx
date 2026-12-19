import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FORMAS_PAGAMENTO, obterConfiguracaoPagamentos } from "../services/financeiroService";

const moeda = (valor) =>
  Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const ConfirmacaoPagamentoModal = ({ pedido, onFechar, onConfirmar }) => {
  const [config, setConfig] = useState(null);
  const [erroConfig, setErroConfig] = useState("");
  const origem = "manual";
  const [formaPagamento, setFormaPagamento] = useState(
    FORMAS_PAGAMENTO[pedido.forma_pagamento] ? pedido.forma_pagamento : "pix",
  );
  const [observacao, setObservacao] = useState("");
  const [referencia, setReferencia] = useState("");
  const [verificado, setVerificado] = useState(false);
  const [erro, setErro] = useState("");
  const [processando, setProcessando] = useState(false);
  const dialogRef = useRef(null);
  const bloqueioRef = useRef(false);

  useEffect(() => {
    let ativo = true;
    obterConfiguracaoPagamentos().then((dados) => {
      if (!ativo) return;
      setConfig(dados);
    }).catch((error) => {
      if (ativo) setErroConfig(error.message || "Configuração indisponível.");
    });
    return () => { ativo = false; };
  }, []);

  useEffect(() => {
    const anterior = document.body.style.overflow;
    const foco = document.activeElement;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    const teclado = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (!bloqueioRef.current) onFechar();
        return;
      }
      if (e.key !== "Tab") return;
      const controles = Array.from(dialogRef.current?.querySelectorAll(
        "button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])",
      ) || []);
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
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener("keydown", teclado);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener("keydown", teclado);
      foco?.focus?.();
    };
  }, [onFechar]);

  // Preços congelados no item; pedidos anteriores sem snapshots mantêm a regra anterior.
  const temDescontoDisponivel = (pedido.pedidos_itens || []).some(
    (item) => item.preco_unitario_original != null &&
      item.preco_unitario_pix != null &&
      Number(item.preco_unitario_pix) < Number(item.preco_unitario_original),
  );
  const alterariaPreco = (forma) =>
    temDescontoDisponivel && ((forma === "pix") !== (pedido.forma_pagamento === "pix"));

  const real = true;
  const habilitado = Boolean(config && config.manual_real_habilitado);
  const reservaValida = pedido.estoque_reservado === true &&
    !pedido.estoque_liberado_em && Boolean(pedido.reserva_expira_em) &&
    new Date(pedido.reserva_expira_em).getTime() > Date.now();

  const salvar = async (e) => {
    e.preventDefault();
    if (bloqueioRef.current || !habilitado) return;
    if (alterariaPreco(formaPagamento)) {
      setErro("A troca altera o desconto Pix. Cancele e refaça o pedido com o valor correto.");
      return;
    }
    if (!reservaValida || new Date(pedido.reserva_expira_em).getTime() <= Date.now()) {
      setErro("A reserva expirou. Atualize a lista e revise o pedido.");
      return;
    }
    if (real && (!verificado || !referencia.trim())) {
      setErro("Confirme a conferência do valor e informe a referência de recebimento.");
      return;
    }
    bloqueioRef.current = true;
    setProcessando(true);
    setErro("");
    try {
      await onConfirmar({ origem, formaPagamento, observacao, referencia, verificado });
    } catch (error) {
      setErro(error.message || "Não foi possível confirmar. Confira o status antes de tentar novamente.");
      bloqueioRef.current = false;
      setProcessando(false);
    }
  };

  const inputClass = "mt-2 block w-full rounded-lg border border-slate-500 bg-[#242424] p-3 text-white";

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !bloqueioRef.current) onFechar(); }}>
      <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-busy={processando}
        aria-labelledby={`pagamento-titulo-${pedido.id}`}
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#292929] p-5 sm:p-6 text-white shadow-2xl">
        <h3 id={`pagamento-titulo-${pedido.id}`} className="text-xl font-bold">
          Confirmar pagamento · Pedido #{pedido.id}
        </h3>
        <p className="mt-2 text-2xl font-bold text-green-300">{moeda(pedido.total)}</p>
        <p className="text-sm text-slate-300">Valor integral do pedido, incluindo frete.</p>

        {!config && !erroConfig && <p role="status" className="mt-4 text-sm">Carregando configuração...</p>}
        {erroConfig && <p role="alert" className="mt-4 text-sm text-red-300">{erroConfig}</p>}

        <form onSubmit={salvar} className="mt-5 space-y-4">
          <label className="block text-sm font-medium">
            Forma efetiva de pagamento
            <select value={formaPagamento} disabled={processando || !config}
              onChange={(e) => {
                setFormaPagamento(e.target.value);
                setVerificado(false);
                setReferencia("");
              }} className={inputClass}>
              {Object.entries(FORMAS_PAGAMENTO).map(([codigo, nome]) => (
                <option key={codigo} value={codigo} disabled={alterariaPreco(codigo)}>{nome}</option>
              ))}
            </select>
          </label>
          {temDescontoDisponivel && (
            <p className="text-xs text-amber-300">
              A troca entre Pix e outra forma de pagamento altera o valor do pedido.
              Para trocar, cancele e refaça com o valor correto.
            </p>
          )}

              <p className="rounded-lg border border-amber-500/50 p-3 text-sm text-amber-300">
                Apenas confirme após verificar o recebimento integral. Este botão não realiza uma cobrança.
              </p>
              <label className="block text-sm font-medium">
                Referência do recebimento *
                <input value={referencia} onChange={(e) => setReferencia(e.target.value)} className={inputClass}
                  maxLength={150} required disabled={processando || !habilitado} placeholder="Identificador do comprovante" />
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={verificado} disabled={processando || !habilitado}
                  onChange={(e) => setVerificado(e.target.checked)} />
                Conferi o recebimento integral fora do sistema.
              </label>
          <label className="block text-sm font-medium">
            Observações (opcional)
            <textarea value={observacao} onChange={(e) => setObservacao(e.target.value)} className={inputClass}
              maxLength={500} rows={3} disabled={processando || !habilitado}
              placeholder="Não informe senhas, dados de cartão ou documentos." />
          </label>
          {!reservaValida && <p role="alert" className="text-sm text-red-300">Reserva indisponível ou expirada.</p>}
          {erro && <p role="alert" className="text-sm text-red-300">{erro}</p>}
          {processando && <p role="status" className="text-sm text-slate-300">Registrando pagamento...</p>}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" disabled={processando} onClick={onFechar}
              className="rounded-lg border border-slate-500 px-5 py-2.5 disabled:opacity-50">Voltar</button>
            <button type="submit" disabled={processando || !habilitado || !reservaValida || alterariaPreco(formaPagamento) || (real && (!verificado || !referencia.trim()))}
              className="rounded-lg bg-[#d7b77a] px-5 py-2.5 font-semibold text-[#29251d] disabled:opacity-50">
              {processando ? "Processando..." : "Confirmar pagamento"}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
};

export default ConfirmacaoPagamentoModal;
