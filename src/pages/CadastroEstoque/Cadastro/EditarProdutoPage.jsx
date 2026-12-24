import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useLoading } from "../../../contexts/LoadingContext";
import { useAlert } from "../../../contexts/AlertContext";
import {
  buscarProdutoAdmin,
  editarProdutoAdmin,
  urlImagemProduto,
  validarImagemProduto,
} from "../../../services/operacoesAdminService";

const campo =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm";
const campos = [
  "name",
  "description",
  "price",
  "preco_pix",
  "gender",
  "active",
  "destaque",
];
const montarDados = (p) => ({
  ...Object.fromEntries(
    campos.map((k) => [
      k,
      k === "active" || k === "destaque" ? p[k] === true : String(p[k] ?? ""),
    ]),
  ),
  atributos_valores: { ...(p.atributos_valores || {}) },
});
const EditarProdutoPage = () => {
  const { id } = useParams(),
    navigate = useNavigate();
  const { withLoading } = useLoading(),
    { confirm, alert } = useAlert();
  const [produto, setProduto] = useState(null),
    [familia, setFamilia] = useState(null),
    [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const [capaNova, setCapaNova] = useState(null),
    [preview, setPreview] = useState(""),
    [galeria, setGaleria] = useState([]),
    [extras, setExtras] = useState([]);
  const [revisao, setRevisao] = useState(0);
  const [atributos, setAtributos] = useState([]);
  const travado = useRef(false);
  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro("");
    setDados(null);
    withLoading(
      () => buscarProdutoAdmin(id),
      "Carregando cadastro do produto...",
    )
      .then(async (r) => {
        if (!ativo) return;
        if (!r?.produto || !r?.familia)
          throw new Error("Produto ou família não encontrada.");
        setProduto(r.produto);
        setFamilia(r.familia);
        setDados(montarDados(r.produto));
        const slugs = Object.entries(r.familia.atributos_configurados || {})
          .filter(([, v]) => v === true)
          .map(([k]) => k);
        const { supabase } = await import("../../../lib/supabase");
        const { data: catalogo, error: erroCatalogo } = slugs.length
          ? await supabase
              .from("atributos_produtos")
              .select("id,nome,slug,ordem")
              .in("slug", slugs)
              .order("ordem")
          : { data: [], error: null };
        if (erroCatalogo) throw erroCatalogo;
        if (ativo) setAtributos(catalogo || []);
        setGaleria(r.produto.images || []);
        setCapaNova(null);
        setExtras([]);
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [id, revisao, withLoading]);
  useEffect(() => {
    if (!capaNova) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(capaNova);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [capaNova]);
  const mudar = (e) => {
    const { name, value, checked, type } = e.target;
    setDados((a) => ({ ...a, [name]: type === "checkbox" ? checked : value }));
  };
  const escolherCapa = (e) => {
    try {
      const arq = e.target.files?.[0];
      if (arq) {
        validarImagemProduto(arq);
        setCapaNova(arq);
        setErro("");
      }
    } catch (e) {
      setErro(e.message);
    }
  };
  const escolherExtras = (e) => {
    try {
      const arqs = Array.from(e.target.files || []);
      arqs.forEach(validarImagemProduto);
      if (galeria.length + extras.length + arqs.length > 50)
        throw new Error("Limite de 50 imagens adicionais.");
      setExtras((a) => [...a, ...arqs]);
      setErro("");
    } catch (e) {
      setErro(e.message);
    } finally {
      e.target.value = "";
    }
  };
  const salvar = async (e) => {
    e.preventDefault();
    if (travado.current) return;
    if (
      atributos.some(
        (a) =>
          !String(dados.atributos_valores?.[a.slug] ?? "").trim() &&
          a.obrigatorio,
      )
    ) {
      setErro("Preencha as características obrigatórias.");
      return;
    }
    if (
      !dados.name.trim() ||
      !/^\d+(\.\d{1,2})?$/.test(dados.price) ||
      Number(dados.price) <= 0
    ) {
      setErro("Confira nome e preço.");
      return;
    }
    // Aplicar a mesma validação de preço Pix do cadastro de produtos.
    const preco = Number(dados.price);
    const pix = dados.preco_pix === "" ? null : Number(dados.preco_pix);

    if (
      pix !== null &&
      (!Number.isFinite(pix) ||
        pix <= 0 ||
        pix > preco ||
        !/^\d+(\.\d{1,2})?$/.test(dados.preco_pix))
    ) {
      setErro(
        "O preço Pix deve ser positivo, ter até duas casas decimais e não superar o preço normal.",
      );
      return;
    }

    if (!familia.imagens_compartilhadas && !produto.image && !capaNova) {
      setErro("Selecione uma capa.");
      return;
    }
    travado.current = true;
    setOcupado(true);
    setErro("");
    try {
      if (
        !(await confirm({
          titulo: "Salvar cadastro?",
          mensagem: `Alterar ${produto.sku} · ${dados.name}? O estoque não será alterado.`,
          textoConfirmar: "Salvar",
          textoCancelar: "Voltar",
        }))
      )
        return;
      await withLoading(
        () =>
          editarProdutoAdmin({
            produto,
            familia,
            dados: {
              ...dados,
              price: preco,
              preco_pix: pix,
              atributos_valores: Object.fromEntries(
                Object.entries(dados.atributos_valores || {})
                  .map(([k, v]) => [k, String(v).trim()])
                  .filter(([, v]) => v),
              ),
            },
            capaNova,
            galeria,
            extras,
          }),
        "Salvando cadastro e imagens...",
      );
      await alert({
        tipo: "sucesso",
        titulo: "Cadastro atualizado",
        mensagem: `Produto ${produto.sku} atualizado com sucesso.`,
      });
      navigate("/", { replace: true });
    } catch (e) {
      // Diagnóstico da RPC sem registrar credenciais nem dados do produto.
      console.error("Erro ao salvar produto:", {
        code: e?.code,
        message: e?.message,
        details: e?.details,
        hint: e?.hint,
      });
      setErro(
        e.message ||
          "Não foi possível salvar. Reabra o cadastro para conferir antes de repetir.",
      );
    } finally {
      travado.current = false;
      setOcupado(false);
    }
  };
  if (carregando) return null;
  if (!dados)
    return (
      <main className="p-5">
        <p role="alert" className="text-red-600">
          {erro}
        </p>
        <Link to="/">Voltar</Link>
      </main>
    );
  const imagem =
    preview ||
    urlImagemProduto(
      familia.imagens_compartilhadas ? familia.image : produto.image,
    );
  const textField = (name, label, required = false) => (
    <label key={name} className="block text-sm">
      {label}
      {required ? " *" : ""}
      <input
        className={campo}
        name={name}
        value={dados[name]}
        onChange={mudar}
        required={required}
        maxLength={150}
      />
    </label>
  );
  return (
    <main className="max-w-5xl mx-auto p-4 space-y-4">
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <h1 className="text-2xl font-bold">Editar cadastro</h1>
        <button
          type="button"
          className="border border-slate-300 rounded-lg p-2 text-sm"
          disabled={ocupado}
          onClick={() => setRevisao((a) => a + 1)}
        >
          Recarregar cadastro
        </button>
      </div>
      <form onSubmit={salvar} className="space-y-4">
        <fieldset
          disabled={ocupado}
          className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              ["SKU", produto.sku],
              ["Família", familia.nome],
              ["Estoque disponível", produto.stock],
            ].map(([l, v]) => (
              <div key={l} className="p-3 border border-slate-200 rounded-lg">
                <p className="text-xs text-slate-500">{l}</p>
                <p className="font-medium">{v}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            SKU e família permanecem vinculados; quantidade é alterada somente
            pela gestão de estoque.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {textField("name", "Nome do produto", true)}
            <label className="text-sm">
              Preço (R$) *
              <input
                name="price"
                type="number"
                className={campo}
                min="0.01"
                step="0.01"
                required
                value={dados.price}
                onChange={mudar}
              />
            </label>
            <label className="text-sm">
              Preço no Pix (R$), opcional
              <input
                name="preco_pix"
                type="number"
                min="0.01"
                step="0.01"
                className={campo}
                value={dados.preco_pix}
                onChange={mudar}
                placeholder="Sem desconto"
              />
            </label>
            {Number(dados.price) > 0 &&
              Number(dados.preco_pix) > 0 &&
              Number(dados.preco_pix) < Number(dados.price) && (
                <p className="text-sm text-green-700">
                  Desconto no Pix:{" "}
                  {(
                    (1 - Number(dados.preco_pix) / Number(dados.price)) *
                    100
                  ).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
                  % OFF · Economia de{" "}
                  {(
                    Number(dados.price) - Number(dados.preco_pix)
                  ).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </p>
              )}

            <label className="text-sm">
              Gênero *
              <select
                name="gender"
                required
                className={campo}
                value={dados.gender}
                onChange={mudar}
              >
                {["Unissex", "Masculino", "Feminino"].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            {atributos.map((a) => (
              <label key={a.id} className="block text-sm">
                {a.nome}
                <input
                  type="text"
                  maxLength={250}
                  className={campo}
                  value={dados.atributos_valores?.[a.slug] ?? ""}
                  onChange={(e) =>
                    setDados((prev) => ({
                      ...prev,
                      atributos_valores: {
                        ...prev.atributos_valores,
                        [a.slug]: e.target.value,
                      },
                    }))
                  }
                />
              </label>
            ))}
          </div>
          <label className="block text-sm">
            Descrição
            <textarea
              name="description"
              rows={4}
              maxLength={5000}
              className={campo}
              value={dados.description}
              onChange={mudar}
            />
          </label>
          <label className="flex gap-2 items-center">
            <input
              type="checkbox"
              name="active"
              checked={dados.active}
              onChange={mudar}
            />{" "}
            Produto ativo na loja
          </label>
          <label className="flex gap-2 items-center">
            <input
              type="checkbox"
              name="destaque"
              checked={dados.destaque}
              onChange={mudar}
            />
            Produto em destaque na vitrine
          </label>
        </fieldset>
        <fieldset
          disabled={ocupado}
          className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4"
        >
          <h2 className="text-lg font-bold">Imagens</h2>
          {imagem && (
            <img
              src={imagem}
              alt="Capa do produto"
              className="w-40 aspect-[4/3] rounded-lg object-contain"
            />
          )}
          {familia.imagens_compartilhadas ? (
            <p className="text-sm text-slate-500">
              Imagens compartilhadas e gerenciadas pela família.
            </p>
          ) : (
            <>
              <label className="block text-sm">
                Substituir capa
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={escolherCapa}
                  className={campo}
                />
              </label>
              {capaNova && (
                <button
                  type="button"
                  className="underline text-sm"
                  onClick={() => setCapaNova(null)}
                >
                  Manter capa anterior
                </button>
              )}
              <div className="flex flex-wrap gap-2">
                {galeria.map((path, i) => (
                  <div
                    key={i}
                    className="border border-slate-200 rounded-lg p-2"
                  >
                    <img
                      src={urlImagemProduto(path)}
                      alt={`Imagem ${i + 2}`}
                      className="w-24 h-20 object-contain"
                    />
                    <button
                      type="button"
                      className="text-red-600 text-xs"
                      onClick={() =>
                        setGaleria((a) => a.filter((_, j) => j !== i))
                      }
                    >
                      Remover
                    </button>
                  </div>
                ))}
              </div>
              <label className="block text-sm">
                Adicionar imagens
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={escolherExtras}
                  className={campo}
                />
              </label>
              {extras.map((f, i) => (
                <div key={i} className="flex gap-2 items-center text-sm">
                  <span className="break-all">{f.name}</span>
                  <button
                    type="button"
                    className="text-red-600"
                    onClick={() =>
                      setExtras((a) => a.filter((_, j) => j !== i))
                    }
                  >
                    Remover
                  </button>
                </div>
              ))}
            </>
          )}
        </fieldset>
        {erro && (
          <p role="alert" className="text-red-600">
            {erro}
          </p>
        )}
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            disabled={ocupado}
            onClick={() => navigate("/")}
            className="rounded-lg border border-slate-300 px-4 py-2"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={ocupado}
            className="rounded-lg bg-green-700 text-white px-4 py-2 disabled:opacity-50"
          >
            Salvar alterações
          </button>
        </div>
      </form>
    </main>
  );
};
export default EditarProdutoPage;
