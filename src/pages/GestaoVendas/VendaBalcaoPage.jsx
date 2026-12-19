import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLoading } from "../../contexts/LoadingContext";
import { useAlert } from "../../contexts/AlertContext";
import { buscarClientesBalcao, buscarEnderecoClienteBalcao, buscarProdutoAdmin, registrarVendaBalcao, urlImagemProduto } from "../../services/operacoesAdminService";
import { FORMAS_PAGAMENTO, criarRequisicaoDespesa } from "../../services/financeiroService";
import { moeda } from "../../services/estoqueService";
import { calcularValoresProduto } from "../../utils/precosVenda";

import { consultarFretePorCep, limparCep } from "../../services/freteService";

const enderecoInicial={cep:"",rua:"",numero:"",bairro:"",cidade:"",estado:"",complemento:"",codigo_ibge:""};
const camposEndereco=[["cep","CEP"],["rua","Rua"],["numero","Número"],["bairro","Bairro"],["complemento","Complemento"]];
const campo="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm";
const VendaBalcaoPage=()=>{
  const {id}=useParams(), navigate=useNavigate();
  const {withLoading}=useLoading(), {confirm,alert}=useAlert();
  const [produto,setProduto]=useState(null), [familia,setFamilia]=useState(null), [carregando,setCarregando]=useState(true);
  const [busca,setBusca]=useState(""), [clientes,setClientes]=useState([]), [cliente,setCliente]=useState(null), [nome,setNome]=useState("");
  const [quantidade,setQuantidade]=useState("1"), [forma,setForma]=useState("pix"), [referencia,setReferencia]=useState(""), [verificado,setVerificado]=useState(false);
  const [retirada,setRetirada]=useState(true), [endereco,setEndereco]=useState(enderecoInicial), [frete,setFrete]=useState(null);
  const [consultando,setConsultando]=useState(false), [carregandoEndereco,setCarregandoEndereco]=useState(false);
  const versaoEndereco=useRef(0);
  const [erro,setErro]=useState(""), [erroBusca,setErroBusca]=useState(""), [ocupado,setOcupado]=useState(false);
  const [pesquisando,setPesquisando]=useState(false), bloqueio=useRef(false), tentativa=useRef(null);
  const buscaVersao=useRef(0);
  useEffect(()=>{
    let ativo=true; setCarregando(true);setErro("");setProduto(null);
    withLoading(()=>buscarProdutoAdmin(id),"Consultando produto...").then(data=>{
      if (!ativo) return;
      if (!data?.produto) throw new Error("Produto não encontrado.");
      setProduto(data.produto);setFamilia(data.familia);
    }).catch(e=>{if(ativo)setErro(e.message);}).finally(()=>{if(ativo)setCarregando(false);});
    return ()=>{ativo=false;};
  },[id,withLoading]);
  const pesquisar=async()=>{
    const termo=busca.trim(); if(termo.length<2){setErroBusca("Digite pelo menos dois caracteres.");return;}
    const v=++buscaVersao.current;setPesquisando(true); setErroBusca("");setClientes([]);
    try { const c=await withLoading(()=>buscarClientesBalcao(termo),"Pesquisando clientes...");
      if(v===buscaVersao.current){setClientes(c);if(!c.length)setErroBusca("Nenhum cliente localizado. Digite o nome manualmente.");}
    } catch(e){if(v===buscaVersao.current)setErroBusca(e.message);}
    finally{if(v===buscaVersao.current)setPesquisando(false);}
  };
  const escolher=async c=>{
    const v=++versaoEndereco.current;
    setCliente(c);setNome(c.nome);setClientes([]);setBusca(c.nome);setErroBusca("");
    setEndereco(enderecoInicial);setFrete(null);setVerificado(false);setConsultando(false);setCarregandoEndereco(true);
    try{
      const e=await withLoading(()=>buscarEnderecoClienteBalcao(c.id),"Consultando endereço do cliente...");
      if(v===versaoEndereco.current)setEndereco(Object.fromEntries(Object.keys(enderecoInicial).map(k=>[k,String(e?.[k]??"")])));
    }catch(e){if(v===versaoEndereco.current)setErroBusca("Não foi possível obter o endereço. Digite manualmente.");}
    finally{if(v===versaoEndereco.current)setCarregandoEndereco(false);}
  };
  const editarEndereco=(k,v)=>{
    ++versaoEndereco.current;setCarregandoEndereco(false);setConsultando(false);
    setEndereco(a=>({...a,[k]:v,...(k==="cep"?{cidade:"",estado:"",codigo_ibge:""}:{})}));
    if(k==="cep"){setFrete(null);setVerificado(false);}
  };
  const consultar=async()=>{
    const cep=limparCep(endereco.cep);
    if(cep.length!==8){setErro("Informe um CEP válido.");return;}
    const v=++versaoEndereco.current;setConsultando(true);setFrete(null);setVerificado(false);setErro("");
    try{
      const f=await withLoading(()=>consultarFretePorCep(cep),"Consultando frete e previsão...");
      if(v!==versaoEndereco.current)return;
      if(f.tipo==="erro")throw new Error(f.mensagem);
      setFrete(f);setEndereco(a=>({...a,cep:f.cep,cidade:f.cidade,estado:f.uf,codigo_ibge:String(f.codigoIbge)}));
    }catch(e){if(v===versaoEndereco.current)setErro(e.message);}
    finally{if(v===versaoEndereco.current)setConsultando(false);}
  };
  const desvincular=()=>{
    ++versaoEndereco.current;setCarregandoEndereco(false);setConsultando(false);
    setCliente(null);setEndereco(enderecoInicial);setFrete(null);setVerificado(false);
  };
  const editarNome=e=>{const n=e.target.value;setNome(n);if(cliente && n.trim()!==cliente.nome.trim())desvincular();};
  const qtd=Number(quantidade);
  const valorUnitario=calcularValoresProduto(produto,forma,1);
  const valoresVenda=calcularValoresProduto(produto,forma,qtd);
  const preco=valorUnitario?.precoUnitario ?? 0;
  const total=valoresVenda?.subtotal ?? 0;
  const precosValidos=valoresVenda!==null && preco>0;
  const tipoFrete=retirada?"gratis":frete?(frete.freteGratis?"gratis":"cotacao"):null;
  const enderecoValido=retirada || (Boolean(frete)&&limparCep(endereco.cep)===frete.cep&&["cep","rua","numero","bairro","cidade","estado","codigo_ibge"].every(k=>endereco[k].trim()));
  const pronto=precosValidos&&enderecoValido&&!consultando&&!carregandoEndereco&&(!verificado||referencia.trim())&&tipoFrete;
  const mensagemStatus=tipoFrete==="cotacao"?"Aguardando cotação. A reserva de 48h começará após a cotação.":verificado?(retirada?"Pagamento recebido e retirada concluída.":"Pagamento recebido. Seguirá para separação e entrega."):"Aguardando pagamento: reserva de 48h. Entregue o produto somente após confirmar o recebimento.";
  const disponivel=produto?.active===true && familia?.ativo===true && Number(produto?.stock)>0;
  const salvar=async e=>{
    e.preventDefault(); if(bloqueio.current||!disponivel)return;
    if(!Number.isInteger(qtd)||qtd<1||qtd>Number(produto.stock)||nome.trim().length<2||!pronto){
      setErro("Confira a quantidade, o cliente, o endereço/frete e a referência do pagamento, se recebido.");return;
    }
    bloqueio.current=true;setOcupado(true);setErro("");
    try{
      if(!await confirm({titulo:"Registrar venda?",mensagem:`${nome.trim()} · ${qtd} × ${produto.name} · ${moeda(total)}. ${mensagemStatus}${verificado&&retirada?" Confirme somente se recebeu o valor integral e entregou fisicamente o produto.":""}`,textoConfirmar:"Confirmar venda",textoCancelar:"Voltar"}))return;
      // Se a conexão falhar, repetir os mesmos dados reutiliza a requisição.
      const dados={produto:produto.id,quantidade:qtd,clienteId:cliente?.id||null,nome:nome.trim(),forma,preco,referencia:verificado?referencia.trim():"",verificado,retirada,endereco:retirada?null:{...endereco,cep:limparCep(endereco.cep)},tipoFrete};
      const assinatura=JSON.stringify(dados);
      if(tentativa.current?.assinatura!==assinatura) tentativa.current={assinatura,id:criarRequisicaoDespesa()};
      const pedido=await withLoading(()=>registrarVendaBalcao({...dados,requisicao:tentativa.current.id}),"Registrando venda e atualizando estoque...");
      await alert({tipo:"sucesso",titulo:"Venda registrada",mensagem:`Pedido #${pedido}. ${mensagemStatus}`});
      navigate("/admin/vendas",{replace:true});
    }catch(e){setErro(e.message||"Não foi possível confirmar. Confira a lista de vendas antes de repetir.");}
    finally{bloqueio.current=false;setOcupado(false);}
  };
  if(carregando)return null;
  if(!produto)return <main className="p-6 text-center"><p role="alert" className="text-red-600">{erro}</p></main>;
  const imagem=urlImagemProduto(familia?.imagens_compartilhadas?familia.image:produto.image);
  return (
    <main className="max-w-4xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-bold">Registrar venda</h1>
      <div className="rounded-xl bg-white border border-slate-200 p-4 flex gap-4 items-center">
        {imagem&&<img src={imagem} alt={produto.name} className="w-24 aspect-square object-contain rounded-lg"/>}
        <div><p className="text-sm text-slate-500">{produto.sku} · {familia?.nome}</p><h2 className="font-bold text-lg">{produto.name}</h2><p className="font-bold">{valorUnitario && preco>0 ? moeda(preco) : "Preço indisponível"}{valorUnitario?.descontoPix>0&&<span className="ml-2 text-xs font-medium text-green-700">no Pix</span>}</p>{valorUnitario?.descontoPix>0&&<p className="text-xs text-slate-500 line-through">{moeda(valorUnitario.precoOriginal)}</p>}<p className="text-sm text-slate-500">{produto.stock} disponíveis</p></div>
      </div>
      {!disponivel&&<p role="alert" className="text-red-600">Produto indisponível para venda.</p>}
      <form onSubmit={salvar} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
        <fieldset disabled={ocupado||!disponivel||carregandoEndereco} className="space-y-4">
          <h2 className="font-semibold text-lg">Cliente</h2>
          <div className="flex items-end gap-2">
            <label className="flex-1 text-sm">Pesquisar cliente cadastrado
              <input className={campo} value={busca} maxLength={100} onChange={e=>{setBusca(e.target.value);setClientes([]);setErroBusca("");}} placeholder="Digite o nome" onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();pesquisar();}}}/>
            </label>
            <button type="button" className="rounded-lg bg-slate-950 text-white p-2.5" disabled={pesquisando||busca.trim().length<2} onClick={pesquisar}>Pesquisar</button>
          </div>
          {erroBusca&&<p className="text-sm text-slate-500">{erroBusca}</p>}
          {!!clientes.length&&<div className="border border-slate-300 rounded-lg max-h-48 overflow-y-auto">{clientes.map(c=>
            <button key={c.id} type="button" className="block w-full p-3 text-left hover:bg-[var(--hmo-hover)] border-b border-slate-200" onClick={()=>escolher(c)}>{c.nome}{c.telefone_final&&<span className="text-xs text-slate-500"> · final {c.telefone_final}</span>}</button>
          )}</div>}
          <label className="block text-sm">Nome do cliente *
            <input className={campo} value={nome} onChange={editarNome} required minLength={2} maxLength={150} placeholder="Selecione um cliente ou digite o nome"/>
          </label>
          <p className="text-xs text-slate-500">{cliente?"Cliente vinculado à conta cadastrada.":"Venda avulsa, sem vínculo com uma conta."}</p>
          {cliente&&<button type="button" className="underline text-sm" onClick={desvincular}>Desvincular conta</button>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-sm">Quantidade *<input className={campo} type="number" value={quantidade} min={1} max={produto.stock} step={1} required onChange={e=>{setQuantidade(e.target.value);setVerificado(false);}}/></label>
            <label className="text-sm">Forma de pagamento *<select className={campo} value={forma} onChange={e=>{setForma(e.target.value);setVerificado(false);}}>{Object.entries(FORMAS_PAGAMENTO).map(([id,t])=><option key={id} value={id}>{t}</option>)}</select></label>
          </div>
          <section className="border-t border-slate-200 pt-4 space-y-3">
            <h2 className="font-semibold text-lg">Entrega</h2>
            <label className="flex gap-2 items-center text-sm">
              <input type="checkbox" checked={retirada} onChange={e=>{setRetirada(e.target.checked);setVerificado(false);}}/>
              Entrega no balcão (retirada)
            </label>
            {!retirada&&<>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {camposEndereco.map(([k,t])=><label key={k} className="text-sm">{t}{k!=="complemento"&&" *"}
                  <input className={campo} maxLength={k==="cep"?9:250} value={endereco[k]} required={k!=="complemento"} onChange={e=>editarEndereco(k,e.target.value)}/>
                </label>)}
                <div className="flex items-end"><button type="button" onClick={consultar} disabled={consultando||limparCep(endereco.cep).length!==8} className="rounded-lg bg-slate-950 text-white px-4 py-2.5 w-full disabled:opacity-50">Consultar CEP e frete</button></div>
                <label className="text-sm">Cidade<input className={campo} value={endereco.cidade} readOnly/></label>
                <label className="text-sm">UF<input className={campo} value={endereco.estado} readOnly/></label>
              </div>
              {frete&&<p className="text-sm">{frete.mensagem}{frete.dataEntrega&&" · Previsão: "+frete.dataEntrega.split("-").reverse().join("/")}</p>}
            </>}
          </section>
          <section className="border-t border-slate-200 pt-4 space-y-3">
            <h2 className="font-semibold text-lg">Pagamento</h2>
            <label className="flex gap-2 items-center text-sm">
              <input type="checkbox" checked={verificado} disabled={!tipoFrete||tipoFrete==="cotacao"} onChange={e=>setVerificado(e.target.checked)}/>
              Pagamento integral recebido
            </label>
            {verificado&&<label className="block text-sm">Referência do recebimento *<input className={campo} value={referencia} required maxLength={150} onChange={e=>setReferencia(e.target.value)} placeholder="Comprovante ou número do recibo"/></label>}
            {verificado&&retirada&&<p className="text-sm">Confirme a venda apenas após entregar fisicamente a mercadoria.</p>}
            {tipoFrete==="cotacao"&&<p className="text-sm">Confirme o pagamento após definir o frete em Gestão de vendas.</p>}
            {valoresVenda?.descontoPix>0&&(
              <div className="space-y-1 border-t border-slate-200 pt-3 text-sm">
                <div className="flex justify-between gap-2"><span>Produtos (preço normal)</span><span>{moeda(valoresVenda.subtotalOriginal)}</span></div>
                <div className="flex justify-between gap-2 text-green-700"><span>Desconto no Pix</span><span>− {moeda(valoresVenda.descontoPix)}</span></div>
              </div>
            )}
            {!precosValidos&&<p role="alert" className="text-sm text-red-600">Confira o preço e a quantidade.</p>}
            <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold"><span>{tipoFrete==="gratis"?"Total":"Subtotal (sem frete)"}</span><span>{precosValidos?moeda(total):"—"}</span></div>
            {tipoFrete&&<p className="text-sm text-slate-500">{mensagemStatus}</p>}
          </section>
        </fieldset>
        {erro&&<p role="alert" className="text-sm text-red-600">{erro}</p>}
        <div className="flex gap-2 justify-end"><button type="button" className="rounded-lg border border-slate-300 px-4 py-2" disabled={ocupado} onClick={()=>navigate("/")}>Voltar</button><button type="submit" disabled={ocupado||!disponivel||!pronto} className="rounded-lg bg-green-700 text-white px-4 py-2 disabled:opacity-50">Confirmar venda</button></div>
      </form>
    </main>
  );
};
export default VendaBalcaoPage;
