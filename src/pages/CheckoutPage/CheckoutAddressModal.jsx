import { useEffect, useRef } from "react";

const camposEndereco = [
  {
    campo: "cep",
    label: "CEP",
    span: "col-span-2",
  },
  {
    campo: "rua",
    label: "Rua",
    span: "col-span-2",
  },
  {
    campo: "numero",
    label: "Número",
    span: "col-span-1",
  },
  {
    campo: "complemento",
    label: "Complemento",
    span: "col-span-1",
  },
  {
    campo: "bairro",
    label: "Bairro",
    span: "col-span-2",
  },
  {
    campo: "cidade",
    label: "Cidade",
    span: "col-span-1",
  },
  {
    campo: "estado",
    label: "Estado / UF",
    span: "col-span-1",
  },
];

const CheckoutAddressModal = ({
  usuario,
  enderecoTemporario,
  onAtualizarEndereco,
  onSelecionarEnderecoPrincipal,
  onSalvar,
  onCancelar,
}) => {
  const modalRef = useRef(null);
  const botaoCancelarRef = useRef(null);

  const inputStyle =
    "w-full min-w-0 border border-slate-300 rounded-lg p-2 text-sm outline-none focus:border-blue-600";

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;
    const focoAnterior = document.activeElement;

    document.body.style.overflow = "hidden";
    botaoCancelarRef.current?.focus({ preventScroll: true });

    const controlarTeclado = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancelar();
      }

      if (e.key === "Tab") {
        const elementos = Array.from(
          modalRef.current?.querySelectorAll(
            "button:not([disabled]), input:not([disabled])",
          ) || [],
        );

        if (!elementos.length) return;

        const primeiro = elementos[0];
        const ultimo = elementos[elementos.length - 1];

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
      focoAnterior?.focus?.({ preventScroll: true });
    };
  }, [onCancelar]);

  return (
    <div
      className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onCancelar();
        }
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-endereco"
        className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90dvh] overflow-y-auto p-5"
      >
        {/* TÍTULO */}

        <h2
          id="titulo-modal-endereco"
          className="text-xl font-bold text-slate-900 mb-4"
        >
          Selecionar endereço de entrega
        </h2>

        {/* ENDEREÇO PRINCIPAL */}

        {usuario?.endereco && (
          <button
            type="button"
            onClick={onSelecionarEnderecoPrincipal}
            className="w-full text-left border border-blue-300 bg-blue-50 rounded-lg p-3 mb-4 text-sm cursor-pointer hover:bg-blue-100 transition"
          >
            <p className="font-semibold text-slate-900">
              Utilizar endereço principal
            </p>

            <p className="text-slate-600 mt-1">
              {usuario.endereco.rua}, {usuario.endereco.numero}
            </p>

            {usuario.endereco.complemento && (
              <p className="text-slate-600">{usuario.endereco.complemento}</p>
            )}

            <p className="text-slate-600">
              {usuario.endereco.cidade} - {usuario.endereco.estado}
            </p>
          </button>
        )}

        {/* FORMULÁRIO */}

        <form onSubmit={onSalvar} className="grid grid-cols-2 gap-3">
          {camposEndereco.map((item) => (
            <div key={item.campo} className={item.span}>
              <label
                htmlFor={`endereco-${item.campo}`}
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                {item.label}
              </label>

              <input
                id={`endereco-${item.campo}`}
                name={item.campo}
                type="text"
                className={inputStyle}
                value={enderecoTemporario?.[item.campo] || ""}
                onChange={(e) =>
                  onAtualizarEndereco(item.campo, e.target.value)
                }
                required={item.campo !== "complemento"}
                pattern={
                  item.campo === "cep" ? "[0-9]{5}-?[0-9]{3}" : undefined
                }
                maxLength={
                  item.campo === "cep"
                    ? 9
                    : item.campo === "estado"
                      ? 2
                      : undefined
                }
                autoComplete={
                  item.campo === "cep"
                    ? "postal-code"
                    : item.campo === "rua"
                      ? "address-line1"
                      : item.campo === "complemento"
                        ? "address-line2"
                        : item.campo === "cidade"
                          ? "address-level2"
                          : item.campo === "estado"
                            ? "address-level1"
                            : "off"
                }
              />
            </div>
          ))}

          {/* BOTÕES */}

          <div className="col-span-2 grid grid-cols-2 gap-3 mt-3">
            <button
              ref={botaoCancelarRef}
              type="button"
              onClick={onCancelar}
              className="border border-slate-300 rounded-lg p-3 text-slate-700 hover:bg-slate-100 cursor-pointer transition"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-3 font-medium cursor-pointer transition"
            >
              Utilizar endereço
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutAddressModal;
