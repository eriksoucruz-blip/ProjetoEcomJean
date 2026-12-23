import { useCallback, useEffect, useRef, useState } from "react";

import { useLoading } from "../contexts/LoadingContext";
import { useAuthContext } from "../contexts/AuthContext";

import { listarPedidos, STATUS_PEDIDO } from "../services/pedidosService";

import PedidoCard from "./PedidoCard";
import { listarRepassesFretePedidos } from "../services/freteFinanceiroService";

const ListaPedidos = ({ administrativo = false }) => {
  const { usuario, loadingAuth } = useAuthContext();
  const { withLoading } = useLoading();

  const id = usuario?.id;

  const [estado, setEstado] = useState({
    id: null,
    pedidos: [],
    carregando: true,
    erro: "",
  });

  const [filtro, setFiltro] = useState("todos");
  const [erroRepasses, setErroRepasses] = useState("");

  const versao = useRef(0);

  // ==========================================
  // CONSULTAR PEDIDOS
  // ==========================================

  const atualizar = useCallback(async () => {
    if (!id) return;

    const v = ++versao.current;

    setEstado((anterior) => ({
      id,
      pedidos: anterior.id === id ? anterior.pedidos : [],
      carregando: true,
      erro: "",
    }));

    try {
      const { pedidos, falhaRepasses } = await withLoading(async () => {
        const lista = await listarPedidos(administrativo ? null : id);
        if (!administrativo || !lista.length) return { pedidos: lista, falhaRepasses: "" };
        try {
          const repasses = await listarRepassesFretePedidos(lista.map((p) => p.id));
          const porPedido = new Map(repasses.map((r) => [String(r.pedido_id), r]));
          return {
            pedidos: lista.map((p) => ({ ...p, controle_frete: porPedido.get(String(p.id)) || null })),
            falhaRepasses: "",
          };
        } catch (error) {
          // Não interromper as demais operações de venda se o controle de repasse falhar.
          console.error("Erro ao consultar repasses:", error);
          return { pedidos: lista, falhaRepasses: "Controle de fretes indisponível. Atualize antes de registrar repasses." };
        }
      }, "Consultando pedidos...");

      if (v === versao.current) {
        setErroRepasses(falhaRepasses);
        setEstado({
          id,
          pedidos,
          carregando: false,
          erro: "",
        });
      }
    } catch (error) {
      console.error("Erro ao consultar pedidos:", error);

      if (v === versao.current) {
        setEstado((anterior) => ({
          ...anterior,
          carregando: false,
          erro: error.message || "Não foi possível consultar pedidos.",
        }));
      }
    }
  }, [id, administrativo, withLoading]);

  // ==========================================
  // ATUALIZAÇÃO AUTOMÁTICA
  // ==========================================

  useEffect(() => {
    if (!loadingAuth && id) {
      atualizar();
    }

    const aoVoltar = () => {
      if (document.visibilityState === "visible" && !loadingAuth && id) {
        atualizar();
      }
    };

    document.addEventListener("visibilitychange", aoVoltar);

    return () => {
      versao.current++;

      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [atualizar, id, loadingAuth]);

  // ==========================================
  // FILTRAR PEDIDOS
  // ==========================================

  const pedidos = estado.id === id ? estado.pedidos : [];

  const lista = pedidos.filter((pedido) => {
    if (filtro === "frete_pendente" && administrativo)
      return Number(pedido.controle_frete?.pendente || 0) > 0;
    return filtro === "todos" || pedido.status === filtro;
  });

  const carregando = loadingAuth || estado.id !== id || estado.carregando;

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6">
      <section className="max-w-6xl mx-auto space-y-4">
        {/* CABEÇALHO */}

        <div className="flex justify-between items-center gap-2 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {administrativo ? "Gestão de vendas" : "Minhas compras"}
            </h1>

            <p className="text-sm text-slate-500">
              Acompanhe seus pedidos, pagamentos e entregas.
            </p>
          </div>

          <button
            type="button"
            onClick={atualizar}
            disabled={carregando || !id}
            className="bg-slate-950 text-white rounded-lg px-4 py-2 disabled:opacity-50 cursor-pointer"
          >
            Atualizar
          </button>
        </div>

        {/* INDICADORES */}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            ["Pedidos", pedidos.length],

            [
              "A cotar",
              pedidos.filter((pedido) => pedido.status === "aguardando_cotacao")
                .length,
            ],

            [
              "A pagar",
              pedidos.filter(
                (pedido) => pedido.status === "aguardando_pagamento",
              ).length,
            ],

            [
              "Entregues",
              pedidos.filter((pedido) => pedido.status === "entregue").length,
            ],
          ].map(([titulo, valor]) => (
            <div
              key={titulo}
              className="bg-white border border-slate-200 rounded-lg p-3"
            >
              <p className="text-sm text-slate-500">{titulo}</p>

              <p className="text-xl font-bold">{valor}</p>
            </div>
          ))}
        </div>

        {/* FILTRO */}

        <label className="block text-sm">
          Status
          <select
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="block border border-slate-300 rounded-lg p-2 mt-1 w-full sm:w-auto"
          >
            <option value="todos">Todos</option>
            {administrativo && <option value="frete_pendente">Frete a repassar</option>}

            {Object.entries(STATUS_PEDIDO).map(([codigo, descricao]) => (
              <option value={codigo} key={codigo}>
                {descricao}
              </option>
            ))}
          </select>
        </label>

        {/* ERRO */}

        {estado.erro && estado.id === id && (
          <p role="alert" className="text-red-600">
            {estado.erro}
          </p>
        )}

        {administrativo && erroRepasses && estado.id === id && (
          <p role="alert" className="text-amber-700 text-sm">{erroRepasses}</p>
        )}

        {/* CARREGAMENTO */}

        {carregando && <p role="status">Carregando pedidos...</p>}

        {/* LISTA VAZIA */}

        {!carregando && !estado.erro && lista.length === 0 && (
          <p className="text-slate-500">Nenhum pedido encontrado.</p>
        )}

        {/* PEDIDOS */}

        {lista.map((pedido) => (
          <PedidoCard
            key={`${pedido.id}-${pedido.atualizado_em}`}
            pedido={pedido}
            administrativo={administrativo}
            usuarioAtualId={id}
            onAtualizar={atualizar}
          />
        ))}

        {/* RODAPÉ */}

        <p className="text-xs text-slate-500">
          Exibindo até os 100 pedidos mais recentes.
        </p>
      </section>
    </main>
  );
};

export default ListaPedidos;
