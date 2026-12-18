
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import ThemeToggle from "../../components/Cabeçalho/ThemeToggle";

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

  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  const [textoPesquisa, setTextoPesquisa] = useState(pesquisa);

  const pesquisaPendenteRef = useRef(false);

  // ==========================================
  // ATUALIZAR FILTROS NA URL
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
  // SINCRONIZAR PESQUISA COM A URL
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

  // ==========================================
  // DIGITAÇÃO DA PESQUISA
  // ==========================================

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
  // CATEGORIAS
  // ==========================================

  const categorias = [
    {
      valor: "Todos",
      texto: "Todos",
    },
    {
      valor: "Relógios",
      texto: "Relógios",
    },
    {
      valor: "Acessórios",
      texto: "Acessórios",
    },
  ];

  // ==========================================
  // FILTROS AVANÇADOS ATIVOS
  // ==========================================

  const filtrosAvancadosAtivos =
    genero !== "Todos" || ordenacao !== "recentes" || pesquisa.trim() !== "";

  // ==========================================
  // ESTILOS
  // ==========================================

  const inputClass =
    "w-full bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 transition";

  const labelClass = "block text-xs font-medium text-slate-600 mb-1";

  return (
    <section
      className="
              sticky top-[var(--altura-cabecalho,80px)] z-40
              bg-stone-100
              rounded-xl shadow-md
              border border-slate-200
              p-3 sm:p-4
              mb-4
            "
    >
      {/* ====================================== */}
      {/* CATEGORIAS */}
      {/* ====================================== */}

      <div
        className={`flex flex-wrap items-center gap-2 ${mostrarFiltros ? "mb-3 sm:mb-5" : ""}`}
      >
        {categorias.map((item) => {
          const selecionado = categoria === item.valor;

          return (
            <button
              key={item.valor}
              type="button"
              onClick={() => atualizarFiltro("category", item.valor)}
              aria-pressed={selecionado}
              className={`
                px-3 sm:px-5 py-2
                rounded-lg text-xs sm:text-sm
                font-semibold cursor-pointer
                transition duration-300
                ${
                  selecionado
                    ? "bg-slate-950 text-white"
                    : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-200"
                }
              `}
            >
              {item.texto}
            </button>
          );
        })}

        {/* ================================== */}
        {/* BOTÃO FILTROS - MOBILE */}
        {/* ================================== */}

        <button
          type="button"
          onClick={() => setMostrarFiltros((anterior) => !anterior)}
          aria-expanded={mostrarFiltros}
          aria-controls="filtros-avancados"
          className={`
            flex items-center justify-center gap-2
            rounded-lg px-3 py-2
            text-xs font-semibold
            cursor-pointer transition duration-300
            ${
              mostrarFiltros || filtrosAvancadosAtivos
                ? "bg-blue-600 text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-200"
            }
          `}
        >
          <FontAwesomeIcon icon={faSliders} />
          Filtros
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

        <ThemeToggle />
      </div>

      {/* ====================================== */}
      {/* FILTROS AVANÇADOS */}
      {/* ====================================== */}

      <div
        id="filtros-avancados"
        className={`
            ${mostrarFiltros ? "grid" : "hidden"}
            grid-cols-1 sm:grid-cols-2 lg:grid-cols-12
            gap-3
          `}
      >
        {/* ================================== */}
        {/* PESQUISA */}
        {/* ================================== */}

        <div className="lg:col-span-5">
          <label htmlFor="filtro-pesquisa" className={labelClass}>
            Pesquisar produto
          </label>

          <div className="relative">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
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
        {/* GÊNERO */}
        {/* ================================== */}

        <div className="lg:col-span-3">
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
        {/* ORDENAÇÃO */}
        {/* ================================== */}

        <div className="lg:col-span-3">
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
        {/* LIMPAR FILTROS */}
        {/* ================================== */}

        <div className="lg:col-span-1 flex items-end">
          <button
            type="button"
            onClick={limparFiltros}
            title="Limpar filtros"
            aria-label="Limpar filtros"
            className="
              w-full bg-white
              border border-slate-300
              hover:bg-slate-200
              text-slate-700
              rounded-lg py-2.5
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
