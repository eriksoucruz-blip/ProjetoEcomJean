import { useRef, useState } from "react";
import MaterialSearchSelect from "./MaterialSearchSelect";
import { FORMAS_PAGAMENTO } from "../../../services/financeiroService";
import { useLoading } from "../../../contexts/LoadingContext";
import { useAlert } from "../../../contexts/AlertContext";
import {
  dataLocal,
  moeda,
  MOTIVOS_SAIDA,
  novaRequisicaoEstoque,
  registrarMovimentacaoEstoque,
} from "../../../services/estoqueService";

const campo =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm";
const label = "block text-sm font-medium";
const linhaInicial = (key) => ({
  key,
  produto_id: "",
  quantidade: "1",
  custo_unitario: "",
});

const somarCentavos = (itens) =>
  itens.reduce(
    (acc, item) => acc + Math.round(Number(item.valor || 0) * 100),
    0,
  );
const adicionarMeses = (data, meses) => {
  if (!data) return "";
  const [ano, mes, dia] = data.split("-").map(Number);
  const base = new Date(Date.UTC(ano, mes - 1 + meses, 1));
  const ultimoDia = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(dia, ultimoDia)).padStart(2, "0")}`;
};

const EstoqueMovimentoForm = ({ tipo, posicao, onSalvo, onCancelar }) => {
  const entrada = tipo === "entrada_nf";
  const { confirm } = useAlert();
  const { withLoading } = useLoading();
  const ambiente = "real";
  const [dados, setDados] = useState({
    data_movimento: dataLocal(),
    data_nf: dataLocal(),
    numero_nf: "",
    serie_nf: "1",
    fornecedor_nome: "",
    fornecedor_doc: "",
    chave_nfe: "",
    condicao_pagamento: "a_vista",
    forma_pagamento: "pix",
    vencimento: "",
    motivo: "",
    observacao: "",
  });
  const [quantidadeParcelas, setQuantidadeParcelas] = useState(1);
  const [parcelas, setParcelas] = useState([]);
  const [itens, setItens] = useState([linhaInicial(1)]);
  const [requisicao] = useState(novaRequisicaoEstoque);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const bloqueio = useRef(false);
  const proximaLinha = useRef(2);

  const permitido = posicao.real_habilitado;
  const produtos = posicao.produtos;
  const produto = (id) => produtos.find((p) => String(p.id) === id);
  const alterar = (e) => {
    const { name, value } = e.target;
    setDados((a) => ({
      ...a,
      [name]: value,
      ...(name === "condicao_pagamento" && value !== "a_prazo"
        ? { vencimento: "" }
        : {}),
    }));
  };
  const alterarItem = (key, campo, valor) =>
    setItens((a) =>
      a.map((i) => (i.key === key ? { ...i, [campo]: valor } : i)),
    );
  const custoLinha = (i) =>
    entrada
      ? i.custo_unitario === ""
        ? null
        : Number(i.custo_unitario)
      : (produto(i.produto_id)?.custo_medio ?? null);
  const totalLinha = (i) =>
    custoLinha(i) == null || !Number.isFinite(Number(i.quantidade))
      ? null
      : Number(i.quantidade) * Number(custoLinha(i));
  const total = itens.reduce((s, i) => s + (totalLinha(i) ?? 0), 0);

  const totalCentavos = Math.round(total * 100);
  const gerarParcelas = () => {
    const qtd = Number(quantidadeParcelas);
    if (
      !dados.vencimento ||
      !Number.isInteger(qtd) ||
      qtd < 1 ||
      qtd > 60 ||
      totalCentavos <= 0
    ) {
      setErro(
        "Informe o primeiro vencimento, entre 1 e 60 parcelas e materiais com valor positivo.",
      );
      return;
    }
    const base = Math.floor(totalCentavos / qtd);
    const resto = totalCentavos - base * qtd;
    if (base < 1) {
      setErro("O valor da NF não permite essa quantidade de parcelas.");
      return;
    }
    setParcelas(
      Array.from({ length: qtd }, (_, i) => ({
        numero: i + 1,
        vencimento: adicionarMeses(dados.vencimento, i),
        valor: ((base + (i === qtd - 1 ? resto : 0)) / 100).toFixed(2),
      })),
    );
    setErro("");
  };
  const parcelamentoAtivo =
    entrada &&
    dados.condicao_pagamento === "a_prazo" &&
    Number(quantidadeParcelas) > 1;
  const salvar = async (e) => {
    e.preventDefault();
    if (bloqueio.current || !permitido) return;
    if (
      itens.some(
        (i) =>
          !i.produto_id ||
          !Number.isInteger(Number(i.quantidade)) ||
          Number(i.quantidade) < 1,
      )
    ) {
      setErro("Selecione todos os materiais e informe quantidades válidas.");
      return;
    }
    if (
      entrada &&
      itens.some((i) => i.custo_unitario === "" || Number(i.custo_unitario) < 0)
    ) {
      setErro("Informe o custo unitário de todos os materiais.");
      return;
    }
    if (
      !entrada &&
      itens.some((i) => {
        const p = produto(i.produto_id);
        return (
          !p ||
          Number(i.quantidade) > Number(p.disponivel) ||
          Number(p.sem_custo) > 0 ||
          p.custo_medio == null
        );
      })
    ) {
      setErro(
        "Não há saldo avaliado suficiente para uma das linhas. Atualize a posição.",
      );
      return;
    }

    if (parcelamentoAtivo) {
      if (
        parcelas.length !== Number(quantidadeParcelas) ||
        somarCentavos(parcelas) !== totalCentavos ||
        parcelas.some(
          (p, i) =>
            p.numero !== i + 1 ||
            !p.vencimento ||
            p.vencimento < dados.data_nf ||
            !/^\d+(\.\d{1,2})?$/.test(String(p.valor)) ||
            Number(p.valor) <= 0 ||
            (i > 0 && p.vencimento < parcelas[i - 1].vencimento),
        ) ||
        parcelas[0]?.vencimento !== dados.vencimento
      ) {
        setErro(
          "Revise as parcelas: gere novamente após alterar materiais ou vencimento, confira datas e total.",
        );
        return;
      }
    }
    bloqueio.current = true;
    setOcupado(true);
    setErro("");
    try {
      const confirmado = await confirm({
        titulo: entrada
          ? "Registrar entrada da NF?"
          : "Confirmar saída de estoque?",
        mensagem: entrada
          ? `Registrar ${itens.length} material(is), total ${moeda(total)}. ${parcelamentoAtivo ? `${parcelas.length} parcelas programadas.` : "Esta entrada aumenta o estoque e registra a despesa."}`
          : `Motivo: ${dados.motivo}. Custo estimado ${moeda(total)}. Esta saída reduz o estoque e registra a perda.`,
        textoConfirmar: "Confirmar",
        textoCancelar: "Voltar",
      });
      if (!confirmado) return;
      const dadosEnvio = parcelamentoAtivo
        ? {
            ...dados,
            parcelas: parcelas.map((p) => ({ ...p, valor: Number(p.valor) })),
          }
        : dados;
      const id = await withLoading(
        () =>
          registrarMovimentacaoEstoque({
            requisicao,
            tipo,
            ambiente,
            dados: dadosEnvio,
            itens,
          }),
        entrada
          ? "Registrando entrada e despesa..."
          : "Registrando saída e despesa...",
      );
      onSalvo(id);
    } catch (error) {
      setErro(
        error.message ||
          "Não foi possível registrar o documento. Confira o histórico antes de repetir.",
      );
    } finally {
      bloqueio.current = false;
      setOcupado(false);
    }
  };

  return (
    <form onSubmit={salvar} className="space-y-4">
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">
            {entrada ? "Entrada por nota fiscal" : "Saída de mercadorias"}
          </h2>
        </div>
        {!permitido && (
          <p role="alert" className="text-red-600 text-sm">
            Movimentações desativadas.
          </p>
        )}
        <fieldset
          disabled={ocupado}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
        >
          {entrada && (
            <>
              <label className={label}>
                Número da NF *
                <input
                  name="numero_nf"
                  inputMode="numeric"
                  pattern="[0-9]{1,15}"
                  required
                  maxLength={15}
                  value={dados.numero_nf}
                  onChange={alterar}
                  className={campo}
                  placeholder="000125"
                />
              </label>
              <label className={label}>
                Série *
                <input
                  name="serie_nf"
                  inputMode="numeric"
                  pattern="[0-9]{1,3}"
                  required
                  maxLength={3}
                  value={dados.serie_nf}
                  onChange={alterar}
                  className={campo}
                />
              </label>
              <label className={label}>
                Data de emissão *
                <input
                  type="date"
                  name="data_nf"
                  value={dados.data_nf}
                  max={dados.data_movimento}
                  required
                  onChange={alterar}
                  className={campo}
                />
              </label>
              <label className={label}>
                Fornecedor *
                <input
                  name="fornecedor_nome"
                  required
                  maxLength={150}
                  value={dados.fornecedor_nome}
                  onChange={alterar}
                  className={campo}
                />
              </label>
              <label className={label}>
                CNPJ / CPF do fornecedor *
                <input
                  name="fornecedor_doc"
                  inputMode="numeric"
                  required
                  maxLength={18}
                  value={dados.fornecedor_doc}
                  onChange={alterar}
                  className={campo}
                />
              </label>
              <label className={label}>
                Chave NF-e (opcional)
                <input
                  name="chave_nfe"
                  inputMode="numeric"
                  pattern="[0-9]{44}"
                  maxLength={44}
                  value={dados.chave_nfe}
                  onChange={alterar}
                  className={campo}
                />
              </label>
            </>
          )}
          <label className={label}>
            {entrada ? "Data de entrada *" : "Data da saída *"}
            <input
              name="data_movimento"
              type="date"
              required
              value={dados.data_movimento}
              max={dataLocal()}
              onChange={alterar}
              className={campo}
            />
          </label>
          {entrada ? (
            <>
              <label className={label}>
                Condição de pagamento
                <select
                  name="condicao_pagamento"
                  value={dados.condicao_pagamento}
                  onChange={alterar}
                  className={campo}
                >
                  <option value="a_vista">À vista</option>
                  <option value="a_prazo">A prazo</option>
                </select>
              </label>
              <label className={label}>
                Forma de pagamento *
                <select
                  name="forma_pagamento"
                  value={dados.forma_pagamento}
                  onChange={alterar}
                  required
                  className={campo}
                >
                  {Object.entries(FORMAS_PAGAMENTO).map(([id, nome]) => (
                    <option key={id} value={id}>
                      {nome}
                    </option>
                  ))}
                </select>
              </label>
              {dados.condicao_pagamento === "a_prazo" && (
                <label className={label}>
                  Vencimento *
                  <input
                    name="vencimento"
                    type="date"
                    min={dados.data_nf}
                    required
                    value={dados.vencimento}
                    onChange={alterar}
                    className={campo}
                  />
                </label>
              )}
            </>
          ) : (
            <label className={label}>
              Motivo da saída *
              <select
                name="motivo"
                required
                value={dados.motivo}
                onChange={alterar}
                className={campo}
              >
                <option value="">Selecione</option>
                {MOTIVOS_SAIDA.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className={`${label} sm:col-span-2 lg:col-span-3`}>
            Observações
            <textarea
              name="observacao"
              rows={2}
              maxLength={500}
              value={dados.observacao}
              onChange={alterar}
              className={campo}
            />
          </label>
        </fieldset>
      </section>
      {entrada && dados.condicao_pagamento === "a_prazo" && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-3">
          <h3 className="font-bold text-slate-900">
            Parcelamento da nota fiscal
          </h3>
          <p className="text-xs text-slate-500">
            O vencimento informado acima é o da primeira parcela. Os demais são
            sugeridos mensalmente e podem ser ajustados.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className={label}>
              Quantidade de parcelas
              <input
                type="number"
                min="1"
                max="60"
                step="1"
                disabled={ocupado}
                value={quantidadeParcelas}
                onChange={(e) => {
                  setQuantidadeParcelas(e.target.value);
                  setParcelas([]);
                }}
                className={campo}
              />
            </label>
            {Number(quantidadeParcelas) > 1 && (
              <button
                type="button"
                disabled={ocupado}
                onClick={gerarParcelas}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold"
              >
                Gerar / recalcular parcelas
              </button>
            )}
          </div>
          {Number(quantidadeParcelas) > 1 && parcelas.length > 0 && (
            <div className="space-y-2">
              {parcelas.map((p, index) => (
                <div
                  key={p.numero}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end rounded-lg bg-slate-50 p-3"
                >
                  <span className="text-sm font-semibold">
                    Parcela {p.numero}/{parcelas.length}
                  </span>
                  <label className={label}>
                    Vencimento
                    <input
                      type="date"
                      min={dados.data_nf}
                      disabled={ocupado}
                      value={p.vencimento}
                      className={campo}
                      onChange={(e) =>
                        setParcelas((a) =>
                          a.map((x, i) =>
                            i === index
                              ? { ...x, vencimento: e.target.value }
                              : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <label className={label}>
                    Valor (R$)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      disabled={ocupado}
                      value={p.valor}
                      className={campo}
                      onChange={(e) =>
                        setParcelas((a) =>
                          a.map((x, i) =>
                            i === index ? { ...x, valor: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                </div>
              ))}
              <p
                className={`text-sm font-semibold ${somarCentavos(parcelas) === totalCentavos ? "text-green-700" : "text-red-600"}`}
              >
                Total das parcelas: {moeda(somarCentavos(parcelas) / 100)} / NF:{" "}
                {moeda(totalCentavos / 100)}
              </p>
            </div>
          )}
        </section>
      )}
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-xl font-bold text-slate-900">Materiais</h2>
          <button
            type="button"
            disabled={ocupado || itens.length >= 100}
            onClick={() =>
              setItens((a) => [...a, linhaInicial(proximaLinha.current++)])
            }
            className="rounded-lg bg-slate-950 text-white px-4 py-2 disabled:opacity-50"
          >
            + Adicionar material
          </button>
        </div>
        {itens.map((i, index) => {
          const p = produto(i.produto_id);
          return (
            <fieldset
              key={i.key}
              disabled={ocupado}
              className="rounded-lg border border-slate-200 p-3 grid grid-cols-2 md:grid-cols-12 gap-3 items-end"
            >
              <MaterialSearchSelect
                className="col-span-2 md:col-span-5"
                label={`Material ${index + 1} *`}
                produtos={produtos}
                value={i.produto_id}
                onChange={(id) => alterarItem(i.key, "produto_id", id)}
                disabled={ocupado}
                motivoIndisponivel={(prod) => {
                  if (
                    itens.some(
                      (outro) =>
                        outro.key !== i.key &&
                        outro.produto_id === String(prod.id),
                    )
                  )
                    return "Já selecionado";
                  if (!entrada && Number(prod.disponivel) <= 0)
                    return "Sem saldo";
                  if (
                    !entrada &&
                    (Number(prod.sem_custo) > 0 || prod.custo_medio == null)
                  )
                    return "Sem custo avaliado";
                  return "";
                }}
              />
              <label className={`${label} md:col-span-2`}>
                Quantidade *
                <input
                  type="number"
                  required
                  min="1"
                  max={
                    entrada
                      ? 1000000
                      : Math.min(1000000, p?.disponivel ?? 1000000)
                  }
                  step="1"
                  value={i.quantidade}
                  onChange={(e) =>
                    alterarItem(i.key, "quantidade", e.target.value)
                  }
                  className={campo}
                />
              </label>
              {entrada ? (
                <label className={`${label} md:col-span-2`}>
                  Custo un. (R$) *
                  <input
                    type="number"
                    min="0"
                    max="99999999.9999"
                    step="0.0001"
                    required
                    value={i.custo_unitario}
                    onChange={(e) =>
                      alterarItem(i.key, "custo_unitario", e.target.value)
                    }
                    className={campo}
                  />
                </label>
              ) : (
                <div className="md:col-span-2">
                  <p className="text-sm">Custo médio</p>
                  <p className="font-medium py-2.5">{moeda(custoLinha(i))}</p>
                </div>
              )}
              <div className="md:col-span-2">
                <p className="text-sm">Total</p>
                <p className="font-semibold py-2.5 break-all">
                  {moeda(totalLinha(i))}
                </p>
              </div>
              <button
                type="button"
                disabled={ocupado || itens.length === 1}
                onClick={() =>
                  setItens((a) => a.filter((l) => l.key !== i.key))
                }
                className="md:col-span-1 rounded-lg border border-red-500 text-red-600 px-2 py-2 disabled:opacity-40"
                aria-label={`Remover material ${index + 1}`}
              >
                Remover
              </button>
            </fieldset>
          );
        })}
        {!entrada && (
          <p className="text-xs text-slate-500">
            A baixa gera uma despesa de perda pelo custo médio, sem novo
            desembolso. O custo final é recalculado no banco.
          </p>
        )}
        {entrada && (
          <p className="text-xs text-slate-500">
            {dados.condicao_pagamento === "a_vista"
              ? "À vista: confirme apenas se a NF já foi paga. A despesa será registrada na data de entrada."
              : "A prazo: as parcelas serão programadas para os vencimentos informados."}
          </p>
        )}
        {erro && (
          <p role="alert" className="text-sm text-red-600">
            {erro}
          </p>
        )}
        <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm">
              {entrada ? "Total dos materiais" : "Custo estimado da baixa"}
            </p>
            <p className="text-2xl font-bold">{moeda(total)}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              disabled={ocupado}
              onClick={onCancelar}
              className="rounded-lg border border-slate-300 px-4 py-3"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={ocupado || !permitido}
              className={`rounded-lg px-5 py-3 font-semibold text-white disabled:opacity-50 ${entrada ? "bg-green-700" : "bg-red-700"}`}
            >
              {ocupado
                ? "Registrando..."
                : entrada
                  ? "Confirmar entrada"
                  : "Confirmar saída"}
            </button>
          </div>
        </div>
      </section>
    </form>
  );
};

export default EstoqueMovimentoForm;
