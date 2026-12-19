import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faPen,
  faCheck,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

const gerarSlug = (texto) =>
  String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const TiposCategoria = ({ tipos = [], onChange, desabilitado = false }) => {
  const [novoNome, setNovoNome] = useState("");
  const [editando, setEditando] = useState(null);
  const [nomeEditando, setNomeEditando] = useState("");
  const [erro, setErro] = useState("");

  const adicionar = () => {
    const nome = novoNome.trim();
    const slug = gerarSlug(nome);

    if (nome.length < 2 || nome.length > 80 || !slug) {
      setErro("Informe um nome entre 2 e 80 caracteres.");
      return;
    }

    if (tipos.some((tipo) => tipo.slug === slug)) {
      setErro("Este tipo já está cadastrado na categoria.");
      return;
    }

    const maiorOrdem = tipos.reduce(
      (maior, tipo) => Math.max(maior, Number(tipo.ordem) || 0),
      0,
    );

    onChange([
      ...tipos,
      {
        id: null,
        chaveLocal: crypto.randomUUID(),
        nome,
        slug,
        ativo: true,
        ordem: maiorOrdem + 1,
      },
    ]);

    setNovoNome("");
    setErro("");
  };

  const atualizarTipo = (chave, alteracoes) => {
    onChange(
      tipos.map((tipo) =>
        (tipo.id ?? tipo.chaveLocal) === chave
          ? { ...tipo, ...alteracoes }
          : tipo,
      ),
    );
  };

  const salvarEdicao = (tipo) => {
    const nome = nomeEditando.trim();

    if (nome.length < 2 || nome.length > 80) {
      setErro("Informe um nome entre 2 e 80 caracteres.");
      return;
    }

    const chave = tipo.id ?? tipo.chaveLocal;

    // Preserva o slug de tipos já cadastrados.
    const slug = tipo.id ? tipo.slug : gerarSlug(nome);

    if (
      tipos.some(
        (outro) =>
          (outro.id ?? outro.chaveLocal) !== chave && outro.slug === slug,
      )
    ) {
      setErro("Já existe um tipo com esse identificador.");
      return;
    }

    atualizarTipo(chave, { nome, slug });
    setEditando(null);
    setErro("");
  };

  return (
    <section className="space-y-4">
      <div>
        <h3 className="font-bold text-lg text-white">Tipos de produtos</h3>
        <p className="text-xs text-slate-400 mt-1">
          Cadastre os tipos disponíveis nesta categoria.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={novoNome}
          disabled={desabilitado}
          maxLength={80}
          onChange={(e) => setNovoNome(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              adicionar();
            }
          }}
          placeholder="Ex: Anel, Colar, Smartwatch..."
          aria-label="Novo tipo de produto"
          className="flex-1 min-w-0 rounded-lg border border-slate-500 bg-[#242424] p-3 text-white"
        />

        <button
          type="button"
          disabled={desabilitado || !novoNome.trim()}
          onClick={adicionar}
          className="rounded-lg bg-amber-600 px-4 py-2.5 text-white disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <FontAwesomeIcon icon={faPlus} />
          Adicionar
        </button>
      </div>

      {erro && (
        <p role="alert" className="text-sm text-red-300">
          {erro}
        </p>
      )}

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {tipos.map((tipo) => {
          const chave = tipo.id ?? tipo.chaveLocal;
          const emEdicao = editando === chave;

          return (
            <div
              key={chave}
              className="rounded-lg border border-white/15 bg-[#242424] p-3"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-0">
                  {emEdicao ? (
                    <input
                      autoFocus
                      value={nomeEditando}
                      maxLength={80}
                      disabled={desabilitado}
                      onChange={(e) => setNomeEditando(e.target.value)}
                      className="w-full rounded-lg border border-amber-500 bg-[#292929] p-2 text-white"
                    />
                  ) : (
                    <>
                      <p className="font-semibold text-white">{tipo.nome}</p>
                      <p className="text-xs text-slate-400">{tipo.slug}</p>
                    </>
                  )}
                </div>

                {emEdicao ? (
                  <>
                    <button
                      type="button"
                      disabled={desabilitado}
                      onClick={() => salvarEdicao(tipo)}
                      aria-label="Salvar edição"
                      className="text-green-400 p-2"
                    >
                      <FontAwesomeIcon icon={faCheck} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditando(null)}
                      aria-label="Cancelar edição"
                      className="text-slate-300 p-2"
                    >
                      <FontAwesomeIcon icon={faXmark} />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={desabilitado}
                    onClick={() => {
                      setEditando(chave);
                      setNomeEditando(tipo.nome);
                    }}
                    aria-label={`Editar ${tipo.nome}`}
                    className="text-amber-400 p-2"
                  >
                    <FontAwesomeIcon icon={faPen} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={tipo.ativo}
                    disabled={desabilitado}
                    onChange={(e) =>
                      atualizarTipo(chave, {
                        ativo: e.target.checked,
                      })
                    }
                    className="accent-amber-500"
                  />
                  Tipo ativo
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-300">
                  Ordem
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={tipo.ordem}
                    disabled={desabilitado}
                    onChange={(e) =>
                      atualizarTipo(chave, {
                        ordem: e.target.value,
                      })
                    }
                    className="w-16 rounded border border-slate-500 bg-[#292929] p-1.5 text-white"
                  />
                </label>
              </div>
            </div>
          );
        })}

        {tipos.length === 0 && (
          <p className="text-sm text-slate-400 py-3">Nenhum tipo adicionado.</p>
        )}
      </div>
    </section>
  );
};

export default TiposCategoria;
