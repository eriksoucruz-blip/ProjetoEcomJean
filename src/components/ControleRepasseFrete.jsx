import { useEffect, useRef, useState } from "react";
import { useLoading } from "../contexts/LoadingContext";
import { criarRequisicaoDespesa, dataLocal, FORMAS_PAGAMENTO } from "../services/financeiroService";
import { confirmarRepasseFrete } from "../services/freteFinanceiroService";

const moeda = (valor) =>
  Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (valor) => valor ? String(valor).slice(0, 10).split("-").reverse().join("/") : "—";

const ControleRepasseFrete = ({ controle, onAtualizar, permitido = true }) => {
  const { withLoading } = useLoading();
  const [aberto, setAberto] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState("");
  const [dados, setDados] = useState(null);
  const requisicaoRef = useRef(null);
  const bloqueioRef = useRef(false);

  const pendente = Number(controle.pendente);
  const cobrado = Number(controle.valor_cobrado);
  const historico = Array.isArray(controle.historico) ? controle.historico : [];
  const concluido = ["repassado", "custo_lancado"].includes(controle.status);
  const dataMinima = controle.ultimo_pagamento || controle.data_recebimento;

  // Um repasse parcial confirmado permite abrir um novo formulário com o saldo atualizado.
  useEffect(() => {
    setSalvo(false);
  }, [controle.valor_pago]);

  const abrir = () => {
    if (!permitido || concluido || salvo || bloqueioRef.current) return;
    requisicaoRef.current = criarRequisicaoDespesa();
    setDados({
      data: dataLocal(),
      valor: pendente > 0 ? pendente.toFixed(2) : "",
      transportadora: "",
      formaPagamento: "pix",
      referencia: "",
      observacao: "",
      verificado: false,
    });
    setErro("");
    setAberto(true);
  };

  const alterar = (campo, valor) => {
    setDados((anterior) => ({ ...anterior, [campo]: valor }));
    setErro("");
  };

  const salvar = async (event) => {
    event.preventDefault();
    if (!permitido || concluido || bloqueioRef.current || salvo) return;
    const valor = Number(dados.valor);
    if (!Number.isFinite(valor) || valor <= 0 || valor > 999999999999.99
      || !/^\d+(\.\d{1,2})?$/.test(String(dados.valor))
      || !dados.data || dados.data < dataMinima || dados.data > dataLocal()
      || dados.transportadora.trim().length < 2 || !dados.referencia.trim()
      || !dados.verificado) {
      setErro("Confira todos os campos e confirme o comprovante.");
      return;
    }

    bloqueioRef.current = true;
    setProcessando(true);
    setErro("");
    try {
      await withLoading(
        () => confirmarRepasseFrete(controle.pedido_id, requisicaoRef.current, { ...dados, valor }),
        "Registrando pagamento do frete...",
      );
      setSalvo(true);
      setAberto(false);
      try {
        await onAtualizar?.();
      } catch {
        setErro("Repasse registrado. Atualize a tela para consultar o novo saldo.");
      }
    } catch (error) {
      setErro(error.message || "Não foi possível confirmar o repasse.");
    } finally {
      bloqueioRef.current = false;
      setProcessando(false);
    }
  };

  const status = {
    pendente: "Aguardando repasse",
    diferenca_pendente: "Saldo a conciliar / repassar",
    repassado: "Repasse concluído",
    sem_custo: "Frete grátis (sem desembolso registrado)",
    custo_lancado: "Custo de entrega registrado",
  }[controle.status] || "Consultar";

  const valorDigitado = Number(dados?.valor || 0);
  const restante = Math.max(0, Math.round((pendente - valorDigitado) * 100) / 100);
  const custoAdicional = Math.max(0, Math.round((valorDigitado - pendente) * 100) / 100);

  return (
    <section className="border border-slate-200 rounded-lg p-3 space-y-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">Controle do frete · Pedido #{controle.pedido_id}</p>
          <p className={concluido ? "text-green-700" : "text-amber-700"}>{status}</p>
        </div>
        {pendente > 0 && <span className="font-semibold text-amber-700">{moeda(pendente)} em aberto</span>}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <div><p className="text-slate-500">Cobrado do cliente</p><strong>{moeda(cobrado)}</strong></div>
        <div><p className="text-slate-500">Pago à transportadora</p><strong>{moeda(controle.valor_pago)}</strong></div>
        <div><p className="text-slate-500">Custo da HMO</p><strong>{moeda(controle.valor_despesa)}</strong></div>
      </div>

      {historico.length > 0 && (
        <details>
          <summary className="cursor-pointer font-medium">Histórico de pagamentos ({historico.length})</summary>
          <div className="mt-2 divide-y divide-slate-200">
            {historico.map((item) => (
              <div key={item.id} className="py-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <span>{dataBR(item.data)} · {item.transportadora}</span>
                  <strong>{moeda(item.valor)}</strong>
                </div>
                <p className="text-slate-500 break-words">
                  {FORMAS_PAGAMENTO[item.forma_pagamento] || item.forma_pagamento} · Ref.: {item.referencia}
                </p>
              </div>
            ))}
          </div>
        </details>
      )}

      {!aberto && !concluido && (
        <button type="button" onClick={abrir} disabled={!permitido || salvo}
          className="border border-amber-500 text-amber-700 rounded-lg px-4 py-2 font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
          {salvo ? "Registrado · atualizando..." : cobrado === 0 ? "Registrar custo de entrega" : "Confirmar repasse do frete"}
        </button>
      )}
      {aberto && dados && (
        <form onSubmit={salvar} className="space-y-3 border-t border-slate-200 pt-3">
          <p className="font-semibold">Registrar pagamento efetuado</p>
          <fieldset disabled={processando} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              Data do pagamento *
              <input type="date" required min={dataMinima} max={dataLocal()} value={dados.data}
                onChange={(e) => alterar("data",e.target.value)}
                className="block w-full mt-1 rounded-lg border border-slate-300 bg-white p-2" />
            </label>
            <label className="block">
              Valor pago (R$) *
              <input type="number" required min="0.01" step="0.01" max="999999999999.99" value={dados.valor}
                onChange={(e) => alterar("valor",e.target.value)}
                className="block w-full mt-1 rounded-lg border border-slate-300 bg-white p-2" />
            </label>
            <label className="block">
              Transportadora / prestador *
              <input required minLength={2} maxLength={150} value={dados.transportadora}
                onChange={(e) => alterar("transportadora",e.target.value)}
                className="block w-full mt-1 rounded-lg border border-slate-300 bg-white p-2" />
            </label>
            <label className="block">
              Forma de pagamento *
              <select value={dados.formaPagamento} onChange={(e) => alterar("formaPagamento",e.target.value)}
                className="block w-full mt-1 rounded-lg border border-slate-300 bg-white p-2">
                {Object.entries(FORMAS_PAGAMENTO).map(([codigo,nome]) => (
                  <option key={codigo} value={codigo}>{nome}</option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              Referência do comprovante *
              <input required maxLength={150} value={dados.referencia}
                onChange={(e) => alterar("referencia",e.target.value)}
                className="block w-full mt-1 rounded-lg border border-slate-300 bg-white p-2" />
            </label>
            <label className="block sm:col-span-2">
              Observação
              <textarea rows={2} maxLength={500} value={dados.observacao}
                onChange={(e) => alterar("observacao",e.target.value)}
                className="block w-full mt-1 rounded-lg border border-slate-300 bg-white p-2" />
            </label>
            <label className="flex gap-2 items-start sm:col-span-2">
              <input type="checkbox" required checked={dados.verificado}
                onChange={(e) => alterar("verificado",e.target.checked)} className="mt-1" />
              <span>Conferi o pagamento efetuado e confirmo que esse valor ainda não foi lançado como despesa.</span>
            </label>
          </fieldset>

          {valorDigitado > 0 && (
            <div className="rounded-lg bg-slate-100 p-3 space-y-1">
              <p>Repasse de terceiros: <strong>{moeda(Math.min(pendente, valorDigitado))}</strong></p>
              <p>Custo adicional da HMO: <strong>{moeda(custoAdicional)}</strong></p>
              <p>Saldo que continuará em aberto: <strong>{moeda(restante)}</strong></p>
            </div>
          )}
          <div className="flex justify-end gap-2 flex-wrap">
            <button type="button" disabled={processando} onClick={() => setAberto(false)}
              className="border border-slate-300 rounded-lg px-4 py-2 cursor-pointer disabled:opacity-50">Voltar</button>
            <button type="submit" disabled={processando || !permitido}
              className="bg-green-700 text-white hover:bg-green-800 rounded-lg px-4 py-2 font-semibold cursor-pointer disabled:opacity-50">
              {processando ? "Registrando..." : "Confirmar pagamento"}
            </button>
          </div>
        </form>
      )}
      {erro && <p role="alert" className="text-red-600">{erro}</p>}
    </section>
  );
};

export default ControleRepasseFrete;
