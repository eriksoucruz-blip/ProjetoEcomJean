import { useCallback, useEffect, useRef, useState } from "react";
import { useAuthContext } from "../contexts/AuthContext";
import { listarPedidos, STATUS_PEDIDO } from "../services/pedidosService";
import PedidoCard from "./PedidoCard";

const ListaPedidos=({administrativo=false})=>{
  const {usuario,loadingAuth}=useAuthContext();
  const id=usuario?.id;
  const [estado,setEstado]=useState({id:null,pedidos:[],carregando:true,erro:""});
  const [filtro,setFiltro]=useState("todos");
  const versao=useRef(0);
  const atualizar=useCallback(async()=>{
    if(!id) return;
    const v=++versao.current;
    setEstado(s=>({id,pedidos:s.id===id?s.pedidos:[],carregando:true,erro:""}));
    try{
      const pedidos=await listarPedidos(administrativo?null:id);
      if(v===versao.current)setEstado({id,pedidos,carregando:false,erro:""});
    }catch(e){if(v===versao.current)setEstado(s=>({...s,carregando:false,erro:e.message||"Não foi possível consultar pedidos."}));}
  },[id,administrativo]);
  useEffect(()=>{
    if(!loadingAuth&&id)atualizar();
    const voltar=()=>{if(document.visibilityState==="visible"&&!loadingAuth&&id)atualizar();};
    document.addEventListener("visibilitychange",voltar);
    return()=>{versao.current++;document.removeEventListener("visibilitychange",voltar);};
  },[atualizar,id,loadingAuth]);
  const pedidos=estado.id===id?estado.pedidos:[];
  const lista=pedidos.filter(p=>filtro==="todos"||p.status===filtro);
  return <main className="min-h-screen bg-slate-50 px-4 py-6">
    <section className="max-w-6xl mx-auto space-y-4">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <div><h1 className="text-2xl font-bold text-slate-900">{administrativo?"Gestão de vendas":"Minhas compras"}</h1>
        <p className="text-sm text-slate-500">Acompanhe seus pedidos, pagamentos e entregas.</p></div>
        <button type="button" onClick={atualizar} disabled={estado.carregando} className="bg-slate-950 text-white rounded-lg px-4 py-2 disabled:opacity-50">Atualizar</button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[["Pedidos",pedidos.length],["A cotar",pedidos.filter(p=>p.status==="aguardando_cotacao").length],["A pagar",pedidos.filter(p=>p.status==="aguardando_pagamento").length],["Entregues",pedidos.filter(p=>p.status==="entregue").length]].map(([t,v])=><div key={t} className="bg-white border border-slate-200 rounded-lg p-3"><p className="text-sm text-slate-500">{t}</p><p className="text-xl font-bold">{v}</p></div>)}
      </div>
      <label className="block text-sm">Status<select value={filtro} onChange={e=>setFiltro(e.target.value)} className="block border border-slate-300 rounded-lg p-2 mt-1 w-full sm:w-auto"><option value="todos">Todos</option>{Object.entries(STATUS_PEDIDO).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
      {estado.erro&&estado.id===id&&<p role="alert" className="text-red-600">{estado.erro}</p>}
      {(loadingAuth||estado.id!==id||estado.carregando)&&<p role="status">Carregando pedidos...</p>}
      {!estado.carregando&&estado.id===id&&!estado.erro&&!lista.length&&<p className="text-slate-500">Nenhum pedido encontrado.</p>}
      {lista.map(p=><PedidoCard key={`${p.id}-${p.atualizado_em}`} pedido={p} administrativo={administrativo} onAtualizar={atualizar}/>)}
      <p className="text-xs text-slate-500">Exibindo até os 100 pedidos mais recentes.</p>
    </section>
  </main>;
};
export default ListaPedidos;
