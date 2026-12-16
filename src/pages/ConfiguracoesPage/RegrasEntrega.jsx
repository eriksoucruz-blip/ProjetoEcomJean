import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faCalendarXmark,
  faPlus,
  faTrash,
  faFloppyDisk,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import {
  listarCidadesEntrega,
  listarDatasBloqueadas,
  cadastrarDataBloqueada,
  excluirDataBloqueada,
} from "../../services/configuracoesService";

import { useLoading } from "../../contexts/LoadingContext";
import { useAlert } from "../../contexts/AlertContext";

const estadoInicial = {
  cidade_id: "",
  data_bloqueada: "",
  motivo: "",
};

const inputClass =
  "w-full min-w-0 border border-slate-500 rounded-lg px-3 py-2.5 bg-[#292929] text-white outline-none focus:ring-2 focus:ring-amber-500";

const labelClass = "block text-sm font-medium text-slate-200 mb-1";

const formatarData = (valor) => {
  if (!valor) return "";

  const [ano, mes, dia] = valor.split("-");
  return `${dia}/${mes}/${ano}`;
};

const RegrasEntrega = () => {
  const [cidades, setCidades] = useState([]);
  const [bloqueios, setBloqueios] = useState([]);

  const [formulario, setFormulario] = useState(estadoInicial);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [erro, setErro] = useState(null);

  const { showLoading, hideLoading } = useLoading();
  const { alert, confirm } = useAlert();

  // ==========================================
  // CARREGAR DADOS
  // ==========================================

  const carregarDados = async () => {
    setErro(null);
    setCarregando(true);

    try {
      const [listaCidades, listaBloqueios] = await Promise.all([
        listarCidadesEntrega(),
        listarDatasBloqueadas(),
      ]);

      setCidades(listaCidades);
      setBloqueios(listaBloqueios);
    } catch (error) {
      console.error("Erro ao carregar bloqueios:", error);

      setErro("Não foi possível carregar as configurações de entrega.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  // ==========================================
  // CONTROLE DO MODAL
  // ==========================================

  useEffect(() => {
    if (!mostrarFormulario) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const controlarTeclado = (e) => {
      if (e.key === "Escape" && !salvando) {
        if (document.querySelector('[role="alertdialog"]')) return;
        setMostrarFormulario(false);
        setFormulario({ ...estadoInicial });
      }
    };

    document.addEventListener("keydown", controlarTeclado);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", controlarTeclado);
    };
  }, [mostrarFormulario, salvando]);

  const novoBloqueio = () => {
    setFormulario({ ...estadoInicial });
    setMostrarFormulario(true);
  };

  const cancelar = () => {
    if (salvando) return;

    setFormulario({ ...estadoInicial });
    setMostrarFormulario(false);
  };

  const atualizarCampo = (e) => {
    const { name, value } = e.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  };

  // ==========================================
  // VALIDAR DUPLICIDADE
  // ==========================================

  const bloqueioDuplicado = () =>
    bloqueios.some(
      (item) =>
        item.data_bloqueada === formulario.data_bloqueada &&
        String(item.cidade_id || "") === String(formulario.cidade_id || ""),
    );

  // ==========================================
  // SALVAR BLOQUEIO
  // ==========================================

  const salvarBloqueio = async (e) => {
    e.preventDefault();

    if (salvando) return;

    if (!formulario.data_bloqueada) {
      await alert({
        tipo: "aviso",
        titulo: "Data obrigatória",
        mensagem: "Selecione a data que deseja bloquear.",
      });
      return;
    }

    if (bloqueioDuplicado()) {
      await alert({
        tipo: "aviso",
        titulo: "Bloqueio existente",
        mensagem: "Já existe um bloqueio para essa cidade e data.",
      });
      return;
    }

    const cidadeSelecionada = cidades.find(
      (cidade) => String(cidade.id) === String(formulario.cidade_id),
    );

    const abrangencia = cidadeSelecionada
      ? `${cidadeSelecionada.cidade} - ${cidadeSelecionada.uf}`
      : "todas as cidades";

    const confirmado = await confirm({
      tipo: "aviso",
      titulo: "Confirmar bloqueio",
      mensagem: `Deseja bloquear as entregas em ${formatarData(
        formulario.data_bloqueada,
      )} para ${abrangencia}?`,
      textoConfirmar: "Sim, bloquear",
      textoCancelar: "Cancelar",
    });

    if (!confirmado) return;

    setSalvando(true);
    showLoading("Salvando bloqueio de entrega...");

    let erroOperacao = null;

    try {
      await cadastrarDataBloqueada(formulario);
    } catch (error) {
      console.error("Erro ao cadastrar bloqueio:", error);

      erroOperacao =
        error.code === "23505"
          ? "Essa data já está bloqueada para a abrangência selecionada."
          : error.message || "Não foi possível cadastrar o bloqueio.";
    } finally {
      hideLoading();
      setSalvando(false);
    }

    if (erroOperacao) {
      await alert({
        tipo: "erro",
        titulo: "Erro ao salvar",
        mensagem: erroOperacao,
      });
      return;
    }

    cancelar();
    await carregarDados();

    await alert({
      tipo: "sucesso",
      titulo: "Data bloqueada",
      mensagem: "A data foi adicionada à lista de bloqueios.",
    });
  };

  // ==========================================
  // REMOVER BLOQUEIO
  // ==========================================

  const removerBloqueio = async (bloqueio) => {
    if (removendo) return;

    const confirmado = await confirm({
      tipo: "aviso",
      titulo: "Remover bloqueio?",
      mensagem: `Deseja liberar novamente a data ${formatarData(
        bloqueio.data_bloqueada,
      )}?`,
      textoConfirmar: "Sim, remover",
      textoCancelar: "Cancelar",
    });

    if (!confirmado) return;

    setRemovendo(true);
    showLoading("Removendo bloqueio...");

    let erroOperacao = null;

    try {
      await excluirDataBloqueada(bloqueio.id);
    } catch (error) {
      console.error("Erro ao excluir bloqueio:", error);

      erroOperacao = error.message || "Não foi possível remover o bloqueio.";
    } finally {
      hideLoading();
      setRemovendo(false);
    }

    if (erroOperacao) {
      await alert({
        tipo: "erro",
        titulo: "Erro ao remover",
        mensagem: erroOperacao,
      });
      return;
    }

    await carregarDados();

    await alert({
      tipo: "sucesso",
      titulo: "Bloqueio removido",
      mensagem: "A data foi liberada novamente.",
    });
  };

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <div className="space-y-5 min-w-0">
      {/* CABEÇALHO */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Datas bloqueadas para entrega</h2>

          <p className="text-sm opacity-70 mt-1">
            Gerencie datas sem disponibilidade de entrega.
          </p>
        </div>

        <button
          type="button"
          onClick={novoBloqueio}
          className="bg-slate-950 hover:bg-slate-700 text-white rounded-lg px-4 py-2 flex items-center gap-2 cursor-pointer"
        >
          <FontAwesomeIcon icon={faPlus} />
          Novo bloqueio
        </button>
      </div>

      {erro && (
        <p role="alert" className="bg-red-100 text-red-700 rounded-lg p-3">
          {erro}
        </p>
      )}

      {/* ====================================== */}
      {/* LISTAGEM MOBILE */}
      {/* ====================================== */}

      <div className="sm:hidden space-y-3">
        {bloqueios.map((bloqueio) => (
          <article
            key={bloqueio.id}
            className="rounded-xl border border-slate-600 bg-[#292929] p-4 text-white"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-amber-400">
                  {formatarData(bloqueio.data_bloqueada)}
                </p>

                <p className="text-sm mt-2 break-words">
                  {bloqueio.cidade
                    ? `${bloqueio.cidade.cidade} - ${bloqueio.cidade.uf}`
                    : "Todas as cidades"}
                </p>

                <p className="text-xs text-slate-400 mt-2 break-words">
                  {bloqueio.motivo || "Motivo não informado"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => removerBloqueio(bloqueio)}
                disabled={removendo}
                aria-label={`Remover bloqueio de ${formatarData(
                  bloqueio.data_bloqueada,
                )}`}
                className="shrink-0 p-2 text-red-400 disabled:opacity-50"
              >
                <FontAwesomeIcon icon={faTrash} />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* ====================================== */}
      {/* LISTAGEM DESKTOP */}
      {/* ====================================== */}

      <div className="hidden sm:block border border-slate-600 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="p-3">Data</th>
                <th className="p-3">Abrangência</th>
                <th className="p-3">Motivo</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-600">
              {bloqueios.map((bloqueio) => (
                <tr key={bloqueio.id}>
                  <td className="p-3 font-medium whitespace-nowrap">
                    {formatarData(bloqueio.data_bloqueada)}
                  </td>

                  <td className="p-3">
                    {bloqueio.cidade
                      ? `${bloqueio.cidade.cidade} - ${bloqueio.cidade.uf}`
                      : "Todas as cidades"}
                  </td>

                  <td className="p-3">{bloqueio.motivo || "Não informado"}</td>

                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => removerBloqueio(bloqueio)}
                      disabled={removendo}
                      aria-label={`Remover bloqueio de ${formatarData(
                        bloqueio.data_bloqueada,
                      )}`}
                      className="text-red-500 hover:text-red-400 cursor-pointer p-2 disabled:opacity-50"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {carregando && (
        <p className="text-center py-6 opacity-70">
          Carregando datas bloqueadas...
        </p>
      )}

      {!carregando && !erro && bloqueios.length === 0 && (
        <p className="text-center py-8 opacity-70">Nenhuma data bloqueada.</p>
      )}

      {/* ====================================== */}
      {/* MODAL DE BLOQUEIO */}
      {/* ====================================== */}

      {mostrarFormulario && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) cancelar();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-bloqueio"
            className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#242424] border border-amber-500/30 shadow-2xl text-white"
          >
            {/* CABEÇALHO */}

            <div className="sticky top-0 z-10 bg-[#242424] border-b border-slate-600 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <FontAwesomeIcon
                  icon={faCalendarXmark}
                  className="text-amber-500 text-xl"
                />

                <h3 id="titulo-modal-bloqueio" className="text-lg font-bold">
                  Cadastrar bloqueio
                </h3>
              </div>

              <button
                type="button"
                onClick={cancelar}
                disabled={salvando}
                aria-label="Fechar formulário"
                className="p-2 text-slate-300 hover:text-white"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>

            {/* FORMULÁRIO */}

            <form onSubmit={salvarBloqueio} className="p-4 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* DATA */}

                <div>
                  <label className={labelClass}>Data bloqueada</label>

                  <input
                    type="date"
                    name="data_bloqueada"
                    value={formulario.data_bloqueada}
                    onChange={atualizarCampo}
                    className={inputClass}
                    required
                  />
                </div>

                {/* CIDADE */}

                <div>
                  <label className={labelClass}>Abrangência</label>

                  <select
                    name="cidade_id"
                    value={formulario.cidade_id}
                    onChange={atualizarCampo}
                    className={inputClass}
                  >
                    <option value="">Todas as cidades</option>

                    {cidades.map((cidade) => (
                      <option key={cidade.id} value={cidade.id}>
                        {cidade.cidade} - {cidade.uf}
                      </option>
                    ))}
                  </select>
                </div>

                {/* MOTIVO */}

                <div className="sm:col-span-2">
                  <label className={labelClass}>Motivo do bloqueio</label>

                  <textarea
                    name="motivo"
                    value={formulario.motivo}
                    onChange={atualizarCampo}
                    placeholder="Ex: Feriado, recesso ou indisponibilidade de entregas..."
                    rows={3}
                    maxLength={300}
                    className={`${inputClass} resize-y`}
                  />

                  <p className="text-xs text-slate-400 mt-1 text-right">
                    {formulario.motivo.length}/300
                  </p>
                </div>
              </div>

              {/* BOTÕES */}

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-slate-600 pt-4">
                <button
                  type="button"
                  onClick={cancelar}
                  disabled={salvando}
                  className="border border-slate-500 rounded-lg px-5 py-2.5 cursor-pointer"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvando}
                  className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-5 py-2.5 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <FontAwesomeIcon icon={faFloppyDisk} />

                  {salvando ? "Salvando..." : "Salvar bloqueio"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default RegrasEntrega;
