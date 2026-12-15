import { useState } from "react";
import { STATUS_PEDIDO, cotarFretePedido, confirmarSeparacaoPedido } from "../services/pedidosService";

const moeda = (n) => n == null ? "A definir" : Number(n).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const dataBR = (d) => d ? d.slice(0,10).split("-").reverse().join("/") : "A definir";

const PedidoCard = ({ pedido, administrativo=false, onAtualizar }) => {
  const [frete,setFrete]=useState(pedido.frete ?? "");
  const [previsao,setPrevisao]=useState(pedido.previsao_entrega ?? "");
  const [ocupado,setOcupado]=useState(false);
  const [erro,setErro]=useState("");
  const cotar=administrativo && pedido.status==="aguardando_cotacao";
  const separar=administrativo && pedido.status==="pagamento_confirmado";
  const hoje=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());

  const salvar=async(e)=>{
    e.preventDefault();
    if(ocupado) return;
    setOcupado(true); setErro("");
    try {
      if(cotar){
        if(frete===""||!Number.isFinite(Number(frete))||Number(frete)<0) throw new Error("Informe o valor do frete.");
        await cotarFretePedido(pedido.id,Number(frete),previsao);
      } else if(separar) await confirmarSeparacaoPedido(pedido.id,previsao);
      await onAtualizar?.();
    } catch(e){setErro(e.message || "Falha ao atualizar pedido.");}
    finally{setOcupado(false);}
  };

  return <article className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 space-y-3">
    <div className="flex flex-wrap justify-between items-start gap-2">
      <div><h2 className="text-lg font-bold text-slate-900">Pedido #{pedido.id}</h2>
        <p className="text-sm text-slate-500">{new Date(pedido.criado_em).toLocaleString("pt-BR")}{administrativo ? ` · ${pedido.cliente_nome}` : ""}</p>
      </div>
      <span className="text-sm font-semibold text-amber-700">{STATUS_PEDIDO[pedido.status] || pedido.status}</span>
    </div>
    <div className="border-t border-slate-200 pt-2 space-y-2">
      {(pedido.pedidos_itens || []).map(i=><div key={i.id} className="flex justify-between gap-3 text-sm">
        <div><p className="font-medium">{i.nome}</p><p className="text-slate-500">{i.sku} · {i.quantidade} un. × {moeda(i.preco_unitario)}</p></div>
        <span className="font-medium">{moeda(i.total)}</span>
      </div>)}
    </div>
    <div className="border-t border-slate-200 pt-2 text-sm space-y-1">
      <p>Destino: {pedido.endereco?.cidade} - {pedido.endereco?.estado} · CEP {pedido.endereco?.cep}</p>
      {administrativo && <p>{pedido.endereco?.rua}, {pedido.endereco?.numero} · {pedido.endereco?.bairro} {pedido.endereco?.complemento}</p>}
      <p>Subtotal: {moeda(pedido.subtotal)}</p>
      <p>Frete: {pedido.frete == null ? "A cotar" : Number(pedido.frete)===0 ? "Grátis" : moeda(pedido.frete)}</p>
      <p>Previsão de entrega: {dataBR(pedido.previsao_entrega)}</p>
      <p className="text-lg font-bold text-green-700">Total: {moeda(pedido.total)}</p>
    </div>
    {!administrativo && pedido.status==="aguardando_cotacao" && <p className="text-sm text-amber-700">Aguarde o vendedor informar o frete e a previsão de entrega.</p>}
    {!administrativo && pedido.status==="aguardando_pagamento" && <div className="space-y-2">
      <p className="text-sm">Pagamento ainda não recebido. Integração Mercado Pago pendente.</p>
      <button type="button" disabled className="bg-blue-600 text-white px-4 py-2 rounded-lg opacity-50 cursor-not-allowed">Pagar pedido</button>
    </div>}
    {(cotar||separar) && <form onSubmit={salvar} className="border-t border-slate-200 pt-3 space-y-3">
      {cotar && <label className="block text-sm">Valor do frete (R$)<input type="number" min="0" step="0.01" required value={frete} onChange={e=>setFrete(e.target.value)} className="block w-full border border-slate-300 rounded-lg p-2 mt-1"/></label>}
      <label className="block text-sm">Previsão de entrega<input type="date" min={hoje} required value={previsao} onChange={e=>setPrevisao(e.target.value)} className="block w-full border border-slate-300 rounded-lg p-2 mt-1"/></label>
      {erro && <p role="alert" className="text-red-600 text-sm">{erro}</p>}
      <button type="submit" disabled={ocupado} className="bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50">{ocupado?"Salvando...":cotar?"Enviar cotação ao cliente":"Confirmar separação"}</button>
    </form>}
  </article>;
};
export default PedidoCard;
