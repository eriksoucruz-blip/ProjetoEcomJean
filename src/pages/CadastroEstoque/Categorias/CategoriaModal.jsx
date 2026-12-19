import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import TiposCategoria from "./Tipos/TiposCategoria";
import AtributosCategoria from "./Atributos/AtributosCategoria";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faLayerGroup,
  faList,
  faSliders,
  faFloppyDisk,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

// ==========================================
// UTILITÁRIOS
// ==========================================

const gerarSlug = (texto) =>
  String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// ==========================================
// COMPONENTE
// ==========================================

const CategoriaModal = ({
  categoria,
  tiposIniciais = [],
  atributosDisponiveis = [],
  configuracoesIniciais = [],
  onFechar,
  onSalvar,
  salvando = false,
}) => {
  // ========================================
  // ESTADOS
  // ========================================

  const [formulario, setFormulario] = useState(() => ({
    id: categoria?.id ?? null,
    nome: categoria?.nome ?? "",
    slug: categoria?.slug ?? "",
    ativo: categoria?.ativo ?? true,
    ordem: categoria?.ordem ?? 0,
    mostrar_filtro: categoria?.mostrar_filtro ?? true,
    destacar_filtro: categoria?.destacar_filtro ?? false,
  }));

  const [tipos, setTipos] = useState(tiposIniciais);

  const [configuracoes, setConfiguracoes] = useState(configuracoesIniciais);

  const [secaoAtiva, setSecaoAtiva] = useState("identificacao");

  const [erro, setErro] = useState("");

  const modalRef = useRef(null);
  const nomeRef = useRef(null);

  // ========================================
  // CONTROLE DO MODAL
  // ========================================

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;
    const focoAnterior = document.activeElement;

    document.body.style.overflow = "hidden";

    nomeRef.current?.focus();

    const controlarTeclado = (e) => {
      if (e.key === "Escape" && !salvando) {
        e.preventDefault();
        onFechar();
      }

      if (e.key !== "Tab") return;

      const controles = Array.from(
        modalRef.current?.querySelectorAll(
          `
          input:not([disabled]),
          select:not([disabled]),
          textarea:not([disabled]),
          button:not([disabled])
          `,
        ) || [],
      ).filter((elemento) => elemento.getClientRects().length > 0);

      if (!controles.length) return;

      const primeiro = controles[0];
      const ultimo = controles[controles.length - 1];

      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener("keydown", controlarTeclado);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", controlarTeclado);
      focoAnterior?.focus?.();
    };
  }, [onFechar, salvando]);

  // ========================================
  // ATUALIZAR CAMPOS
  // ========================================

  const atualizarCampo = (campo, valor) => {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  const alterarNome = (nome) => {
    setFormulario((anterior) => ({
      ...anterior,
      nome,
      slug: anterior.id ? anterior.slug : gerarSlug(nome),
    }));
  };

  // ========================================
  // VALIDAR E SALVAR
  // ========================================

  const enviar = async (e) => {
    e.preventDefault();

    if (salvando) return;

    const nome = formulario.nome.trim();
    const slug = formulario.slug.trim();
    const ordem = Number(formulario.ordem);

    if (nome.length < 2 || nome.length > 80) {
      setErro("O nome deve ter entre 2 e 80 caracteres.");
      setSecaoAtiva("identificacao");
      return;
    }

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      setErro("Identificador inválido.");
      setSecaoAtiva("identificacao");
      return;
    }

    if (!Number.isSafeInteger(ordem) || ordem < 0) {
      setErro("Informe uma ordem válida.");
      setSecaoAtiva("identificacao");
      return;
    }

    // Validar tipos
    for (const tipo of tipos) {
      if (
        !tipo.nome?.trim() ||
        !tipo.slug ||
        !Number.isSafeInteger(Number(tipo.ordem))
      ) {
        setErro("Existem tipos com informações inválidas.");
        setSecaoAtiva("tipos");
        return;
      }
    }

    setErro("");

    // Enviar todas as configurações para o componente pai.
    await onSalvar({
      categoria: {
        ...formulario,
        nome,
        slug,
        ordem,
      },
      tipos: tipos.map((tipo) => ({
        id: tipo.id ?? null,
        nome: tipo.nome.trim(),
        slug: tipo.slug,
        ativo: Boolean(tipo.ativo),
        ordem: Number(tipo.ordem),
      })),
      atributos: atributosDisponiveis.map((atributo) => {
        const configuracao = configuracoes.find(
          (item) => Number(item.atributo_id) === Number(atributo.id),
        );

        const disponivel = configuracao?.disponivel === true;

        return {
          atributo_id: atributo.id,
          disponivel,
          gera_variacao: false,
          obrigatorio: disponivel && configuracao?.obrigatorio === true,
          ordem: Number(configuracao?.ordem ?? atributo.ordem ?? 0),
        };
      }),
    });
  };

  // ========================================
  // CLASSES
  // ========================================

  const inputClass =
    "mt-2 block w-full rounded-lg border border-slate-500 bg-[#242424] p-3 text-white outline-none focus:ring-2 focus:ring-amber-500";

  const secoes = [
    {
      id: "identificacao",
      nome: "Categoria",
      icone: faLayerGroup,
    },
    {
      id: "tipos",
      nome: "Tipos",
      icone: faList,
    },
    {
      id: "atributos",
      nome: "Características",
      icone: faSliders,
    },
  ];

  // ========================================
  // INTERFACE
  // ========================================

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !salvando) {
          onFechar();
        }
      }}
    >
      <section
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-categoria"
        className="
          w-full max-w-3xl
          max-h-[94dvh]
          flex flex-col
          overflow-hidden
          rounded-2xl
          border border-amber-500/30
          bg-[#292929]
          text-white
          shadow-2xl
        "
      >
        {/* CABEÇALHO */}

        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 sm:px-6 py-4 shrink-0">
          <div className="min-w-0">
            <h2 id="titulo-categoria" className="text-lg sm:text-xl font-bold">
              {formulario.id ? "Configurar categoria" : "Nova categoria"}
            </h2>

            <p className="text-xs text-slate-400 mt-1">
              Configure os tipos e características dos produtos.
            </p>
          </div>

          <button
            type="button"
            onClick={onFechar}
            disabled={salvando}
            aria-label="Fechar"
            className="shrink-0 p-2 text-slate-300 hover:text-white disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        {/* NAVEGAÇÃO INTERNA */}

        <div className="grid grid-cols-3 gap-2 border-b border-white/10 p-3 shrink-0">
          {secoes.map((secao) => (
            <button
              key={secao.id}
              type="button"
              onClick={() => {
                setSecaoAtiva(secao.id);
                setErro("");
              }}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-[11px] sm:text-sm font-semibold transition ${
                secaoAtiva === secao.id
                  ? "bg-amber-600 text-white"
                  : "bg-[#353537] text-slate-300 hover:bg-white/10"
              }`}
            >
              <FontAwesomeIcon icon={secao.icone} />
              {secao.nome}
            </button>
          ))}
        </div>

        {/* FORMULÁRIO */}

        <form onSubmit={enviar} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
            {/* IDENTIFICAÇÃO */}

            {secaoAtiva === "identificacao" && (
              <div className="space-y-4">
                <label className="block text-sm">
                  Nome da categoria
                  <input
                    ref={nomeRef}
                    required
                    minLength={2}
                    maxLength={80}
                    value={formulario.nome}
                    onChange={(e) => alterarNome(e.target.value)}
                    className={inputClass}
                    disabled={salvando}
                  />
                </label>

                <label className="block text-sm">
                  Identificador
                  <input
                    required
                    value={formulario.slug}
                    readOnly={Boolean(formulario.id)}
                    onChange={(e) =>
                      atualizarCampo("slug", gerarSlug(e.target.value))
                    }
                    className={inputClass}
                    disabled={salvando}
                  />
                </label>

                <label className="block text-sm">
                  Ordem de exibição
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={formulario.ordem}
                    onChange={(e) => atualizarCampo("ordem", e.target.value)}
                    className={inputClass}
                    disabled={salvando}
                  />
                </label>

                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={formulario.ativo}
                    onChange={(e) => atualizarCampo("ativo", e.target.checked)}
                    className="h-5 w-5 accent-amber-500"
                    disabled={salvando}
                  />
                  Categoria ativa
                </label>
                <div className="border-t border-white/10 pt-4 space-y-4">
                  <h3 className="text-sm font-semibold text-amber-400">
                    Exibição no filtro da vitrine
                  </h3>
                  <label className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={formulario.mostrar_filtro}
                      disabled={salvando}
                      onChange={(e) =>
                        setFormulario((a) => ({
                          ...a,
                          mostrar_filtro: e.target.checked,
                          destacar_filtro: e.target.checked
                            ? a.destacar_filtro
                            : false,
                        }))
                      }
                      className="h-5 w-5 accent-amber-500"
                    />{" "}
                    Mostrar categoria no filtro
                  </label>
                  <label className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={formulario.destacar_filtro}
                      disabled={salvando || !formulario.mostrar_filtro}
                      onChange={(e) =>
                        atualizarCampo("destacar_filtro", e.target.checked)
                      }
                      className="h-5 w-5 accent-amber-500"
                    />{" "}
                    Destacar na barra principal
                  </label>
                  <p className="text-xs text-slate-400">
                    Até duas categorias destacadas; as demais ficam em Outros.
                  </p>
                </div>
              </div>
            )}

            {/* TIPOS */}

            {secaoAtiva === "tipos" && (
              <TiposCategoria
                tipos={tipos}
                onChange={setTipos}
                desabilitado={salvando}
              />
            )}

            {/* ATRIBUTOS */}

            {secaoAtiva === "atributos" && (
              <AtributosCategoria
                atributos={atributosDisponiveis}
                configuracoes={configuracoes}
                onChange={setConfiguracoes}
                desabilitado={salvando}
              />
            )}

            {erro && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-300"
              >
                {erro}
              </p>
            )}
          </div>

          {/* RODAPÉ FIXO DO MODAL */}

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-white/10 p-4 sm:px-6 shrink-0">
            <button
              type="button"
              onClick={onFechar}
              disabled={salvando}
              className="rounded-lg border border-slate-500 px-5 py-2.5 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={salvando}
              className="rounded-lg bg-amber-600 px-5 py-2.5 font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <FontAwesomeIcon icon={faFloppyDisk} />

              {salvando ? "Salvando..." : "Salvar configurações"}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
};

export default CategoriaModal;
