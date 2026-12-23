import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  STATUS_PEDIDO,
  cotarFretePedido,
  confirmarSeparacaoPedido,
  cancelarPedidoCliente,
  recusarPedidoVendedor,
  atualizarEntregaPedido,
  finalizarSeparacaoPedido,
  confirmarEntregaPedido,
  confirmarPagamentoManual,
} from "../services/pedidosService";

import { confirmarRetiradaBalcao } from "../services/operacoesAdminService";
import { useAlert } from "../contexts/AlertContext";
import { useAuthContext } from "../contexts/AuthContext";
import { FORMAS_PAGAMENTO } from "../services/financeiroService";
import ConfirmacaoPagamentoModal from "./ConfirmacaoPagamentoModal";
import ControleRepasseFrete from "./ControleRepasseFrete";
import { useLoading } from "../contexts/LoadingContext";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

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

const MOTIVOS = [
  "Desisti da compra",
  "Escolhi o produto errado",
  "Prazo de entrega não atende",
  "Valor do pedido",
  "Outro motivo",
];
const MOTIVOS_RECUSA = [
  "Produto indisponível",
  "Entrega indisponível para a região",
  "Prazo de entrega não pode ser atendido",
  "Não foi possível realizar a cotação",
  "Outro motivo",
];
const formatarDataHora = (valor) =>
  valor
    ? new Date(valor).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
    : null;

// Utiliza a data local de Brasília, inclusive perto da meia-noite UTC.
const dataSaoPaulo = (valor) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(valor));

// ==========================================
// MODAL DE ENVIO / CONFIRMAÇÃO DA ENTREGA
// ==========================================

