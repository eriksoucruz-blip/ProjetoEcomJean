import { useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faUsersGear,
  faTruckFast,
  faCalendarXmark,
  faGear,
  faLayerGroup,
  faShop,
} from "@fortawesome/free-solid-svg-icons";

// COMPONENTES ADMINISTRATIVOS
import UsuariosAdmin from "./UsuariosAdmin";
import CidadesEntrega from "./CidadesEntrega";
import RegrasEntrega from "./RegrasEntrega";
import CategoriasProdutos from "../CadastroEstoque/Categorias/CategoriasProdutos";

// CONFIGURAÇÃO DAS ABAS
const abas = [
  {
    id: "usuarios",
    titulo: "Usuários e permissões",
    tituloCurto: "Usuários",
    icone: faUsersGear,
  },
  {
    id: "cidades",
    titulo: "Cidades de entrega",
    tituloCurto: "Cidades",
    icone: faTruckFast,
  },
  {
    id: "categorias",
    titulo: "Categorias de produtos",
    tituloCurto: "Categorias",
    icone: faLayerGroup,
  },
  {
    id: "bloqueios",
    titulo: "Datas bloqueadas",
    tituloCurto: "Bloqueios",
    icone: faCalendarXmark,
  },
  {
    id: "loja",
    titulo: "Minha loja",
    tituloCurto: "Loja",
    icone: faShop,
  },
];

const ConfiguracoesPage = () => {
  const [abaAtiva, setAbaAtiva] = useState("cidades");

  const abaSelecionada = abas.find((aba) => aba.id === abaAtiva);

  const renderizarConteudo = () => {
    switch (abaAtiva) {
      case "usuarios":
        return <UsuariosAdmin />;

      case "cidades":
        return <CidadesEntrega />;

      case "categorias":
        return <CategoriasProdutos />;

      case "bloqueios":
        return <RegrasEntrega />;

      case "loja":
        return <>Em produção</>;

      default:
        return <CidadesEntrega />;
    }
  };

  return (
    <main className="min-h-[calc(100dvh-9rem)] bg-slate-50 px-3 sm:px-6 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* CABEÇALHO DA PÁGINA */}

        <header className="bg-slate-950 text-white rounded-2xl p-5 sm:p-7 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
              <FontAwesomeIcon
                icon={faGear}
                className="text-amber-400 text-xl"
              />
            </div>

            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold">
                Configurações do sistema
              </h1>

              <p className="text-sm text-slate-300 mt-1">
                Gerencie usuários, permissões e regras de entrega do HMO.
              </p>
            </div>
          </div>
        </header>

        {/* NAVEGAÇÃO ENTRE ABAS */}

        <nav
          aria-label="Configurações administrativas"
          className="bg-white border border-slate-200 rounded-xl p-2 shadow-sm"
        >
          <div className="grid grid-cols-5 gap-2">
            {abas.map((aba) => {
              const selecionada = abaAtiva === aba.id;

              return (
                <button
                  key={aba.id}
                  type="button"
                  onClick={() => setAbaAtiva(aba.id)}
                  aria-current={selecionada ? "page" : undefined}
                  className={`
                    flex flex-col sm:flex-row
                    items-center justify-center
                    gap-2 rounded-lg
                    px-2 sm:px-4 py-3
                    text-xs sm:text-sm
                    font-semibold
                    cursor-pointer
                    transition duration-200
                    ${
                      selecionada
                        ? "bg-slate-950 text-amber-400 shadow-sm"
                        : "text-slate-600 hover:bg-slate-100"
                    }
                  `}
                >
                  <FontAwesomeIcon icon={aba.icone} className="text-base" />

                  <span className="hidden sm:inline">{aba.titulo}</span>

                  <span className="sm:hidden">{aba.tituloCurto}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* CONTEÚDO DA ABA */}

        <section aria-label={abaSelecionada?.titulo} className="min-h-[300px]">
          {renderizarConteudo()}
        </section>
      </div>
    </main>
  );
};

export default ConfiguracoesPage;
