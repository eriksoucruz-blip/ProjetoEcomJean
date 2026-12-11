import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faCircleCheck,
  faCircleXmark,
  faCircleInfo,
  faTriangleExclamation,
  faQuestionCircle,
} from "@fortawesome/free-solid-svg-icons";

import { useAlert } from "../contexts/AlertContext";

const estilos = {
  sucesso: {
    icon: faCircleCheck,
    cor: "text-green-600",
    fundo: "bg-green-100",
    botao: "bg-green-600 hover:bg-green-700",
  },
  erro: {
    icon: faCircleXmark,
    cor: "text-red-600",
    fundo: "bg-red-100",
    botao: "bg-red-600 hover:bg-red-700",
  },
  info: {
    icon: faCircleInfo,
    cor: "text-blue-600",
    fundo: "bg-blue-100",
    botao: "bg-blue-600 hover:bg-blue-700",
  },
  aviso: {
    icon: faTriangleExclamation,
    cor: "text-amber-600",
    fundo: "bg-amber-100",
    botao: "bg-amber-600 hover:bg-amber-700",
  },
  confirmacao: {
    icon: faQuestionCircle,
    cor: "text-blue-600",
    fundo: "bg-blue-100",
    botao: "bg-slate-950 hover:bg-slate-700",
  },
};

const AlertDialog = () => {
  const { dialog, fechar } = useAlert();
  const botaoPrincipalRef = useRef(null);

  useEffect(() => {
    if (!dialog) return;

    const overflowAnterior = document.body.style.overflow;
    const focoAnterior = document.activeElement;

    document.body.style.overflow = "hidden";

    botaoPrincipalRef.current?.focus();

    const controlarTeclado = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fechar(false);
      }

      // Mantém o foco dentro do diálogo.
      if (e.key === "Tab") {
        const botoes = Array.from(
          document.querySelectorAll(
            "[data-alert-dialog] button:not([disabled])",
          ),
        );

        if (!botoes.length) return;

        const primeiro = botoes[0];
        const ultimo = botoes[botoes.length - 1];

        if (e.shiftKey && document.activeElement === primeiro) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primeiro.focus();
        }
      }
    };

    document.addEventListener("keydown", controlarTeclado);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", controlarTeclado);
      focoAnterior?.focus?.();
    };
  }, [dialog, fechar]);

  if (!dialog) return null;

  const estilo = estilos[dialog.tipo] || estilos.info;

  const confirmar = dialog.modo === "confirmacao";

  return createPortal(
    <div className="fixed inset-0 z-[10000] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        data-alert-dialog
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="alert-titulo"
        aria-describedby="alert-mensagem"
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 sm:p-8 text-center"
      >
        {/* ÍCONE */}

        <div
          className={`w-20 h-20 rounded-full mx-auto mb-5 flex items-center justify-center ${estilo.fundo}`}
        >
          <FontAwesomeIcon
            icon={estilo.icon}
            className={`text-4xl ${estilo.cor}`}
          />
        </div>

        {/* TÍTULO */}

        <h2 id="alert-titulo" className="text-2xl font-bold text-slate-900">
          {dialog.titulo}
        </h2>

        {/* MENSAGEM */}

        <p
          id="alert-mensagem"
          className="text-slate-600 mt-3 mb-7 text-sm leading-relaxed whitespace-pre-line"
        >
          {dialog.mensagem}
        </p>

        {/* BOTÕES */}

        <div className="flex flex-col-reverse sm:flex-row justify-center gap-3">
          <button
            ref={botaoPrincipalRef}
            type="button"
            onClick={() => fechar(true)}
            className={`${estilo.botao} text-white rounded-lg px-8 py-3 font-semibold cursor-pointer transition`}
          >
            {confirmar ? dialog.textoConfirmar : dialog.textoBotao}
          </button>

          {confirmar && (
            <button
              type="button"
              onClick={() => fechar(false)}
              className="border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg px-6 py-3 font-medium cursor-pointer transition"
            >
              {dialog.textoCancelar}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default AlertDialog;
