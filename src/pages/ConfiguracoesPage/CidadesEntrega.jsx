import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faPlus,
  faPen,
  faFloppyDisk,
  faMagnifyingGlass,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import {
  listarCidadesEntrega,
  salvarCidadeEntrega,
} from "../../services/configuracoesService";

import { useLoading } from "../../contexts/LoadingContext";
import { useAlert } from "../../contexts/AlertContext";

const diasSemana = [
  { valor: 0, nome: "Domingo" },
  { valor: 1, nome: "Segunda-feira" },
  { valor: 2, nome: "Terça-feira" },
  { valor: 3, nome: "Quarta-feira" },
  { valor: 4, nome: "Quinta-feira" },
  { valor: 5, nome: "Sexta-feira" },
  { valor: 6, nome: "Sábado" },
];

const estadoInicial = {
  codigo_ibge: "",
  cidade: "",
  uf: "RJ",
  ativo: true,
  frete_gratis: true,
  dia_entrega: 6,
  dia_limite: 4,
  horario_limite: "18:00",
  fuso_horario: "America/Sao_Paulo",
};

const inputClass =
  "w-full min-w-0 border border-slate-500 rounded-lg px-3 py-2.5 bg-[#292929] text-white outline-none focus:ring-2 focus:ring-amber-500";

const labelClass = "block text-sm font-medium text-slate-200 mb-1";

const nomeDia = (valor) =>
  diasSemana.find((dia) => dia.valor === Number(valor))?.nome || "-";

