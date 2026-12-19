import { useCallback, useEffect, useState } from "react";

import CategoriaCard from "./CategoriaCard";
import CategoriaModal from "./CategoriaModal";

import {
  listarCategorias,
  listarAtributosProdutos,
  consultarConfiguracaoCategoria,
  salvarConfiguracaoCategoria,
} from "../../../services/categoriasService";

import { useAlert } from "../../../contexts/AlertContext";
import { useLoading } from "../../../contexts/LoadingContext";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faPlus, faPen } from "@fortawesome/free-solid-svg-icons";

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

const CategoriasProdutos = () => {
  // ========================================
  // ESTADOS
  // ========================================

  const [categorias, setCategorias] = useState([]);
  const [atributosDisponiveis, setAtributosDisponiveis] = useState([]);

  const [tiposIniciais, setTiposIniciais] = useState([]);
  const [configuracoesIniciais, setConfiguracoesIniciais] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [carregandoModal, setCarregandoModal] = useState(false);

  const [erro, setErro] = useState("");

  const [categoriaEditando, setCategoriaEditando] = useState(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // ========================================
  // CONTEXTOS
  // ========================================

  const { alert } = useAlert();

  const { showLoading, hideLoading } = useLoading();

  // ========================================
  // CARREGAR CATEGORIAS E ATRIBUTOS
  // ========================================

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const [listaCategorias, listaAtributos] = await Promise.all([
        listarCategorias(),
        listarAtributosProdutos(),
      ]);

      setCategorias(listaCategorias);
      setAtributosDisponiveis(listaAtributos);
    } catch (error) {
      console.error("Erro ao carregar categorias:", error);

      setErro(error.message || "Não foi possível carregar as categorias.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // ========================================
  // ABRIR NOVA CATEGORIA
  // ========================================

  const abrirNovo = () => {
    if (salvando || carregandoModal) return;

    setCategoriaEditando(null);
    setTiposIniciais([]);
    setConfiguracoesIniciais([]);

    setModalAberto(true);
  };

  // ========================================
  // ABRIR EDIÇÃO
  // ========================================

  const abrirEdicao = async (categoria) => {
    if (salvando || carregandoModal) return;

    setCarregandoModal(true);

    showLoading("Carregando configuração da categoria...");

    let configuracao = null;
    let erroConsulta = null;

    try {
      configuracao = await consultarConfiguracaoCategoria(categoria.id);
    } catch (error) {
      console.error("Erro ao consultar configuração:", error);

      erroConsulta =
        error.message || "Não foi possível carregar a configuração.";
    } finally {
      hideLoading();
      setCarregandoModal(false);
    }

    if (erroConsulta) {
      await alert({
        tipo: "erro",
        titulo: "Erro na consulta",
        mensagem: erroConsulta,
      });

      return;
    }

    setCategoriaEditando(categoria);
    setTiposIniciais(configuracao.tipos);
    setConfiguracoesIniciais(configuracao.configuracoes);

    setModalAberto(true);
  };

  // ========================================
  // FECHAR MODAL
  // ========================================

  const fecharModal = () => {
    if (salvando) return;

    setModalAberto(false);
  };

  // ========================================
  // SALVAR CONFIGURAÇÃO
  // ========================================

  const salvar = async (dados) => {
    if (salvando) return;

    setSalvando(true);

    showLoading("Salvando configurações da categoria...");

    let erroSalvar = null;
    let categoriaId = null;

    try {
      categoriaId = await salvarConfiguracaoCategoria(dados);

      await carregar();

      setModalAberto(false);
    } catch (error) {
      console.error("Erro ao salvar categoria:", error);

      erroSalvar =
        error.code === "23505"
          ? "Já existe um registro com esse nome ou identificador."
          : error.message || "Não foi possível salvar as configurações.";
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

    await alert({
      tipo: "sucesso",
      titulo: "Categoria configurada",
      mensagem:
        `As configurações da categoria foram salvas com sucesso. ` +
        `Registro: ${categoriaId}.`,
    });
  };

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <div className="space-y-5 min-w-0">
      {/* CABEÇALHO */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Categorias de produtos</h2>

          <p className="text-sm opacity-70 mt-1">
            Gerencie categorias, tipos e características dos produtos.
          </p>
        </div>

        <button
          type="button"
          onClick={abrirNovo}
          disabled={carregando || carregandoModal || salvando}
          className="rounded-lg bg-slate-950 px-4 py-2 text-white hover:bg-slate-700 flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <FontAwesomeIcon icon={faPlus} />
          Nova categoria
        </button>
      </div>

      {/* ERRO */}

      {erro && (
        <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-700">
          {erro}
        </p>
      )}

      {/* LISTAGEM MOBILE */}

      <div className="sm:hidden space-y-3">
        {categorias.map((categoria) => (
          <CategoriaCard
            key={categoria.id}
            categoria={categoria}
            onEditar={abrirEdicao}
          />
        ))}
      </div>

      {/* LISTAGEM DESKTOP */}

      <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-600">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800 text-white">
            <tr>
              <th className="p-3">Categoria</th>
              <th className="p-3">Identificador</th>
              <th className="p-3">Ordem</th>
              <th className="p-3">Situação</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-600">
            {categorias.map((categoria) => (
              <tr key={categoria.id}>
                <td className="p-3 font-semibold">{categoria.nome}</td>

                <td className="p-3">{categoria.slug}</td>

                <td className="p-3">{categoria.ordem}</td>

                <td className="p-3">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      categoria.ativo
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {categoria.ativo ? "Ativa" : "Inativa"}
                  </span>
                </td>

                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => abrirEdicao(categoria)}
                    disabled={carregandoModal || salvando}
                    aria-label={`Configurar ${categoria.nome}`}
                    className="text-amber-500 hover:text-amber-400 cursor-pointer p-2 disabled:opacity-50"
                  >
                    <FontAwesomeIcon icon={faPen} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* CARREGAMENTO */}

      {carregando && (
        <p role="status" className="text-sm opacity-70">
          Carregando categorias...
        </p>
      )}

      {/* LISTA VAZIA */}

      {!carregando && !erro && categorias.length === 0 && (
        <p className="text-sm opacity-70">Nenhuma categoria cadastrada.</p>
      )}

      {/* MODAL UNIFICADO */}

      {modalAberto && (
        <CategoriaModal
          key={categoriaEditando?.id ?? "nova"}
          categoria={categoriaEditando}
          tiposIniciais={tiposIniciais}
          atributosDisponiveis={atributosDisponiveis}
          configuracoesIniciais={configuracoesIniciais}
          salvando={salvando}
          onFechar={fecharModal}
          onSalvar={salvar}
        />
      )}
    </div>
  );
};

export default CategoriasProdutos;
