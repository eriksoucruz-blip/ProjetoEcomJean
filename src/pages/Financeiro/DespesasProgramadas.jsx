import { useRef, useState } from "react";
import { useLoading } from "../../contexts/LoadingContext";
import { useAlert } from "../../contexts/AlertContext";
import { confirmarDespesaProgramada, dataLocal } from "../../services/financeiroService";
import { dataBR, moeda } from "../../services/estoqueService";

const DespesasProgramadas = ({ contas, onAtualizar, permitido }) => {
  const { confirm } = useAlert();
  const { withLoading } = useLoading();
  const [datas, setDatas] = useState({});
  const [ocupado, setOcupado] = useState(null);
  const [erro, setErro] = useState("");
  const bloqueio = useRef(false);
  const hoje = dataLocal();

  const confirmar = async (conta) => {
    if (bloqueio.current || !permitido) return;
    const data = datas[conta.id] ?? hoje;
    if (!data || data > hoje) { setErro("Informe uma data de pagamento válida."); return; }
    bloqueio.current = true; setOcupado(conta.id); setErro("");
    try {
      if (!await confirm({titulo:"Confirmar pagamento da NF?",mensagem:`${conta.descricao} · ${moeda(conta.valor)} · pago em ${dataBR(data)}. Confirme somente se o fornecedor já recebeu.`,textoConfirmar:"Confirmar pagamento",textoCancelar:"Voltar"})) return;
      await withLoading(() => confirmarDespesaProgramada(conta.id, data), "Confirmando pagamento...");
      onAtualizar();
    } catch (error) { setErro(error.message || "Não foi possível confirmar."); }
    finally { bloqueio.current=false; setOcupado(null); }
  };

  return (
    <section className="rounded-xl bg-white border border-slate-200 p-4 mb-6 space-y-3">
      <div className="flex flex-wrap justify-between gap-2 items-center">
        <h2 className="text-lg font-bold">Contas a pagar</h2>
        <p className="font-bold text-amber-700">{moeda(contas.reduce((t,c)=>t+Number(c.valor),0))}</p>
      </div>
      <p className="text-xs text-slate-500">As despesas programadas entram automaticamente no extrato na data prevista. O caixa só considera os pagamentos confirmados.</p>
      {!contas.length && <p className="text-sm text-slate-500">Nenhuma conta em aberto.</p>}
      {contas.map((c)=><div key={c.id} className="rounded-lg border border-slate-200 p-3 flex flex-wrap justify-between gap-3 items-center">
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{c.descricao}</p>
          <p className="text-xs text-slate-500">Vencimento: {dataBR(c.data)} · <span className={c.data<=hoje?"text-amber-700":""}>{c.data<hoje?"Vencida":c.data===hoje?"Vence hoje":"Programada"}</span></p>
          <p className="font-semibold">{moeda(c.valor)}</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs">Data efetiva do pagamento
            <input type="date" className="block mt-1 border border-slate-300 rounded-lg p-2" max={hoje} value={datas[c.id]??hoje}
              disabled={!permitido||ocupado!==null} onChange={e=>setDatas(a=>({...a,[c.id]:e.target.value}))}/>
          </label>
          <button type="button" disabled={!permitido||ocupado!==null} onClick={()=>confirmar(c)} className="rounded-lg bg-green-700 text-white p-2 text-sm disabled:opacity-50">{ocupado===c.id?"Confirmando...":"Confirmar pago"}</button>
        </div>
      </div>)}
      {erro && <p role="alert" className="text-red-600 text-sm">{erro}</p>}
    </section>
  );
};
export default DespesasProgramadas;