const ModalAvancoPedido = ({ pedido, modo, hoje, onFechar, onConfirmar }) => {
  const envio = modo === "envio";
  const [dataEntrega, setDataEntrega] = useState(hoje);
  const [recebidoPor, setRecebidoPor] = useState("");
  const [observacao, setObservacao] = useState("");
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState("");
  const modalRef = useRef(null);
  const primeiroCampoRef = useRef(null);
  const bloqueioRef = useRef(false);
  const dataEnvio = pedido.enviado_em ? dataSaoPaulo(pedido.enviado_em) : "";

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;
    const focoAnterior = document.activeElement;
    document.body.style.overflow = "hidden";
    primeiroCampoRef.current?.focus();

    const teclado = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (!bloqueioRef.current) onFechar();
        return;
      }
      if (e.key !== "Tab") return;
      const controles = Array.from(
        modalRef.current?.querySelectorAll(
          "button:not([disabled]), input:not([disabled]), textarea:not([disabled])",
        ) || [],
      );
      if (!controles.length) {
        e.preventDefault();
        modalRef.current?.focus();
        return;
      }
      const primeiro = controles[0];
      const ultimo = controles[controles.length - 1];
      if (!controles.includes(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? ultimo : primeiro).focus();
      } else if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener("keydown", teclado);
    return () => {
      document.removeEventListener("keydown", teclado);
      document.body.style.overflow = overflowAnterior;
      focoAnterior?.focus?.();
    };
  }, [onFechar]);

  const enviar = async (e) => {
    e.preventDefault();
    if (bloqueioRef.current) return;

    if (
      !envio &&
      (!dataEnvio ||
        dataEntrega < dataEnvio ||
        !dataEntrega ||
        dataEntrega > hoje)
    ) {
      setErro("Informe a data efetiva entre a data do envio e hoje.");
      return;
    }
    if (recebidoPor.trim().length > 150 || observacao.trim().length > 500) {
      setErro("Nome ou observação excedem o limite permitido.");
      return;
    }

    bloqueioRef.current = true;
    setProcessando(true);
    setErro("");
    try {
      await onConfirmar({
        dataEntrega,
        recebidoPor: recebidoPor.trim(),
        observacao: observacao.trim(),
      });
    } catch (error) {
      setErro(error.message || "Não foi possível concluir a operação.");
      bloqueioRef.current = false;
      setProcessando(false);
    }
  };

  const titulo = envio ? "Finalizar separação" : "Confirmar entrega";

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !bloqueioRef.current) onFechar();
      }}
    >
      <section
        ref={modalRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-busy={processando}
        aria-labelledby={`avanco-titulo-${pedido.id}`}
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#292929] p-5 sm:p-6 text-white shadow-2xl"
      >
        <h3 id={`avanco-titulo-${pedido.id}`} className="text-xl font-bold">
          {titulo} · Pedido #{pedido.id}
        </h3>
        <p className="mt-2 text-sm text-slate-300">
          {envio
            ? "Confirme se todos os produtos foram separados e o pedido está saindo para entrega."
            : "Confirme que os produtos foram entregues ao destinatário."}
        </p>
        <p className="mt-1 text-sm text-slate-300">
          Previsão de entrega: {dataBR(pedido.previsao_entrega)}
        </p>
        {!envio && pedido.enviado_em && (
          <p className="mt-1 text-sm text-slate-300">
            Enviado em: {formatarDataHora(pedido.enviado_em)}
          </p>
        )}
        <form onSubmit={enviar} className="mt-5 space-y-4">
          {!envio && (
            <>
              <label className="block text-sm font-medium">
                Data efetiva da entrega *
                <input
                  ref={primeiroCampoRef}
                  type="date"
                  required
                  min={dataEnvio || undefined}
                  max={hoje}
                  value={dataEntrega}
                  disabled={processando}
                  onChange={(e) => setDataEntrega(e.target.value)}
                  className="mt-2 block w-full rounded-lg border border-slate-500 bg-[#242424] p-3 text-white"
                />
              </label>
              <label className="block text-sm font-medium">
                Quem recebeu (opcional)
                <input
                  type="text"
                  maxLength={150}
                  value={recebidoPor}
                  disabled={processando}
                  onChange={(e) => setRecebidoPor(e.target.value)}
                  placeholder="Nome de quem recebeu"
                  className="mt-2 block w-full rounded-lg border border-slate-500 bg-[#242424] p-3 text-white"
                />
              </label>
            </>
          )}
          <label className="block text-sm font-medium">
            Observações (opcional)
            <textarea
              ref={envio ? primeiroCampoRef : null}
              rows={3}
              maxLength={500}
              value={observacao}
              disabled={processando}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder={
                envio ? "Detalhes do envio..." : "Detalhes da entrega..."
              }
              className="mt-2 block w-full resize-y rounded-lg border border-slate-500 bg-[#242424] p-3 text-white"
            />
            <span className="mt-1 block text-right text-xs text-slate-400">
              {observacao.length}/500
            </span>
          </label>
          {!envio && !dataEnvio && (
            <p role="alert" className="text-sm text-red-300">
              O envio deste pedido ainda não possui data registrada.
            </p>
          )}
          {erro && (
            <p role="alert" className="text-sm text-red-300">
              {erro}
            </p>
          )}
          {processando && (
            <p role="status" className="text-sm text-slate-300">
              Salvando informações do pedido...
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={processando}
              onClick={onFechar}
              className="rounded-lg border border-slate-500 px-5 py-2.5 disabled:opacity-50"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={processando || (!envio && (!dataEnvio || !dataEntrega))}
              className="rounded-lg bg-[#d7b77a] px-5 py-2.5 font-semibold text-[#29251d] disabled:opacity-50"
            >
              {processando
                ? "Processando..."
                : envio
                  ? "Confirmar envio"
                  : "Confirmar entrega"}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
};

const PedidoCard = ({
  pedido,
  administrativo = false,
  usuarioAtualId,
  onAtualizar,
}) => {
  const [frete, setFrete] = useState(pedido.frete ?? "");

  const [previsao, setPrevisao] = useState(pedido.previsao_entrega ?? "");

  const [ocupado, setOcupado] = useState(false);
  const [modalAvanco, setModalAvanco] = useState(null);
  const [modalPagamento, setModalPagamento] = useState(false);
  const fecharPagamento = useCallback(() => setModalPagamento(false), []);
  const [avancoConcluido, setAvancoConcluido] = useState(false);
  const fecharAvanco = useCallback(() => setModalAvanco(null), []);
  const [erro, setErro] = useState("");
  const [modalCancelar, setModalCancelar] = useState(false);
  const [modoModal, setModoModal] = useState("cliente");
  const [motivo, setMotivo] = useState("");
  const [observacao, setObservacao] = useState("");
  const [erroCancelamento, setErroCancelamento] = useState("");
  const [modalEntrega, setModalEntrega] = useState(false);
  const [novaPrevisao, setNovaPrevisao] = useState(
    pedido.previsao_entrega ?? "",
  );
  const [motivoEntrega, setMotivoEntrega] = useState("");
  const [erroEntrega, setErroEntrega] = useState("");
  const entregaRef = useRef(null);
  const entregaInputRef = useRef(null);
  const modalRef = useRef(null);
  const motivoRef = useRef(null);
  const focoAnteriorRef = useRef(null);
  useEffect(() => {
    if (!modalCancelar) return;
    focoAnteriorRef.current = document.activeElement;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    motivoRef.current?.focus();
    const teclado = (e) => {
      if (e.key === "Escape" && !ocupado) {
        e.preventDefault();
        setModalCancelar(false);
      }
      if (e.key !== "Tab") return;
      const controles = Array.from(
        modalRef.current?.querySelectorAll(
          "button:not([disabled]), select:not([disabled]), textarea:not([disabled])",
        ) || [],
      );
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
    document.addEventListener("keydown", teclado);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener("keydown", teclado);
      focoAnteriorRef.current?.focus?.();
    };
  }, [modalCancelar, ocupado]);

  const { alert, confirm } = useAlert();
  const { usuario } = useAuthContext();
  const { withLoading } = useLoading();
  // Usa somente telefone já presente nos dados do pedido; não consulta perfis de terceiros.
  const telefoneCliente =
    pedido.telefone_cliente ||
    pedido.cliente_telefone ||
    pedido.telefone ||
    pedido.celular ||
    pedido.endereco?.telefone ||
    "";
  const abrirWhatsApp = async () => {
    let numero = String(telefoneCliente).replace(/\D/g, "");
    if (numero.startsWith("00")) numero = numero.slice(2);
    if (numero.length === 10 || numero.length === 11) numero = `55${numero}`;
    if (!/^\d{12,13}$/.test(numero) || !numero.startsWith("55")) {
      await alert({
        tipo: "aviso",
        titulo: "Telefone indisponível",
        mensagem:
          "Este pedido não possui um telefone brasileiro válido disponível para contato.",
      });
      return;
    }
    const autorizado = await confirm({
      titulo: "Abrir WhatsApp?",
      mensagem: `Deseja abrir o WhatsApp para conversar com o cliente sobre o pedido #${pedido.id}?`,
      textoConfirmar: "Abrir WhatsApp",
      textoCancelar: "Voltar",
    });
    if (!autorizado) return;
    const mensagem = `Olá! Aqui é da HMO Importados e Acessórios. Gostaríamos de alinhar alguns detalhes do pedido #${pedido.id}, especialmente sobre frete e entrega. Podemos conversar?`;
    window.open(
      `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  // ========================================
  // PERMISSÕES
  // ========================================

  const cotar = administrativo && pedido.status === "aguardando_cotacao";

  const retiradaBalcao =
    pedido.canal_venda === "balcao" && pedido.endereco?.retirada === true;
  const podeConfirmarRetirada =
    administrativo &&
    retiradaBalcao &&
    pedido.status === "pagamento_confirmado" &&
    Boolean(pedido.pago_em);
  const separar =
    administrativo &&
    !retiradaBalcao &&
    pedido.status === "pagamento_confirmado";
  const podeFinalizarSeparacao =
    administrativo && pedido.status === "em_separacao";
  const podeConfirmarEntrega = administrativo && pedido.status === "em_entrega";

  const administrador =
    usuario?.isFuncionario === true && usuario?.permissoes?.includes("ADMIN");
  const podeConfirmarPagamento =
    administrativo &&
    administrador &&
    pedido.status === "aguardando_pagamento" &&
    !pedido.pago_em;
  const reservaPagamentoValida =
    pedido.estoque_reservado === true &&
    !pedido.estoque_liberado_em &&
    Boolean(pedido.reserva_expira_em) &&
    new Date(pedido.reserva_expira_em).getTime() > Date.now() &&
    pedido.total != null &&
    Number.isFinite(Number(pedido.total)) &&
    Number(pedido.total) >= 0;

  const podeRecusar =
    administrativo &&
    ["aguardando_cotacao", "aguardando_pagamento"].includes(pedido.status) &&
    pedido.pago_em == null;
  const podeGerenciarEntrega =
    administrativo &&
    !retiradaBalcao &&
    ["pagamento_confirmado", "em_separacao", "em_entrega"].includes(
      pedido.status,
    );
  const podeCancelar =
    !administrativo &&
    pedido.usuario_id === usuarioAtualId &&
    pedido.status === "aguardando_pagamento" &&
    pedido.pago_em == null;

  useEffect(() => {
    if (!modalEntrega) return;
    const anterior = document.body.style.overflow;
    const focoAnterior = document.activeElement;
    document.body.style.overflow = "hidden";
    entregaInputRef.current?.focus();
    const teclado = (e) => {
      if (e.key === "Escape" && !ocupado) setModalEntrega(false);
      if (e.key !== "Tab") return;
      const controles = Array.from(
        entregaRef.current?.querySelectorAll(
          "button:not([disabled]), input:not([disabled]), textarea:not([disabled])",
        ) || [],
      );
      if (!controles.length) return;
      if (e.shiftKey && document.activeElement === controles[0]) {
        e.preventDefault();
        controles[controles.length - 1].focus();
      } else if (
        !e.shiftKey &&
        document.activeElement === controles[controles.length - 1]
      ) {
        e.preventDefault();
        controles[0].focus();
      }
    };
    document.addEventListener("keydown", teclado);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener("keydown", teclado);
      focoAnterior?.focus?.();
    };
  }, [modalEntrega, ocupado]);
  const abrirEntrega = () => {
    if (!podeGerenciarEntrega || ocupado) return;
    setNovaPrevisao(pedido.previsao_entrega ?? "");
    setMotivoEntrega("");
    setErroEntrega("");
    setModalEntrega(true);
  };
  const salvarEntrega = async (e) => {
    e.preventDefault();
    if (!podeGerenciarEntrega || ocupado) return;
    if (!novaPrevisao || novaPrevisao < hoje) {
      setErroEntrega("Informe uma data válida a partir de hoje.");
      return;
    }
    if (novaPrevisao === pedido.previsao_entrega) {
      setErroEntrega("Selecione uma data diferente da atual.");
      return;
    }
    if (motivoEntrega.trim().length < 5 || motivoEntrega.trim().length > 500) {
      setErroEntrega("Informe uma justificativa entre 5 e 500 caracteres.");
      return;
    }
    setOcupado(true);
    setErroEntrega("");
    let sucesso = false;
    try {
      await withLoading(
        () =>
          atualizarEntregaPedido(pedido.id, novaPrevisao, motivoEntrega.trim()),
        "Atualizando previsão de entrega...",
      );
      sucesso = true;
      setModalEntrega(false);
      try {
        await onAtualizar?.();
      } catch (e) {
        console.error("Falha ao atualizar a lista:", e);
      }
    } catch (error) {
      console.error("Erro ao atualizar entrega:", error);
      setErroEntrega(error.message || "Não foi possível atualizar a entrega.");
    } finally {
      setOcupado(false);
    }
    if (sucesso)
      await alert({
        tipo: "sucesso",
        titulo: "Previsão atualizada",
        mensagem:
          "A nova data foi salva e a alteração registrada no histórico.",
      });
  };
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
  // CONFIRMAR PAGAMENTO ADMINISTRATIVO
  // ========================================

  const confirmarPagamento = async (dados) => {
    if (
      !podeConfirmarPagamento ||
      ocupado ||
      avancoConcluido ||
      !reservaPagamentoValida
    ) {
      throw new Error(
        "Pedido indisponível para confirmação. Atualize a lista.",
      );
    }
    setOcupado(true);
    try {
      await withLoading(
        () => confirmarPagamentoManual(pedido.id, dados),
        "Confirmando pagamento...",
      );
    } catch (error) {
      console.error("Erro ao confirmar pagamento:", error);
      setOcupado(false);
      throw error;
    }

    // O pagamento já foi gravado e a reserva consumida de forma atômica.
    setAvancoConcluido(true);
    fecharPagamento();
    try {
      await onAtualizar?.();
    } catch (error) {
      console.error("Falha ao atualizar a lista:", error);
    } finally {
      setOcupado(false);
    }
    await alert({
      tipo: "sucesso",
      titulo: "Pagamento confirmado",
      mensagem: retiradaBalcao
        ? "Recebimento registrado. Confirme a retirada após entregar o produto."
        : "O recebimento foi registrado e o pedido liberado para separação.",
    });
  };

  // ========================================
  // FINALIZAR SEPARAÇÃO / CONFIRMAR ENTREGA
  // ========================================

  const confirmarRetirada = async () => {
    if (!podeConfirmarRetirada || ocupado || avancoConcluido) return;
    setOcupado(true);
    try {
      if (
        !(await confirm({
          titulo: "Confirmar retirada?",
          mensagem: "Confirme somente após entregar o produto ao cliente.",
          textoConfirmar: "Confirmar retirada",
          textoCancelar: "Voltar",
        }))
      )
        return;
      const ok = await withLoading(
        () => confirmarRetiradaBalcao(pedido.id),
        "Registrando retirada...",
      );
      if (ok !== true) throw new Error("Retirada não confirmada.");
      setAvancoConcluido(true);
      await onAtualizar?.();
      await alert({
        tipo: "sucesso",
        titulo: "Retirada confirmada",
        mensagem: "Pedido entregue.",
      });
    } catch (error) {
      await alert({
        tipo: "erro",
        titulo: "Não foi possível concluir a ação",
        mensagem: error.message + " Confira a lista antes de repetir.",
      });
    } finally {
      setOcupado(false);
    }
  };

  const confirmarAvanco = async ({ dataEntrega, recebidoPor, observacao }) => {
    if (ocupado || avancoConcluido) {
      throw new Error("Atualize a lista de pedidos antes de tentar novamente.");
    }
    const envio = modalAvanco === "envio";
    if (
      (envio && !podeFinalizarSeparacao) ||
      (!envio && (modalAvanco !== "entrega" || !podeConfirmarEntrega))
    ) {
      throw new Error("Este pedido não está disponível para esta operação.");
    }
    if (!pedido.pago_em) {
      throw new Error(
        "O pedido não possui confirmação de pagamento registrada.",
      );
    }
    setOcupado(true);
    try {
      await withLoading(
        () =>
          envio
            ? finalizarSeparacaoPedido(pedido.id, observacao)
            : confirmarEntregaPedido(
                pedido.id,
                dataEntrega,
                recebidoPor,
                observacao,
              ),
        envio ? "Registrando envio..." : "Confirmando entrega...",
      );
    } catch (error) {
      console.error("Erro ao atualizar etapa do pedido:", error);
      setOcupado(false);
      throw error;
    }

    // O banco confirmou: não repetir a ação se a atualização visual falhar.
    setAvancoConcluido(true);
    fecharAvanco();
    try {
      await onAtualizar?.();
    } catch (error) {
      console.error("Falha ao atualizar a lista:", error);
    } finally {
      setOcupado(false);
    }
    await alert({
      tipo: "sucesso",
      titulo: envio ? "Pedido em entrega" : "Entrega confirmada",
      mensagem: envio
        ? "A separação foi finalizada e o envio registrado."
        : "A entrega foi registrada e o pedido concluído.",
    });
  };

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

        await withLoading(
          () => cotarFretePedido(pedido.id, Number(frete), previsao),
          "Salvando cotação e reservando estoque...",
        );
      } else if (separar) {
        await withLoading(
          () => confirmarSeparacaoPedido(pedido.id, previsao),
          "Confirmando separação...",
        );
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

  const abrirCancelamento = (modo = "cliente") => {
    if (ocupado || (modo === "cliente" ? !podeCancelar : !podeRecusar)) return;
    setModoModal(modo);
    setMotivo("");
    setObservacao("");
    setErroCancelamento("");
    setModalCancelar(true);
  };
  const cancelarPedido = async (e) => {
    e.preventDefault();
    if (ocupado || (modoModal === "cliente" ? !podeCancelar : !podeRecusar))
      return;
    const motivosValidos = modoModal === "cliente" ? MOTIVOS : MOTIVOS_RECUSA;
    if (!motivosValidos.includes(motivo)) {
      setErroCancelamento("Selecione um motivo.");
      return;
    }
    if (observacao.trim().length > 300) {
      setErroCancelamento("A observação deve ter até 300 caracteres.");
      return;
    }
    setOcupado(true);
    setErroCancelamento("");
    let erroOperacao = null;
    let cancelou = false;
    try {
      const operacao =
        modoModal === "cliente" ? cancelarPedidoCliente : recusarPedidoVendedor;
      const sucesso = await withLoading(
        () => operacao(pedido.id, motivo, observacao.trim()),
        modoModal === "cliente"
          ? "Cancelando pedido e liberando estoque..."
          : "Recusando pedido...",
      );
      if (!sucesso) throw new Error("Não foi possível concluir a operação.");
      cancelou = true;
      setModalCancelar(false);
      try {
        await onAtualizar?.();
      } catch (e) {
        console.error("Falha ao atualizar a lista:", e);
      }
    } catch (error) {
      console.error("Erro ao cancelar pedido:", error);
      erroOperacao = error.message || "Não foi possível concluir a operação.";
    } finally {
      setOcupado(false);
    }
    if (erroOperacao) {
      setErroCancelamento(erroOperacao);
      return;
    }
    if (cancelou)
      await alert({
        tipo: "sucesso",
        titulo:
          modoModal === "cliente" ? "Pedido cancelado" : "Pedido recusado",
        mensagem:
          modoModal === "cliente"
            ? "O pedido foi cancelado e o estoque reservado foi liberado."
            : "A recusa foi registrada e o estoque reservado, quando existente, foi liberado.",
      });
  };
  // ========================================
  // INTERFACE
  // ========================================

  return (
    <article className="relative bg-white border border-slate-200 rounded-xl shadow-sm p-4 space-y-3">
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

      {administrativo && pedido.canal_venda !== "balcao" && (
        <div className="absolute top-2 right-2 z-10 sm:static sm:flex sm:justify-end">
          <button
            type="button"
            onClick={abrirWhatsApp}
            title="Conversar com o cliente pelo WhatsApp"
            aria-label={`WhatsApp do cliente do pedido ${pedido.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-green-600 p-2 text-sm font-medium text-green-700 hover:bg-green-50 transition sm:px-3 sm:py-2"
          >
            <FontAwesomeIcon icon={faWhatsapp} className="text-lg" />
            <span className="hidden sm:inline">WhatsApp</span>
          </button>
        </div>
      )}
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
        {retiradaBalcao ? (
          <p className="font-medium">Venda de balcão · retirada no local</p>
        ) : (
          <>
            <p>
              Destino: {pedido.endereco?.cidade} - {pedido.endereco?.estado} ·
              CEP {pedido.endereco?.cep}
            </p>
            {administrativo && (
              <p>
                {pedido.endereco?.rua}, {pedido.endereco?.numero} ·{" "}
                {pedido.endereco?.bairro} {pedido.endereco?.complemento}
              </p>
            )}
          </>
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

        {!retiradaBalcao && (
          <p>Previsão de entrega: {dataBR(pedido.previsao_entrega)}</p>
        )}

        <p className="text-lg font-bold text-green-700">
          Total: {moeda(pedido.total)}
        </p>
      </div>

      {pedido.pago_em && (
        <section className="border-t border-slate-200 pt-3 text-sm space-y-1">
          <p className="font-semibold text-green-700">
            {pedido.pagamento_origem === "simulado"
              ? "Registro anterior · fora do financeiro"
              : "Pagamento confirmado"}
          </p>
          <p>Registrado em: {formatarDataHora(pedido.pago_em)}</p>
          {pedido.forma_pagamento_recebida && (
            <p>
              Forma de pagamento:{" "}
              {FORMAS_PAGAMENTO[pedido.forma_pagamento_recebida] ||
                pedido.forma_pagamento_recebida}
            </p>
          )}
          {administrativo && pedido.pagamento_origem === "manual" && (
            <p>Recebimento confirmado manualmente.</p>
          )}
          {administrativo && !pedido.pagamento_origem && (
            <p className="text-amber-700">
              Registro anterior sem classificação financeira.
            </p>
          )}
        </section>
      )}

      {administrativo &&
        pedido.controle_frete &&
        !retiradaBalcao &&
        Number(pedido.frete) > 0 && (
          <ControleRepasseFrete
            controle={pedido.controle_frete}
            permitido={!ocupado}
            onAtualizar={onAtualizar}
          />
        )}

      {/* REGISTROS DE ENVIO E ENTREGA */}
      {(pedido.enviado_em ||
        pedido.entregue_em ||
        pedido.data_entrega_efetiva) && (
        <section className="border-t border-slate-200 pt-3 text-sm space-y-1">
          {pedido.enviado_em && (
            <p>Enviado em: {formatarDataHora(pedido.enviado_em)}</p>
          )}
          {pedido.data_entrega_efetiva && (
            <p className="font-semibold text-green-700">
              Entregue em: {dataBR(pedido.data_entrega_efetiva)}
            </p>
          )}
          {pedido.recebido_por && (
            <p className="break-words">Recebido por: {pedido.recebido_por}</p>
          )}
          {pedido.entregue_em &&
            (administrativo || !pedido.data_entrega_efetiva) && (
              <p className="text-slate-500">
                Confirmação registrada em:{" "}
                {formatarDataHora(pedido.entregue_em)}
              </p>
            )}
          {administrativo && pedido.observacao_envio && (
            <p className="whitespace-pre-wrap break-words">
              Observação do envio: {pedido.observacao_envio}
            </p>
          )}
          {administrativo && pedido.observacao_entrega && (
            <p className="whitespace-pre-wrap break-words">
              Observação da entrega: {pedido.observacao_entrega}
            </p>
          )}
        </section>
      )}

      {["cancelado", "recusado"].includes(pedido.status) &&
        pedido.motivo_cancelamento && (
          <section className="border-t border-slate-200 pt-3 text-sm space-y-1">
            <p className="font-semibold text-red-600">
              Motivo: {pedido.motivo_cancelamento}
            </p>
            {pedido.observacao_cancelamento && (
              <p className="whitespace-pre-wrap break-words">
                Observações: {pedido.observacao_cancelamento}
              </p>
            )}
            {pedido.cancelado_em && (
              <p className="text-slate-500">
                Cancelado em: {formatarDataHora(pedido.cancelado_em)}
              </p>
            )}
          </section>
        )}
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
                onClick={() => abrirCancelamento("cliente")}
                disabled={ocupado}
                className="border border-red-500 text-red-600 hover:bg-red-500/10 rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {ocupado ? "Cancelando..." : "Cancelar pedido"}
              </button>
            )}
          </div>
        </div>
      )}

      {(podeRecusar || podeConfirmarPagamento) && (
        <div className="border-t border-slate-200 pt-3 space-y-2">
          <div className="flex flex-wrap gap-2">
            {podeRecusar && (
              <button
                type="button"
                onClick={() => abrirCancelamento("vendedor")}
                disabled={ocupado || avancoConcluido}
                className="border border-red-500 text-red-600 hover:bg-red-500/10 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50"
              >
                Recusar pedido
              </button>
            )}
            {podeConfirmarPagamento && (
              <button
                type="button"
                onClick={() => setModalPagamento(true)}
                disabled={ocupado || avancoConcluido || !reservaPagamentoValida}
                className="bg-green-700 hover:bg-green-800 rounded-lg px-4 py-2 text-sm font-medium text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirmar pagamento
              </button>
            )}
          </div>
          {podeConfirmarPagamento && !reservaPagamentoValida && (
            <p className="text-sm text-amber-700">
              Reserva indisponível, expirada ou valor inválido. Atualize a lista
              antes de confirmar.
            </p>
          )}
        </div>
      )}
      {podeConfirmarRetirada && (
        <button
          type="button"
          disabled={ocupado || avancoConcluido}
          onClick={confirmarRetirada}
          className="rounded-lg bg-green-700 hover:bg-green-800 text-white px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          Confirmar retirada no balcão
        </button>
      )}
      {(podeGerenciarEntrega ||
        podeFinalizarSeparacao ||
        podeConfirmarEntrega) && (
        <div className="flex flex-wrap gap-2">
          {podeGerenciarEntrega && (
            <button
              type="button"
              onClick={abrirEntrega}
              disabled={ocupado || avancoConcluido}
              className="border border-amber-500 text-amber-400 hover:bg-amber-500/10 rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer disabled:opacity-50"
            >
              Gerenciar entrega
            </button>
          )}
          {(podeFinalizarSeparacao || podeConfirmarEntrega) && (
            <button
              type="button"
              onClick={() =>
                setModalAvanco(podeFinalizarSeparacao ? "envio" : "entrega")
              }
              disabled={ocupado || avancoConcluido}
              className="bg-green-700 hover:bg-green-800 rounded-lg px-4 py-2 text-sm font-medium text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {podeFinalizarSeparacao
                ? "Finalizar separação"
                : "Confirmar entrega"}
            </button>
          )}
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
      {modalPagamento && (
        <ConfirmacaoPagamentoModal
          pedido={pedido}
          onFechar={fecharPagamento}
          onConfirmar={confirmarPagamento}
        />
      )}
      {modalAvanco && (
        <ModalAvancoPedido
          pedido={pedido}
          modo={modalAvanco}
          hoje={hoje}
          onFechar={fecharAvanco}
          onConfirmar={confirmarAvanco}
        />
      )}
      {modalEntrega &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-3 sm:p-6"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !ocupado)
                setModalEntrega(false);
            }}
          >
            <section
              ref={entregaRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`entrega-titulo-${pedido.id}`}
              className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#292929] p-5 sm:p-6 text-white shadow-2xl"
            >
              <h3
                id={`entrega-titulo-${pedido.id}`}
                className="text-xl font-bold"
              >
                Gerenciar entrega do pedido #{pedido.id}
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Frete atual:{" "}
                {pedido.frete == null
                  ? "A cotar"
                  : Number(pedido.frete) === 0
                    ? "Grátis"
                    : moeda(pedido.frete)}
                . O valor não será alterado.
              </p>
              <p className="mt-1 text-sm text-slate-300">
                Previsão atual: {dataBR(pedido.previsao_entrega)}
              </p>
              <form onSubmit={salvarEntrega} className="mt-5 space-y-4">
                <label
                  className="block text-sm font-medium"
                  htmlFor={`nova-entrega-${pedido.id}`}
                >
                  Nova previsão de entrega *
                  <input
                    ref={entregaInputRef}
                    id={`nova-entrega-${pedido.id}`}
                    type="date"
                    required
                    min={hoje}
                    value={novaPrevisao}
                    disabled={ocupado}
                    onChange={(e) => setNovaPrevisao(e.target.value)}
                    className="mt-2 block w-full rounded-lg border border-slate-500 bg-[#242424] p-3 text-white"
                  />
                </label>
                <label
                  className="block text-sm font-medium"
                  htmlFor={`motivo-entrega-${pedido.id}`}
                >
                  Motivo da alteração *
                  <textarea
                    id={`motivo-entrega-${pedido.id}`}
                    required
                    minLength={5}
                    maxLength={500}
                    rows={3}
                    value={motivoEntrega}
                    disabled={ocupado}
                    onChange={(e) => setMotivoEntrega(e.target.value)}
                    placeholder="Explique a necessidade de alterar a previsão..."
                    className="mt-2 block w-full resize-y rounded-lg border border-slate-500 bg-[#242424] p-3 text-white"
                  />
                  <span className="mt-1 block text-right text-xs text-slate-400">
                    {motivoEntrega.length}/500
                  </span>
                </label>
                {erroEntrega && (
                  <p role="alert" className="text-sm text-red-300">
                    {erroEntrega}
                  </p>
                )}
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => setModalEntrega(false)}
                    className="rounded-lg border border-slate-500 px-5 py-2.5 disabled:opacity-50"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={
                      ocupado ||
                      !novaPrevisao ||
                      motivoEntrega.trim().length < 5
                    }
                    className="rounded-lg bg-[#d7b77a] px-5 py-2.5 font-semibold text-[#29251d] disabled:opacity-50"
                  >
                    Salvar previsão
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body,
        )}
      {modalCancelar &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-3 sm:p-6"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !ocupado)
                setModalCancelar(false);
            }}
          >
            <section
              ref={modalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`cancelar-titulo-${pedido.id}`}
              className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#292929] p-5 sm:p-6 text-white shadow-2xl"
            >
              <h3
                id={`cancelar-titulo-${pedido.id}`}
                className="text-xl font-bold"
              >
                {modoModal === "cliente" ? "Cancelar" : "Recusar"} pedido #
                {pedido.id}
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                {modoModal === "cliente"
                  ? "O cancelamento libera as unidades reservadas. Esta ação não pode ser desfeita."
                  : "A recusa será informada ao cliente e liberará o estoque reservado, se houver. Esta ação não pode ser desfeita."}
              </p>
              <form onSubmit={cancelarPedido} className="mt-5 space-y-4">
                <label
                  className="block text-sm font-medium"
                  htmlFor={`motivo-${pedido.id}`}
                >
                  Motivo{" "}
                  {modoModal === "cliente" ? "do cancelamento" : "da recusa"} *
                  <select
                    ref={motivoRef}
                    id={`motivo-${pedido.id}`}
                    required
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    disabled={ocupado}
                    className="mt-2 block w-full rounded-lg border border-slate-500 bg-[#242424] p-3 text-white"
                  >
                    <option value="">Selecione um motivo</option>
                    {(modoModal === "cliente" ? MOTIVOS : MOTIVOS_RECUSA).map(
                      (m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <label
                  className="block text-sm font-medium"
                  htmlFor={`observacao-${pedido.id}`}
                >
                  Observações (opcional)
                  <textarea
                    id={`observacao-${pedido.id}`}
                    value={observacao}
                    maxLength={300}
                    rows={3}
                    onChange={(e) => setObservacao(e.target.value)}
                    disabled={ocupado}
                    className="mt-2 block w-full resize-y rounded-lg border border-slate-500 bg-[#242424] p-3 text-white"
                    placeholder="Se desejar, explique o motivo..."
                  />
                  <span className="mt-1 block text-right text-xs text-slate-400">
                    {observacao.length}/300
                  </span>
                </label>
                {erroCancelamento && (
                  <p role="alert" className="text-sm text-red-300">
                    {erroCancelamento}
                  </p>
                )}
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => setModalCancelar(false)}
                    className="rounded-lg border border-slate-500 px-5 py-2.5 disabled:opacity-50"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={ocupado || !motivo}
                    className="rounded-lg bg-red-600 px-5 py-2.5 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {ocupado
                      ? "Processando..."
                      : modoModal === "cliente"
                        ? "Confirmar cancelamento"
                        : "Confirmar recusa"}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body,
        )}
    </article>
  );
};

export default PedidoCard;
