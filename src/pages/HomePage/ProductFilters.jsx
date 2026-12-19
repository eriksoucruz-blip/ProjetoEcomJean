import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

import ThemeToggle from "../../components/Cabeçalho/ThemeToggle";
import { supabase } from "../../lib/supabase";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faMagnifyingGlass,
  faRotateLeft,
  faSliders,
  faChevronDown,
  faChevronUp,
} from "@fortawesome/free-solid-svg-icons";

const ProductFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // ==========================================
  // FILTROS DA URL
  // ==========================================

  const categoria = searchParams.get("category") || "Todos";
  const genero = searchParams.get("filterbay") || "Todos";
  const ordenacao = searchParams.get("order") || "recentes";
  const pesquisa = searchParams.get("search") || "";

  // ==========================================
  // ESTADOS
  // ==========================================

  const [categorias, setCategorias] = useState([]);
  const [carregandoCategorias, setCarregandoCategorias] = useState(true);
  const [erroCategorias, setErroCategorias] = useState("");

  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [textoPesquisa, setTextoPesquisa] = useState(pesquisa);

  const pesquisaPendenteRef = useRef(false);

  // ==========================================
  // CONSULTAR CATEGORIAS DINÂMICAS
  // ==========================================

  useEffect(() => {
    let ativo = true;

    const carregar = async () => {
      try {
        const { data, error } = await supabase
          .from("categorias_produtos")
          .select("id, nome, slug, ordem, destacar_filtro")
          .eq("ativo", true)
          .eq("mostrar_filtro", true)
          .order("ordem", { ascending: true })
          .order("nome", { ascending: true });

        if (error) throw error;

        if (ativo) {
          setCategorias(data || []);
          setErroCategorias("");
        }
      } catch (error) {
        console.error("Erro ao consultar categorias:", error);

        if (ativo) {
          setErroCategorias("Não foi possível carregar as categorias.");
        }
      } finally {
        if (ativo) {
          setCarregandoCategorias(false);
        }
      }
    };

    carregar();

    return () => {
      ativo = false;
    };
  }, []);

  // ==========================================
  // ATUALIZAR FILTROS DA URL
  // ==========================================

  const atualizarFiltro = (campo, valor) => {
    setSearchParams(
      (anterior) => {
        const novos = new URLSearchParams(anterior);

        if (
          !valor ||
          valor === "Todos" ||
          (campo === "order" && valor === "recentes")
        ) {
          novos.delete(campo);
        } else {
          novos.set(campo, valor);
        }

        return novos;
      },
      { replace: true },
    );
  };

  // ==========================================
  // SINCRONIZAR PESQUISA
  // ==========================================

  useEffect(() => {
    if (!pesquisaPendenteRef.current) {
      setTextoPesquisa(pesquisa);
    }
  }, [pesquisa]);

  // ==========================================
  // DEBOUNCE DA PESQUISA
  // ==========================================

  useEffect(() => {
    if (!pesquisaPendenteRef.current) return;

    const timer = setTimeout(() => {
      pesquisaPendenteRef.current = false;
      atualizarFiltro("search", textoPesquisa.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [textoPesquisa]);

  const alterarPesquisa = (valor) => {
    pesquisaPendenteRef.current = true;
    setTextoPesquisa(valor);
  };

  // ==========================================
  // LIMPAR FILTROS
  // ==========================================

  const limparFiltros = () => {
    pesquisaPendenteRef.current = false;
    setTextoPesquisa("");

    setSearchParams({}, { replace: true });
  };

  // ==========================================
  // SELECIONAR CATEGORIA
  // ==========================================

  const selecionarCategoria = (nome) => {
    atualizarFiltro("category", nome);
  };

  // ==========================================
  // ORGANIZAR CATEGORIAS
  // ==========================================

  const categoriasDestacadas = categorias.filter(
    (item) => item.destacar_filtro === true,
  );

  const outrasCategorias = categorias.filter(
    (item) => item.destacar_filtro !== true,
  );

  const categoriasPrincipais = [
    { id: "todos", nome: "Todos" },
    ...categoriasDestacadas,
  ];

  const categoriaEmOutros = outrasCategorias.some(
    (item) => item.nome === categoria,
  );

  // ==========================================
  // IDENTIFICAR FILTROS ATIVOS
  // ==========================================

  const filtrosAvancadosAtivos =
    categoriaEmOutros ||
    genero !== "Todos" ||
    ordenacao !== "recentes" ||
    pesquisa.trim() !== "";

  // ==========================================
  // CLASSES
  // ==========================================

  const inputClass = `
    w-full min-w-0
    bg-white
    border border-slate-300
    rounded-lg
    px-3 py-2.5
    text-sm text-slate-800
    outline-none
    focus:ring-2 focus:ring-blue-500
    transition
  `;

  const labelClass = "block text-xs font-medium text-slate-600 mb-1";

  const classeBotao = (selecionado) => `
    flex items-center justify-center gap-1.5
    min-w-0
    rounded-lg
    px-2 sm:px-5 py-2
    text-[11px] sm:text-sm
    font-semibold
    cursor-pointer
    transition duration-300
    ${
      selecionado
        ? "bg-slate-950 text-white"
        : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-200"
    }
  `;

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <section
      className="
        sticky
        top-[var(--altura-cabecalho,80px)]
        z-40
        bg-stone-100
        rounded-xl
        shadow-md
        border border-slate-200
        p-3 sm:p-4
        mb-4
      "
    >
      {/* ====================================== */}
      {/* BARRA PRINCIPAL */}
      {/* ====================================== */}

      <div
        className={`
          flex flex-wrap items-center gap-2
          ${mostrarFiltros ? "mb-3 sm:mb-5" : ""}
        `}
      >
        {/* CATEGORIAS DESTACADAS */}

        {categoriasPrincipais.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selecionarCategoria(item.nome)}
            aria-pressed={categoria === item.nome}
            className={classeBotao(categoria === item.nome)}
          >
            {item.nome}
          </button>
        ))}

        {/* BOTÃO FILTROS */}

        <button
          type="button"
          onClick={() => setMostrarFiltros((anterior) => !anterior)}
          aria-expanded={mostrarFiltros}
          aria-controls="filtros-avancados"
          className={`
            flex items-center justify-center gap-1.5
            rounded-lg
            px-2 sm:px-4 py-2
            text-[11px] sm:text-sm
            font-semibold
            cursor-pointer
            transition duration-300
            ${
              mostrarFiltros || filtrosAvancadosAtivos
                ? "bg-blue-600 text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-200"
            }
          `}
        >
          <FontAwesomeIcon icon={faSliders} />

          <span>Filtros</span>

          {filtrosAvancadosAtivos && (
            <span
              className="w-2 h-2 rounded-full bg-amber-300"
              aria-label="Existem filtros ativos"
            />
          )}

          <FontAwesomeIcon
            icon={mostrarFiltros ? faChevronUp : faChevronDown}
            className="text-[10px]"
          />
        </button>

        {/* TEMA */}

        <ThemeToggle />
      </div>

      {/* ====================================== */}
      {/* STATUS DAS CATEGORIAS */}
      {/* ====================================== */}

      {carregandoCategorias && (
        <p role="status" className="mb-2 text-xs text-slate-500">
          Carregando categorias...
        </p>
      )}

      {erroCategorias && (
        <p role="alert" className="mb-2 text-xs text-red-600">
          {erroCategorias}
        </p>
      )}

      {/* ====================================== */}
      {/* FILTROS AVANÇADOS */}
      {/* ====================================== */}

      <div
        id="filtros-avancados"
        className={`
          ${mostrarFiltros ? "grid" : "hidden"}

          grid-cols-1

          lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto]

          gap-3
          items-end
        `}
      >
        {/* ================================== */}
        {/* 1. PESQUISA */}
        {/* ================================== */}

        <div className="min-w-0">
          <label htmlFor="filtro-pesquisa" className={labelClass}>
            Pesquisar produto
          </label>

          <div className="relative">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="
                absolute left-3 top-1/2
                -translate-y-1/2
                text-slate-400
                pointer-events-none
              "
            />

            <input
              id="filtro-pesquisa"
              type="search"
              value={textoPesquisa}
              onChange={(e) => alterarPesquisa(e.target.value)}
              placeholder="Nome, marca ou código..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        {/* ================================== */}
        {/* 2. OUTRAS CATEGORIAS */}
        {/* ================================== */}

        <div className="min-w-0">
          <label htmlFor="filtro-outras-categorias" className={labelClass}>
            Outras categorias
          </label>

          <select
            id="filtro-outras-categorias"
            value={categoriaEmOutros ? categoria : ""}
            onChange={(e) => selecionarCategoria(e.target.value || "Todos")}
            disabled={carregandoCategorias || outrasCategorias.length === 0}
            className={inputClass}
          >
            <option value="">
              {carregandoCategorias
                ? "Carregando..."
                : outrasCategorias.length === 0
                  ? "Nenhuma categoria adicional"
                  : "Selecione uma categoria"}
            </option>

            {outrasCategorias.map((item) => (
              <option key={item.id} value={item.nome}>
                {item.nome}
              </option>
            ))}
          </select>
        </div>

        {/* ================================== */}
        {/* 3. GÊNERO */}
        {/* ================================== */}

        <div className="min-w-0">
          <label htmlFor="filtro-genero" className={labelClass}>
            Gênero
          </label>

          <select
            id="filtro-genero"
            value={genero}
            onChange={(e) => atualizarFiltro("filterbay", e.target.value)}
            className={inputClass}
          >
            <option value="Todos">Todos</option>
            <option value="Masc">Masculino</option>
            <option value="Fem">Feminino</option>
            <option value="Unissex">Unissex</option>
          </select>
        </div>

        {/* ================================== */}
        {/* 4. ORDENAÇÃO */}
        {/* ================================== */}

        <div className="min-w-0">
          <label htmlFor="filtro-ordenacao" className={labelClass}>
            Ordenar por
          </label>

          <select
            id="filtro-ordenacao"
            value={ordenacao}
            onChange={(e) => atualizarFiltro("order", e.target.value)}
            className={inputClass}
          >
            <option value="recentes">Mais recentes</option>

            <option value="menor_preco">Menor preço</option>

            <option value="maior_preco">Maior preço</option>

            <option value="nome">Nome A-Z</option>
          </select>
        </div>

        {/* ================================== */}
        {/* 5. LIMPAR FILTROS */}
        {/* ================================== */}

        <div className="min-w-0">
          <button
            type="button"
            onClick={limparFiltros}
            title="Limpar filtros"
            aria-label="Limpar filtros"
            className="
              w-full lg:w-11
              h-[42px]
              flex items-center justify-center
              bg-white
              border border-slate-300
              hover:bg-slate-200
              text-slate-700
              rounded-lg
              cursor-pointer
              transition duration-300
            "
          >
            <FontAwesomeIcon icon={faRotateLeft} />

            <span className="ml-2 lg:hidden">Limpar filtros</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export default ProductFilters;
