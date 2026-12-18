import { useState } from "react";
import { dataBR, moeda, TIPOS_ESTOQUE } from "../../../services/estoqueService";

const EstoqueHistorico = ({ documentos }) => {
  const [filtro,setFiltro] = useState("todos");
  const [busca,setBusca] = useState("");
  const termo = busca.toLowerCase().trim();
  const lista = documentos.filter((d) =>
    (filtro==="todos" || d.tipo===filtro) &&
    (!termo || [d.id,d.numero_nf,d.fornecedor_nome,d.pedido_id,d.motivo,...(d.itens||[]).map((i)=>`${i.sku} ${i.nome}`)]
      .some((valor)=>String(valor??"").toLowerCase().includes(termo))));
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input value={busca} onChange={(e)=>setBusca(e.target.value)} placeholder="Buscar NF, SKU ou pedido"
          aria-label="Buscar documentos" className="flex-1 rounded-lg border border-slate-300 bg-white p-2"/>
        <select value={filtro} onChange={(e)=>setFiltro(e.target.value)} aria-label="Tipo de movimento"
          className="rounded-lg border border-slate-300 bg-white p-2">
          <option value="todos">Todos os movimentos</option>
          {Object.entries(TIPOS_ESTOQUE).map(([id,nome])=><option key={id} value={id}>{nome}</option>)}
        </select>
      </div>
      {!lista.length && <p className="text-sm text-slate-500">Nenhum documento encontrado.</p>}
      {lista.map((d)=>{
        const linhas=d.itens||[];
        const total=linhas.reduce((a,i)=>a+Number(i.valor_conhecido||0),0);
        const incompleto=linhas.some((i)=>Number(i.quantidade_sem_custo)>0);
        return (
          <details key={d.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <summary className="cursor-pointer">
              <span className="font-semibold">{TIPOS_ESTOQUE[d.tipo]||d.tipo} · Doc. #{d.id}</span>
              <span className="ml-2 text-sm text-slate-500">{dataBR(d.data_movimento)}</span>
              {d.numero_nf && <span className="ml-2 text-sm">NF {d.numero_nf}/{d.serie_nf}</span>}
              {d.pedido_id && <span className="ml-2 text-sm">Pedido #{d.pedido_id}</span>}
              {d.ambiente==="simulado" && <span className="ml-2 text-xs text-amber-700">Registro anterior · fora do financeiro</span>}
              <div className="flex justify-between gap-2 mt-1 text-sm">
                <span>{d.fornecedor_nome||d.motivo||d.operador_nome}</span>
                <span className="font-semibold">{moeda(total)}{incompleto?" (parcial)":""}</span>
              </div>
            </summary>
            <div className="mt-3 space-y-2 text-sm border-t border-slate-200 pt-3">
              <p>Responsável: {d.operador_nome||"Sistema"} · Registro: {new Date(d.criado_em).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})}</p>
              {d.numero_nf && <p>Fornecedor: {d.fornecedor_nome} · {d.fornecedor_doc} · Emissão: {dataBR(d.data_nf)}</p>}
              {d.chave_nfe && <p className="break-all">Chave: {d.chave_nfe}</p>}
              {d.condicao_pagamento && <p>Condição: {{a_vista:"À vista",a_prazo:"A prazo",nao_informado:"Não informado"}[d.condicao_pagamento]}</p>}
              {d.vencimento && <p>Vencimento: {dataBR(d.vencimento)}</p>}
              {d.motivo && <p>Motivo: {d.motivo}</p>}
              {d.observacao && <p className="break-words">Observações: {d.observacao}</p>}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr>{["Material","Qtd.","Movimento","Saldo anterior → final","Custo total"].map((n)=><th key={n} className="p-2 whitespace-nowrap">{n}</th>)}</tr></thead>
                  <tbody className="divide-y divide-slate-200">
                    {linhas.map((i)=><tr key={i.id}>
                      <td className="p-2"><strong>{i.sku}</strong><p className="text-xs text-slate-500">{i.nome}</p></td>
                      <td className="p-2">{i.quantidade}</td>
                      <td className="p-2 whitespace-nowrap">{Number(i.variacao_disponivel)>0?"+":""}{i.variacao_disponivel}</td>
                      <td className="p-2 whitespace-nowrap">{i.saldo_anterior} → {i.saldo_posterior}</td>
                      <td className="p-2 whitespace-nowrap">{i.valor_total==null?"Sem custo completo":moeda(i.valor_total)}</td>
                    </tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          </details>
        );
      })}
      <p className="text-xs text-slate-500">Exibindo até os 100 documentos mais recentes.</p>
    </section>
  );
};

export default EstoqueHistorico;
