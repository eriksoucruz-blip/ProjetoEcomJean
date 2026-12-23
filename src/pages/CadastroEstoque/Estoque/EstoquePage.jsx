import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen } from "@fortawesome/free-solid-svg-icons";
import { useLoading } from "../../../contexts/LoadingContext";
import { useEffect, useMemo, useState } from "react";
import {
  listarPosicaoEstoque,
  listarDocumentosEstoque,
  moeda,
} from "../../../services/estoqueService";
import EstoqueMovimentoForm from "./EstoqueMovimentoForm";
import EstoqueHistorico from "./EstoqueHistorico";

const EstoquePage = () => {
  const { withLoading } = useLoading();
  const navigate = useNavigate();
  const [aba, setAba] = useState("posicao");
  const [revisao, setRevisao] = useState(0);
  const [estado, setEstado] = useState({
    posicao: null,
    documentos: [],
    carregando: true,
    erro: "",
  });
  const [mensagem, setMensagem] = useState("");
  const [busca, setBusca] = useState("");
  const [baixo, setBaixo] = useState(false);
  const [situacao, setSituacao] = useState("todos");

  useEffect(() => {
    let ativo = true;
    setEstado((a) => ({ ...a, carregando: true, erro: "" }));
    withLoading(
      () => Promise.all([listarPosicaoEstoque(), listarDocumentosEstoque()]),
      "Consultando estoque...",
    )
      .then(([posicao, documentos]) => {
        if (ativo)
          setEstado({ posicao, documentos, carregando: false, erro: "" });
      })
      .catch((error) => {
        if (ativo)
          setEstado((a) => ({
            ...a,
            carregando: false,
            erro: error.message || "Falha ao consultar estoque.",
          }));
      });
    return () => {
      ativo = false;
    };
  }, [revisao, withLoading]);

  const produtos = estado.posicao?.produtos || [];
  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return produtos.filter(
      (p) =>
        (!baixo || Number(p.disponivel) <= 3) &&
        (situacao === "todos" ||
          (situacao === "ativos" ? p.ativo === true : p.ativo === false)) &&
        (!termo || `${p.sku || ""} ${p.nome}`.toLowerCase().includes(termo)),
    );
  }, [produtos, busca, baixo, situacao]);
  const soma = (campo) =>
    produtos.reduce((a, p) => a + Number(p[campo] || 0), 0);
  const semCusto = soma("sem_custo") + soma("reservado_sem_custo");
  const totalCusto = soma("valor_conhecido") + soma("valor_reservado");
  const onSalvo = (id) => {
    setMensagem(`Documento #${id} registrado com sucesso.`);
    setAba("historico");
    setRevisao((a) => a + 1);
  };
  const navegacao = [
    ["posicao", "Posição de estoque"],
    ["entrada_nf", "Entrada NF"],
    ["saida_manual", "Saída"],
    ["historico", "Histórico"],
  ];
  const mudarAba = (destino) => {
    setAba(destino);
    setMensagem("");
  };
  const formulario = aba === "entrada_nf" || aba === "saida_manual";

  return (
    <main className="min-h-dvh bg-slate-50 px-3 py-5 sm:px-5">
      <section className="max-w-7xl mx-auto space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Gestão de estoque
          </h1>
          {!formulario && (
            <button
              type="button"
              disabled={estado.carregando}
              onClick={() => setRevisao((v) => v + 1)}
              className="rounded-lg border border-slate-300 px-4 py-2 disabled:opacity-50"
            >
              Atualizar
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {[
            ["SKUs", produtos.length],
            ["Disponíveis", soma("disponivel")],
            ["Reservados", soma("reservado")],
            [
              semCusto
                ? "Custo conhecido (parcial)"
                : "Custo disponível + reservado",
              moeda(totalCusto),
            ],
          ].map(([nome, valor]) => (
            <div
              key={nome}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <p className="text-sm text-slate-500">{nome}</p>
              <p className="text-lg sm:text-xl font-bold text-slate-900">
                {estado.carregando || estado.erro ? "—" : valor}
              </p>
            </div>
          ))}
        </div>
        {semCusto > 0 && (
          <p className="rounded-lg border border-amber-500/40 p-3 text-sm text-amber-700">
            Há {semCusto} unidades antigas sem custo informado. Não use esses
            saldos para testar baixas com custo. Cadastre um SKU de teste novo
            ou utilize um SKU zerado.
          </p>
        )}
        <nav
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          aria-label="Gestão de estoque"
        >
          {navegacao.map(([id, titulo]) => (
            <button
              key={id}
              type="button"
              aria-pressed={aba === id}
              disabled={formulario && aba !== id}
              onClick={() => mudarAba(id)}
              className={`rounded-lg px-3 py-3 text-sm font-semibold disabled:opacity-50 ${aba === id ? "bg-slate-950 text-white" : "border border-slate-300 bg-white text-slate-900"}`}
            >
              {titulo}
            </button>
          ))}
        </nav>
        {mensagem && (
          <p role="status" className="font-semibold text-green-700">
            {mensagem}
          </p>
        )}
        {estado.erro ? (
          <p role="alert" className="text-red-600">
            {estado.erro}
          </p>
        ) : estado.carregando ? (
          <p role="status">Carregando estoque...</p>
        ) : (
          <>
            {aba === "posicao" && (
              <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Pesquisar SKU ou material"
                    aria-label="Pesquisar material"
                    className="flex-1 rounded-lg border border-slate-300 bg-white p-2"
                  />
                  <label className="flex gap-2 items-center text-sm">
                    <input
                      type="checkbox"
                      checked={baixo}
                      onChange={(e) => setBaixo(e.target.checked)}
                    />
                    Estoque baixo (até 3)
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    Situação{" "}
                    <select
                      value={situacao}
                      onChange={(e) => setSituacao(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white p-2"
                    >
                      <option value="todos">Todos</option>
                      <option value="ativos">Ativos</option>
                      <option value="inativos">Inativos</option>
                    </select>
                  </label>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr>
                        {[
                          "SKU / Material",
                          "Disponível",
                          "Reservado",
                          "Custo médio",
                          "Custo disponível",
                          "Preço de venda",
                          "Situação",
                          "Ações",
                        ].map((n, index) => (
                          <th
                            key={n}
                            className={`p-2 whitespace-nowrap ${
                              index === 0
                                ? "sticky left-0 z-20 bg-white border-r border-slate-200"
                                : ""
                            }`}
                          >
                            {n}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {lista.map((p) => (
                        <tr key={p.id}>
                          <td className="p-2 sticky left-0 z-10 bg-white border-r border-slate-200">
                            <div className="flex items-center gap-3 min-w-[190px]">
                              {p.imagem_url ? (
                                <img
                                  src={p.imagem_url}
                                  alt={`Capa de ${p.nome}`}
                                  loading="lazy"
                                  className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                                  onError={(evento) => {
                                    evento.currentTarget.style.display = "none";
                                  }}
                                />
                              ) : (
                                <div
                                  aria-label="Sem imagem"
                                  title="Sem imagem"
                                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-xs text-slate-500"
                                >
                                  IMG
                                </div>
                              )}
                              <div className="min-w-0">
                                <strong>{p.sku || `#${p.id}`}</strong>
                                <p className="text-xs text-slate-500">
                                  {p.nome}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td
                            className={`p-2 font-medium ${Number(p.disponivel) <= 3 ? "text-amber-700" : ""}`}
                          >
                            {p.disponivel}
                          </td>
                          <td className="p-2">{p.reservado}</td>
                          <td className="p-2 whitespace-nowrap">
                            {p.custo_medio == null
                              ? Number(p.sem_custo) > 0
                                ? "Pendente"
                                : "—"
                              : moeda(p.custo_medio)}
                          </td>
                          <td className="p-2 whitespace-nowrap">
                            {moeda(p.valor_conhecido)}
                            {Number(p.sem_custo) > 0 ? " (parcial)" : ""}
                          </td>
                          <td className="p-2 whitespace-nowrap">
                            {moeda(p.preco_venda)}
                          </td>
                          <td className="p-2">
                            <span
                              className={`rounded-full px-2 py-1 text-xs font-semibold ${p.ativo ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                            >
                              {p.ativo ? "Ativo" : "Inativo"}
                            </span>
                          </td>
                          <td className="p-2">
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/admin/produtos/${p.id}/editar`)
                              }
                              title={`Editar ${p.sku || p.id}`}
                              aria-label={`Editar ${p.sku || p.id}`}
                              className="rounded-lg p-2 text-amber-600 hover:bg-amber-100"
                            >
                              <FontAwesomeIcon icon={faPen} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!lista.length && (
                  <p className="text-sm text-slate-500">
                    Nenhum material encontrado.
                  </p>
                )}
              </section>
            )}
            {formulario && (
              <EstoqueMovimentoForm
                key={aba}
                tipo={aba}
                posicao={estado.posicao}
                onSalvo={onSalvo}
                onCancelar={() => mudarAba("posicao")}
              />
            )}
            {aba === "historico" && (
              <EstoqueHistorico documentos={estado.documentos} />
            )}
          </>
        )}
      </section>
    </main>
  );
};

export default EstoquePage;
