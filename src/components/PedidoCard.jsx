import { useState } from "react";

import {
  STATUS_PEDIDO,
  cotarFretePedido,
  confirmarSeparacaoPedido,
  cancelarPedidoCliente,
} from "../services/pedidosService";

import { useAlert } from "../contexts/AlertContext";
import { useLoading } from "../contexts/LoadingContext";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faBan, faFloppyDisk } from "@fortawesome/free-solid-svg-icons";

// ==========================================
// FORMATAÇÃO
// ==========================================

const moeda = (valor) =>
  valor == null
    ? "A definir"
    : Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });

const dataBR = (valor) =>
  valor ? valor.slice(0, 10).split("-").reverse().join("/") : "A definir";

// ==========================================
// COMPONENTE
// ==========================================

const PedidoCard = ({
  pedido,
  administrativo = false,
  usuarioAtualId,
  onAtualizar,
}) => {
  const [frete, setFrete] = useState(pedido.frete ?? "");

  const [previsao, setPrevisao] = useState(pedido.previsao_entrega ?? "");

  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const { alert, confirm } = useAlert();
  const { showLoading, hideLoading } = useLoading();

  // ========================================
  // PERMISSÕES
  // ========================================

  const cotar = administrativo && pedido.status === "aguardando_cotacao";

  const separar = administrativo && pedido.status === "pagamento_confirmado";

  const podeCancelar =
    !administrativo &&
    pedido.usuario_id === usuarioAtualId &&
    pedido.status === "aguardando_pagamento" &&
    pedido.pago_em == null;

  // ========================================
  // DATA ATUAL
  // ========================================

  const hoje = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  // ========================================
  // SALVAR COTAÇÃO / SEPARAÇÃO
  // ========================================

  const salvar = async (e) => {
    e.preventDefault();

    if (ocupado) return;

    setOcupado(true);
    setErro("");

    try {
      if (cotar) {
        if (
          frete === "" ||
          !Number.isFinite(Number(frete)) ||
          Number(frete) < 0
        ) {
          throw new Error("Informe o valor do frete.");
        }

        await cotarFretePedido(pedido.id, Number(frete), previsao);
      } else if (separar) {
        await confirmarSeparacaoPedido(pedido.id, previsao);
      }

      await onAtualizar?.();
    } catch (error) {
      console.error("Erro ao atualizar pedido:", error);

      setErro(error.message || "Falha ao atualizar pedido.");
    } finally {
      setOcupado(false);
    }
  };

  // ========================================
  // CANCELAR PEDIDO
  // ========================================

  const cancelarPedido = async () => {
    if (!podeCancelar || ocupado) return;

    const confirmado = await confirm({
      tipo: "aviso",
      titulo: "Cancelar pedido?",
      mensagem:
        `Deseja cancelar o pedido #${pedido.id}? ` +
        "Os produtos reservados voltarão ao estoque disponível.",
      textoConfirmar: "Sim, cancelar",
      textoCancelar: "Manter pedido",
    });

    if (!confirmado) return;

    setOcupado(true);
    setErro("");

    showLoading("Cancelando pedido e liberando estoque...");

    let erroOperacao = null;

    try {
      const sucesso = await cancelarPedidoCliente(pedido.id);

      if (!sucesso) {
        throw new Error("Não foi possível cancelar o pedido.");
      }

      await onAtualizar?.();
    } catch (error) {
      console.error("Erro ao cancelar pedido:", error);

      erroOperacao = error.message || "Não foi possível cancelar o pedido.";
    } finally {
      hideLoading();
      setOcupado(false);
    }

    if (erroOperacao) {
      await alert({
        tipo: "erro",
        titulo: "Erro ao cancelar",
        mensagem: erroOperacao,
      });

      return;
    }

    await alert({
      tipo: "sucesso",
      titulo: "Pedido cancelado",
      mensagem:
        "O pedido foi cancelado e os produtos reservados foram liberados.",
    });
  };

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <article className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 space-y-3">
      {/* CABEÇALHO */}

      <div className="flex flex-wrap justify-between items-start gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Pedido #{pedido.id}
          </h2>

          <p className="text-sm text-slate-500">
            {new Date(pedido.criado_em).toLocaleString("pt-BR")}

            {administrativo ? ` · ${pedido.cliente_nome}` : ""}
          </p>
        </div>

        <span className="text-sm font-semibold text-amber-700">
          {STATUS_PEDIDO[pedido.status] || pedido.status}
        </span>
      </div>

      {/* PRODUTOS */}

      <div className="border-t border-slate-200 pt-2 space-y-2">
        {(pedido.pedidos_itens || []).map((item) => (
          <div key={item.id} className="flex justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="font-medium">{item.nome}</p>

              <p className="text-slate-500">
                {item.sku} · {item.quantidade} un. ×{" "}
                {moeda(item.preco_unitario)}
              </p>
            </div>

            <span className="font-medium whitespace-nowrap">
              {moeda(item.total)}
            </span>
          </div>
        ))}
      </div>

      {/* ENDEREÇO E VALORES */}

      <div className="border-t border-slate-200 pt-2 text-sm space-y-1">
        <p>
          Destino: {pedido.endereco?.cidade} - {pedido.endereco?.estado} · CEP{" "}
          {pedido.endereco?.cep}
        </p>

        {administrativo && (
          <p>
            {pedido.endereco?.rua}, {pedido.endereco?.numero} ·{" "}
            {pedido.endereco?.bairro} {pedido.endereco?.complemento}
          </p>
        )}

        <p>Subtotal: {moeda(pedido.subtotal)}</p>

        <p>
          Frete:{" "}
          {pedido.frete == null
            ? "A cotar"
            : Number(pedido.frete) === 0
              ? "Grátis"
              : moeda(pedido.frete)}
        </p>

        <p>Previsão de entrega: {dataBR(pedido.previsao_entrega)}</p>

        <p className="text-lg font-bold text-green-700">
          Total: {moeda(pedido.total)}
        </p>
      </div>

      {/* AGUARDANDO COTAÇÃO */}

      {!administrativo && pedido.status === "aguardando_cotacao" && (
        <p className="text-sm text-amber-700">
          Aguarde o vendedor informar o frete e a previsão de entrega.
        </p>
      )}

      {/* AGUARDANDO PAGAMENTO */}

      {!administrativo && pedido.status === "aguardando_pagamento" && (
        <div className="space-y-3 border-t border-slate-200 pt-3">
          <p className="text-sm text-slate-600">
            Pagamento ainda não recebido. Integração Mercado Pago pendente.
          </p>

          {/* AÇÕES DO PEDIDO */}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled
              className="bg-blue-600 text-white px-4 py-2 rounded-lg opacity-50 cursor-not-allowed"
            >
              Pagar pedido
            </button>

            {podeCancelar && (
              <button
                type="button"
                onClick={cancelarPedido}
                disabled={ocupado}
                className="border border-red-500 text-red-600 hover:bg-red-500/10 rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {ocupado ? "Cancelando..." : "Cancelar pedido"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* COTAÇÃO / SEPARAÇÃO ADMINISTRATIVA */}

      {(cotar || separar) && (
        <form
          onSubmit={salvar}
          className="border-t border-slate-200 pt-3 space-y-3"
        >
          {cotar && (
            <label className="block text-sm">
              Valor do frete (R$)
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={frete}
                onChange={(e) => setFrete(e.target.value)}
                className="block w-full border border-slate-300 rounded-lg p-2 mt-1"
              />
            </label>
          )}

          <label className="block text-sm">
            Previsão de entrega
            <input
              type="date"
              min={hoje}
              required
              value={previsao}
              onChange={(e) => setPrevisao(e.target.value)}
              className="block w-full border border-slate-300 rounded-lg p-2 mt-1"
            />
          </label>

          {erro && (
            <p role="alert" className="text-red-600 text-sm">
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={ocupado}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50 flex items-center gap-2"
          >
            <FontAwesomeIcon icon={faFloppyDisk} />

            {ocupado
              ? "Salvando..."
              : cotar
                ? "Enviar cotação ao cliente"
                : "Confirmar separação"}
          </button>
        </form>
      )}
    </article>
  );
};

export default PedidoCard;
