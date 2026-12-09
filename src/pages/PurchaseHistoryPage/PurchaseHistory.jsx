import { useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faBagShopping,
  faTruck,
  faCircleCheck,
} from "@fortawesome/free-solid-svg-icons";

import PurchaseCard from "./PurchaseCard";

const pedidosExemplo = [
  {
    id: 1001,
    data: "2026-12-09",
    valor: 459.8,
    quantidade: 2,
    status: "Aguardando aprovação",
    entregaInicio: null,
    entregaFim: null,
  },
  {
    id: 1002,
    data: "2026-12-05",
    valor: 229.9,
    quantidade: 1,
    status: "Em entrega",
    entregaInicio: "2026-12-12",
    entregaFim: "2026-12-15",
  },
  {
    id: 1003,
    data: "2026-11-28",
    valor: 689.7,
    quantidade: 3,
    status: "Entregue",
    entregaInicio: "2026-12-02",
    entregaFim: "2026-12-02",
  },
];

const PurchaseHistory = () => {
  const [filtro, setFiltro] = useState("Todos");

  const filtros = [
    "Todos",
    "Aguardando aprovação",
    "Aprovado",
    "Em entrega",
    "Entregue",
    "Cancelado",
  ];

  const pedidosFiltrados = pedidosExemplo.filter(
    (pedido) => filtro === "Todos" || pedido.status === filtro,
  );

  const totalPedidos = pedidosExemplo.length;

  const pedidosAndamento = pedidosExemplo.filter(
    (pedido) => !["Entregue", "Cancelado"].includes(pedido.status),
  ).length;

  const pedidosEntregues = pedidosExemplo.filter(
    (pedido) => pedido.status === "Entregue",
  ).length;

  const indicadores = [
    {
      titulo: "Total de pedidos",
      valor: totalPedidos,
      icon: faBagShopping,
      cor: "text-blue-600",
      fundo: "bg-blue-100",
    },
    {
      titulo: "Em andamento",
      valor: pedidosAndamento,
      icon: faTruck,
      cor: "text-yellow-600",
      fundo: "bg-yellow-100",
    },
    {
      titulo: "Entregues",
      valor: pedidosEntregues,
      icon: faCircleCheck,
      cor: "text-green-600",
      fundo: "bg-green-100",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <section className="max-w-6xl mx-auto">
        {/* CABEÇALHO */}

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Minhas compras</h1>

          <p className="text-slate-500 mt-2">
            Acompanhe seus pedidos e previsões de entrega.
          </p>
        </div>

        {/* INDICADORES */}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {indicadores.map((item) => (
            <div
              key={item.titulo}
              className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 flex items-center gap-4"
            >
              <div
                className={`${item.fundo} ${item.cor} w-14 h-14 rounded-xl flex items-center justify-center`}
              >
                <FontAwesomeIcon icon={item.icon} size="xl" />
              </div>

              <div>
                <p className="text-sm text-slate-500">{item.titulo}</p>

                <p className="text-2xl font-bold text-slate-900">
                  {item.valor}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* FILTROS */}

        <div className="flex flex-wrap gap-2 mb-6">
          {filtros.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFiltro(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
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
          {pedidosFiltrados.length > 0 ? (
            pedidosFiltrados.map((pedido) => (
              <PurchaseCard key={pedido.id} pedido={pedido} />
            ))
          ) : (
            <div className="bg-white rounded-xl p-8 text-center text-slate-500">
              Nenhuma compra encontrada.
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default PurchaseHistory;