const CidadesEntrega = () => {
  const [cidades, setCidades] = useState([]);
  const [cidadeEditando, setCidadeEditando] = useState(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cepConsulta, setCepConsulta] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [consultandoCep, setConsultandoCep] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);

  const { showLoading, hideLoading } = useLoading();
  const { alert, confirm } = useAlert();

  // ==========================================
  // CONSULTAR CIDADES
  // ==========================================

  const carregarCidades = async () => {
    setErro(null);
    setCarregando(true);

    try {
      const dados = await listarCidadesEntrega();
      setCidades(dados);
    } catch (error) {
      console.error("Erro ao carregar cidades:", error);
      setErro("Não foi possível consultar as cidades.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarCidades();
  }, []);

  // ==========================================
  // CONTROLE DO MODAL
  // ==========================================

  useEffect(() => {
    if (!mostrarFormulario) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const controlarTeclado = (e) => {
      if (e.key === "Escape" && !salvando && !consultandoCep) {
        // Não fecha o formulário enquanto um AlertDialog estiver aberto.
        if (document.querySelector('[role="alertdialog"]')) return;
        setMostrarFormulario(false);
        setCidadeEditando(null);
      }
    };

    document.addEventListener("keydown", controlarTeclado);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", controlarTeclado);
    };
  }, [mostrarFormulario, salvando, consultandoCep]);

  const novaCidade = () => {
    setCepConsulta("");
    setCidadeEditando({ ...estadoInicial });
    setMostrarFormulario(true);
  };

  const editarCidade = (cidade) => {
    setCepConsulta("");

    setCidadeEditando({
      ...cidade,
      horario_limite: cidade.horario_limite?.slice(0, 5) || "18:00",
    });

    setMostrarFormulario(true);
  };

  const cancelar = () => {
    if (salvando || consultandoCep) return;

    setCidadeEditando(null);
    setCepConsulta("");
    setMostrarFormulario(false);
  };

  // ==========================================
  // ATUALIZAR CAMPOS
  // ==========================================

  const atualizarCampo = (e) => {
    const { name, value, type, checked } = e.target;

    setCidadeEditando((anterior) => ({
      ...anterior,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const atualizarCep = (valor) => {
    const numeros = valor.replace(/\D/g, "").slice(0, 8);

    setCepConsulta(
      numeros.length > 5
        ? `${numeros.slice(0, 5)}-${numeros.slice(5)}`
        : numeros,
    );
  };

  // ==========================================
  // CONSULTAR CEP
  // ==========================================

  const consultarCEP = async () => {
    if (consultandoCep) return;

    const cepLimpo = cepConsulta.replace(/\D/g, "");

    if (cepLimpo.length !== 8) {
      await alert({
        tipo: "aviso",
        titulo: "CEP inválido",
        mensagem: "Informe um CEP com 8 números.",
      });
      return;
    }

    setConsultandoCep(true);
    showLoading("Consultando município pelo CEP...");

    let erroConsulta = null;
    let municipio = null;

    try {
      const response = await fetch(
        `https://viacep.com.br/ws/${cepLimpo}/json/`,
        {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(12000),
        },
      );

      if (!response.ok) {
        throw new Error(`Falha na consulta. HTTP ${response.status}.`);
      }

      const dados = await response.json();

      if (dados.erro === true) {
        throw new Error("O CEP informado não foi encontrado.");
      }

      if (!dados.ibge || !dados.localidade || !dados.uf) {
        throw new Error("A consulta não retornou todos os dados do município.");
      }

      municipio = {
        codigo_ibge: String(dados.ibge).trim(),
        cidade: dados.localidade.trim(),
        uf: dados.uf.trim().toUpperCase(),
      };

      const existente = cidades.find(
        (item) => String(item.codigo_ibge) === municipio.codigo_ibge,
      );

      if (existente && existente.id !== cidadeEditando?.id) {
        throw new Error(
          `${municipio.cidade} - ${municipio.uf} já está cadastrada. Utilize Editar na listagem.`,
        );
      }

      setCidadeEditando((anterior) => ({
        ...anterior,
        ...municipio,
      }));
    } catch (error) {
      console.error("Erro ao consultar CEP:", error);

      erroConsulta =
        error.name === "TimeoutError"
          ? "A consulta demorou demais. Tente novamente."
          : error.message || "Não foi possível consultar o CEP.";
    } finally {
      hideLoading();
      setConsultandoCep(false);
    }

    if (erroConsulta) {
      await alert({
        tipo: "erro",
        titulo: "Erro na consulta",
        mensagem: erroConsulta,
      });
      return;
    }

    if (municipio) {
      await alert({
        tipo: "sucesso",
        titulo: "Município identificado",
        mensagem: `${municipio.cidade} - ${municipio.uf}`,
      });
    }
  };

  // ==========================================
  // SALVAR CIDADE
  // ==========================================

  const salvar = async (e) => {
    e.preventDefault();

    if (!cidadeEditando || salvando) return;

    if (
      !/^\d{7}$/.test(String(cidadeEditando.codigo_ibge || "")) ||
      !cidadeEditando.cidade?.trim() ||
      !/^[A-Za-z]{2}$/.test(cidadeEditando.uf || "")
    ) {
      await alert({
        tipo: "aviso",
        titulo: "Município não identificado",
        mensagem: "Consulte um CEP válido antes de salvar.",
      });
      return;
    }

    const confirmado = await confirm({
      titulo: "Confirmar configuração",
      mensagem: `Deseja salvar as regras de entrega para ${cidadeEditando.cidade} - ${cidadeEditando.uf}?`,
      textoConfirmar: "Sim, salvar",
      textoCancelar: "Cancelar",
    });

    if (!confirmado) return;

    setSalvando(true);
    showLoading("Salvando configurações de entrega...");

    let erroSalvar = null;

    try {
      await salvarCidadeEntrega(cidadeEditando);
    } catch (error) {
      console.error("Erro ao salvar cidade:", error);

      erroSalvar =
        error.code === "23505"
          ? "Este município já está cadastrado."
          : error.message || "Não foi possível salvar a cidade.";
    } finally {
      hideLoading();
      setSalvando(false);
    }

    if (erroSalvar) {
      await alert({
        tipo: "erro",
        titulo: "Erro ao salvar",
        mensagem: erroSalvar,
      });
      return;
    }

    cancelar();
    await carregarCidades();

    await alert({
      tipo: "sucesso",
      titulo: "Configuração salva",
      mensagem: "As regras de entrega foram salvas com sucesso.",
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
          <h2 className="text-xl font-bold">Cidades e regras de entrega</h2>

          <p className="text-sm opacity-70 mt-1">
            Configure as cidades atendidas e seus prazos.
          </p>
        </div>

        <button
          type="button"
          onClick={novaCidade}
          className="bg-slate-950 hover:bg-slate-700 text-white rounded-lg px-4 py-2 flex items-center gap-2 cursor-pointer"
        >
          <FontAwesomeIcon icon={faPlus} />
          Nova cidade
        </button>
      </div>

      {erro && (
        <p role="alert" className="bg-red-100 text-red-700 p-3 rounded-lg">
          {erro}
        </p>
      )}

      {/* ====================================== */}
      {/* LISTAGEM MOBILE */}
      {/* ====================================== */}

      <div className="sm:hidden space-y-3">
        {cidades.map((cidade) => (
          <article
            key={cidade.id}
            className="rounded-xl border border-slate-600 bg-[#292929] p-4 space-y-4 text-white"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-bold text-base break-words">
                  {cidade.cidade} - {cidade.uf}
                </h3>

                <p className="text-xs text-slate-400 mt-1">
                  IBGE: {cidade.codigo_ibge}
                </p>
              </div>

              <button
                type="button"
                onClick={() => editarCidade(cidade)}
                aria-label={`Editar ${cidade.cidade}`}
                className="shrink-0 text-amber-400 p-2"
              >
                <FontAwesomeIcon icon={faPen} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-4 text-sm">
              <div>
                <p className="text-xs text-slate-400">Frete</p>
                <p className="font-semibold mt-1">
                  {cidade.ativo && cidade.frete_gratis ? "Grátis" : "Cotação"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Status</p>

                <span
                  className={`inline-block mt-1 px-2 py-1 rounded-full text-xs font-semibold ${
                    cidade.ativo
                      ? "bg-green-900/50 text-green-300"
                      : "bg-red-900/50 text-red-300"
                  }`}
                >
                  {cidade.ativo ? "Ativa" : "Inativa"}
                </span>
              </div>

              <div>
                <p className="text-xs text-slate-400">Entrega</p>
                <p className="mt-1">{nomeDia(cidade.dia_entrega)}</p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Fechamento</p>
                <p className="mt-1">{nomeDia(cidade.dia_limite)}</p>
                <p className="text-xs text-amber-400 mt-1">
                  {cidade.horario_limite?.slice(0, 5)}
                </p>
              </div>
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
                <th className="p-3">Cidade</th>
                <th className="p-3">Frete</th>
                <th className="p-3">Entrega</th>
                <th className="p-3">Fechamento</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-600">
              {cidades.map((cidade) => (
                <tr key={cidade.id}>
                  <td className="p-3">
                    <p className="font-semibold">
                      {cidade.cidade} - {cidade.uf}
                    </p>

                    <p className="text-xs opacity-60">
                      IBGE: {cidade.codigo_ibge}
                    </p>
                  </td>

                  <td className="p-3">
                    {cidade.ativo && cidade.frete_gratis ? "Grátis" : "Cotação"}
                  </td>

                  <td className="p-3">{nomeDia(cidade.dia_entrega)}</td>

                  <td className="p-3">
                    {nomeDia(cidade.dia_limite)}

                    <span className="block text-xs opacity-60">
                      {cidade.horario_limite?.slice(0, 5)}
                    </span>
                  </td>

                  <td className="p-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        cidade.ativo
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {cidade.ativo ? "Ativa" : "Inativa"}
                    </span>
                  </td>

                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => editarCidade(cidade)}
                      aria-label={`Editar ${cidade.cidade}`}
                      className="text-amber-500 hover:text-amber-400 cursor-pointer p-2"
                    >
                      <FontAwesomeIcon icon={faPen} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {carregando && (
        <p className="text-center py-6 opacity-70">Carregando cidades...</p>
      )}

      {!carregando && cidades.length === 0 && !erro && (
        <p className="text-center py-6 opacity-70">
          Nenhuma cidade cadastrada.
        </p>
      )}

      {/* ====================================== */}
      {/* MODAL DE CADASTRO / EDIÇÃO */}
      {/* ====================================== */}

      {mostrarFormulario && cidadeEditando && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) cancelar();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-cidade"
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#242424] border border-amber-500/30 shadow-2xl text-white"
          >
            {/* CABEÇALHO DO MODAL */}

            <div className="sticky top-0 z-10 bg-[#242424] border-b border-slate-600 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
              <h3 id="titulo-modal-cidade" className="text-lg font-bold">
                {cidadeEditando.id ? "Editar cidade" : "Cadastrar cidade"}
              </h3>

              <button
                type="button"
                onClick={cancelar}
                disabled={salvando || consultandoCep}
                aria-label="Fechar formulário"
                className="p-2 text-slate-300 hover:text-white"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>

            {/* FORMULÁRIO */}

            <form onSubmit={salvar} className="p-4 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* CONSULTA CEP */}

                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Consultar município pelo CEP
                  </label>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cepConsulta}
                      onChange={(e) => atualizarCep(e.target.value)}
                      placeholder="00000-000"
                      maxLength={9}
                      className={inputClass}
                    />

                    <button
                      type="button"
                      onClick={consultarCEP}
                      disabled={consultandoCep || salvando}
                      className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-5 py-2.5 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <FontAwesomeIcon icon={faMagnifyingGlass} />
                      Consultar
                    </button>
                  </div>

                  <p className="text-xs text-slate-400 mt-2">
                    O CEP identifica o município. As regras serão aplicadas à
                    cidade inteira.
                  </p>
                </div>

                {/* DADOS IDENTIFICADOS */}

                <div>
                  <label className={labelClass}>Código IBGE</label>

                  <input
                    value={cidadeEditando.codigo_ibge}
                    readOnly
                    className={`${inputClass} opacity-70`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Cidade</label>

                  <input
                    value={cidadeEditando.cidade}
                    readOnly
                    className={`${inputClass} opacity-70`}
                  />
                </div>

                <div>
                  <label className={labelClass}>UF</label>

                  <input
                    value={cidadeEditando.uf}
                    readOnly
                    className={`${inputClass} opacity-70`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Fuso horário</label>

                  <input
                    name="fuso_horario"
                    value={cidadeEditando.fuso_horario}
                    onChange={atualizarCampo}
                    className={inputClass}
                    required
                  />
                </div>

                {/* REGRAS */}

                <div>
                  <label className={labelClass}>Dia da entrega</label>

                  <select
                    name="dia_entrega"
                    value={cidadeEditando.dia_entrega}
                    onChange={atualizarCampo}
                    className={inputClass}
                  >
                    {diasSemana.map((dia) => (
                      <option key={dia.valor} value={dia.valor}>
                        {dia.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Dia limite</label>

                  <select
                    name="dia_limite"
                    value={cidadeEditando.dia_limite}
                    onChange={atualizarCampo}
                    className={inputClass}
                  >
                    {diasSemana.map((dia) => (
                      <option key={dia.valor} value={dia.valor}>
                        {dia.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Horário limite</label>

                  <input
                    type="time"
                    name="horario_limite"
                    value={cidadeEditando.horario_limite}
                    onChange={atualizarCampo}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {/* STATUS */}

              <div className="border-t border-slate-600 pt-5 flex flex-col sm:flex-row gap-4 sm:gap-6">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="ativo"
                    checked={cidadeEditando.ativo}
                    onChange={atualizarCampo}
                    className="w-5 h-5 accent-amber-500"
                  />
                  Cidade ativa
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="frete_gratis"
                    checked={cidadeEditando.frete_gratis}
                    onChange={atualizarCampo}
                    className="w-5 h-5 accent-amber-500"
                  />
                  Frete grátis
                </label>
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
                  disabled={salvando || consultandoCep}
                  className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-5 py-2.5 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <FontAwesomeIcon icon={faFloppyDisk} />
                  {salvando ? "Salvando..." : "Salvar cidade"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default CidadesEntrega;
