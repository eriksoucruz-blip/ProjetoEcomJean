import { useState } from "react";
import VendaCard from "./VendaCard";

const vendasExemplo = [
  {
    id: 1001,
    cliente: "João Silva",
    data: "2026-12-09",
    valor: 459.8,
    quantidade: 2,
    status: "Pendente",
  },
  {
    id: 1002,
    cliente: "Maria Oliveira",
    data: "2026-12-08",
    valor: 229.9,
    quantidade: 1,
    status: "Aprovado",
  },
  {
    id: 1003,
    cliente: "Carlos Souza",
    data: "2026-12-07",
    valor: 689.7,
    quantidade: 3,
    status: "Entregue",
  },
];

const GestaoVendasPage = () => {
  const [filtro, setFiltro] = useState("Todos");

  const statusDisponiveis = [
    "Todos",
    "Pendente",
    "Aprovado",
    "Em entrega",
    "Entregue",
    "Cancelado",
  ];

  const vendasFiltradas = vendasExemplo.filter(
    (venda) => filtro === "Todos" || venda.status === filtro,
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <section className="max-w-6xl mx-auto">
        {/* CABEÇALHO */}

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Gestão de Vendas
          </h1>

          <p className="text-slate-500 mt-2">
            Acompanhe e gerencie os pedidos realizados pelos clientes.
          </p>
        </div>

        {/* FILTROS */}

        <div className="flex flex-wrap gap-2 mb-6">
          {statusDisponiveis.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFiltro(status)}
              className={`px-4 py-2 rounded-lg text-sm
                font-medium transition cursor-pointer ${
                  filtro === status
                    ? "bg-slate-950 text-white"
                    : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* LISTAGEM */}

        <div className="space-y-4">
          {vendasFiltradas.length > 0 ? (
            vendasFiltradas.map((venda) => (
              <VendaCard key={venda.id} venda={venda} />
            ))
          ) : (
            <div className="bg-white rounded-xl p-8 text-center text-slate-500">
              Nenhuma venda encontrada.
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default GestaoVendasPage;
