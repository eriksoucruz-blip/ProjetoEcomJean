import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useLoading } from "../../../contexts/LoadingContext";
import { useAlert } from "../../../contexts/AlertContext";
import { buscarProdutoAdmin, editarProdutoAdmin, urlImagemProduto, validarImagemProduto } from "../../../services/operacoesAdminService";

const campo="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm";
const campos=["name","description","price","gender","color","caseMaterial","strapMaterial","material","banho","tamanho","active"];
const montarDados=p=>Object.fromEntries(campos.map(k=>[k,k==="active"?p[k]===true:String(p[k]??"")]));
const EditarProdutoPage=()=>{
  const {id}=useParams(),navigate=useNavigate();
  const {withLoading}=useLoading(),{confirm,alert}=useAlert();
  const [produto,setProduto]=useState(null),[familia,setFamilia]=useState(null),[dados,setDados]=useState(null);
  const [carregando,setCarregando]=useState(true),[ocupado,setOcupado]=useState(false),[erro,setErro]=useState("");
  const [capaNova,setCapaNova]=useState(null),[preview,setPreview]=useState(""),[galeria,setGaleria]=useState([]),[extras,setExtras]=useState([]);
  const [revisao,setRevisao]=useState(0);
  const travado=useRef(false);
  useEffect(()=>{
    let ativo=true;setCarregando(true);setErro("");setDados(null);
    withLoading(()=>buscarProdutoAdmin(id),"Carregando cadastro do produto...").then(r=>{
      if(!ativo)return;
      if(!r?.produto||!r?.familia)throw new Error("Produto ou família não encontrada.");
      setProduto(r.produto);setFamilia(r.familia);setDados(montarDados(r.produto));setGaleria(r.produto.images||[]);setCapaNova(null);setExtras([]);
    }).catch(e=>{if(ativo)setErro(e.message);}).finally(()=>{if(ativo)setCarregando(false);});
    return()=>{ativo=false;};
  },[id,revisao,withLoading]);
  useEffect(()=>{
    if(!capaNova){setPreview("");return;}
    const url=URL.createObjectURL(capaNova);setPreview(url);return()=>URL.revokeObjectURL(url);
  },[capaNova]);
  const mudar=e=>{const {name,value,checked,type}=e.target;setDados(a=>({...a,[name]:type==="checkbox"?checked:value}));};
  const escolherCapa=e=>{try{const arq=e.target.files?.[0];if(arq){validarImagemProduto(arq);setCapaNova(arq);setErro("");}}catch(e){setErro(e.message);}};
  const escolherExtras=e=>{try{const arqs=Array.from(e.target.files||[]);arqs.forEach(validarImagemProduto);
    if(galeria.length+extras.length+arqs.length>50)throw new Error("Limite de 50 imagens adicionais.");
    setExtras(a=>[...a,...arqs]);setErro("");
  }catch(e){setErro(e.message);}finally{e.target.value="";}};
  const salvar=async e=>{
    e.preventDefault();if(travado.current)return;
    if(!dados.name.trim()||!/^\d+(\.\d{1,2})?$/.test(dados.price)||Number(dados.price)<=0){setErro("Confira nome e preço.");return;}
    if(!familia.imagens_compartilhadas&&!produto.image&&!capaNova){setErro("Selecione uma capa.");return;}
    travado.current=true;setOcupado(true);setErro("");
    try{
      if(!await confirm({titulo:"Salvar cadastro?",mensagem:`Alterar ${produto.sku} · ${dados.name}? O estoque não será alterado.`,textoConfirmar:"Salvar",textoCancelar:"Voltar"}))return;
      await withLoading(()=>editarProdutoAdmin({produto,familia,dados:{...dados,price:Number(dados.price)},capaNova,galeria,extras}),"Salvando cadastro e imagens...");
      await alert({tipo:"sucesso",titulo:"Cadastro atualizado",mensagem:`Produto ${produto.sku} atualizado com sucesso.`});
      navigate("/",{replace:true});
    }catch(e){setErro(e.message||"Não foi possível salvar. Reabra o cadastro para conferir antes de repetir.");}
    finally{travado.current=false;setOcupado(false);}
  };
  if(carregando)return null;
  if(!dados)return <main className="p-5"><p role="alert" className="text-red-600">{erro}</p><Link to="/">Voltar</Link></main>;
  const imagem=preview||urlImagemProduto(familia.imagens_compartilhadas?familia.image:produto.image);
  const textField=(name,label,required=false)=><label key={name} className="block text-sm">{label}{required?" *":""}<input className={campo} name={name} value={dados[name]} onChange={mudar} required={required} maxLength={150}/></label>;
  return (
    <main className="max-w-5xl mx-auto p-4 space-y-4">
      <div className="flex flex-wrap gap-2 justify-between items-center"><h1 className="text-2xl font-bold">Editar cadastro</h1><button type="button" className="border border-slate-300 rounded-lg p-2 text-sm" disabled={ocupado} onClick={()=>setRevisao(a=>a+1)}>Recarregar cadastro</button></div>
      <form onSubmit={salvar} className="space-y-4">
        <fieldset disabled={ocupado} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[["SKU",produto.sku],["Família",familia.nome],["Estoque disponível",produto.stock]].map(([l,v])=><div key={l} className="p-3 border border-slate-200 rounded-lg"><p className="text-xs text-slate-500">{l}</p><p className="font-medium">{v}</p></div>)}
          </div>
          <p className="text-xs text-slate-500">SKU e família permanecem vinculados; quantidade é alterada somente pela gestão de estoque.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {textField("name","Nome do produto",true)}
            <label className="text-sm">Preço (R$) *<input name="price" type="number" className={campo} min="0.01" step="0.01" required value={dados.price} onChange={mudar}/></label>
            <label className="text-sm">Gênero *<select name="gender" required className={campo} value={dados.gender} onChange={mudar}>{["Unissex","Masculino","Feminino"].map(g=><option key={g}>{g}</option>)}</select></label>
            {textField("color","Cor",familia.varia_cor===true)}
            {(familia.category==="Acessórios"||familia.varia_tamanho||dados.tamanho)&&textField("tamanho","Tamanho",familia.varia_tamanho===true)}
            {(familia.category==="Relógios"||familia.varia_material_caixa||dados.caseMaterial)&&textField("caseMaterial","Material da caixa",familia.varia_material_caixa===true)}
            {(familia.category==="Relógios"||familia.varia_material_pulseira||dados.strapMaterial)&&textField("strapMaterial","Material da pulseira",familia.varia_material_pulseira===true)}
            {(familia.category==="Acessórios"||dados.material)&&textField("material","Material")}
            {(familia.category==="Acessórios"||dados.banho)&&textField("banho","Banho")}
          </div>
          <label className="block text-sm">Descrição<textarea name="description" rows={4} maxLength={5000} className={campo} value={dados.description} onChange={mudar}/></label>
          <label className="flex gap-2 items-center"><input type="checkbox" name="active" checked={dados.active} onChange={mudar}/> Produto ativo na loja</label>
        </fieldset>
        <fieldset disabled={ocupado} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold">Imagens</h2>
          {imagem&&<img src={imagem} alt="Capa do produto" className="w-40 aspect-[4/3] rounded-lg object-contain"/>}
          {familia.imagens_compartilhadas?<p className="text-sm text-slate-500">Imagens compartilhadas e gerenciadas pela família.</p>:<>
            <label className="block text-sm">Substituir capa<input type="file" accept="image/jpeg,image/png,image/webp" onChange={escolherCapa} className={campo}/></label>
            {capaNova&&<button type="button" className="underline text-sm" onClick={()=>setCapaNova(null)}>Manter capa anterior</button>}
            <div className="flex flex-wrap gap-2">{galeria.map((path,i)=><div key={i} className="border border-slate-200 rounded-lg p-2">
              <img src={urlImagemProduto(path)} alt={`Imagem ${i+2}`} className="w-24 h-20 object-contain"/>
              <button type="button" className="text-red-600 text-xs" onClick={()=>setGaleria(a=>a.filter((_,j)=>j!==i))}>Remover</button>
            </div>)}</div>
            <label className="block text-sm">Adicionar imagens<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={escolherExtras} className={campo}/></label>
            {extras.map((f,i)=><div key={i} className="flex gap-2 items-center text-sm"><span className="break-all">{f.name}</span><button type="button" className="text-red-600" onClick={()=>setExtras(a=>a.filter((_,j)=>j!==i))}>Remover</button></div>)}
          </>}
        </fieldset>
        {erro&&<p role="alert" className="text-red-600">{erro}</p>}
        <div className="flex gap-2 justify-end"><button type="button" disabled={ocupado} onClick={()=>navigate("/")} className="rounded-lg border border-slate-300 px-4 py-2">Cancelar</button><button type="submit" disabled={ocupado} className="rounded-lg bg-green-700 text-white px-4 py-2 disabled:opacity-50">Salvar alterações</button></div>
      </form>
    </main>
  );
};
export default EditarProdutoPage;
