import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLock } from "@fortawesome/free-solid-svg-icons";

const formatarPreco = (valor) =>
  Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const CheckoutSummary = ({
  modo = "valores",
  subtotal = 0,
  frete = 0,
  total = 0,
  enderecoValido = false,
  estoqueValido = false,
  podeFinalizar = false,
  onFinalizar,
}) => {
  // ==========================================
  // SUBTOTAL E FRETE
  // ==========================================

  if (modo === "valores") {
    return (
      <div className="border-t border-slate-200 p-4 space-y-2 text-sm shrink-0">
        <div className="flex justify-between">
          <span className="text-slate-600">Subtotal</span>

          <span className="font-medium text-slate-900">
            {formatarPreco(subtotal)}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-slate-600">Frete simulado</span>

          <span className="font-medium text-green-600">
            {frete === 0 ? "Grátis" : formatarPreco(frete)}
          </span>
        </div>
      </div>
    );
  }

  // ==========================================
  // RODAPÉ FIXO
  // ==========================================

  if (modo === "rodape") {
    return (
      <div className="bg-white border-t border-slate-200 shadow-lg shrink-0">
        <div className="max-w-7xl mx-auto p-4 flex items-center justify-between gap-4">
          {/* TOTAL */}

          <div className="min-w-0">
            <p className="text-xs text-slate-500">Total do pedido</p>

            <p className="text-xl md:text-2xl font-bold text-green-700">
              {formatarPreco(total)}
            </p>

            {!enderecoValido && (
              <p className="text-xs text-orange-600 mt-1">
                Informe o endereço.
              </p>
            )}

            {!estoqueValido && (
              <p className="text-xs text-red-600 mt-1">
                Revise o estoque dos produtos.
              </p>
            )}
          </div>

          {/* FINALIZAR */}

          <button
            type="button"
            disabled={!podeFinalizar}
            onClick={onFinalizar}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-5 md:px-10 py-3 flex items-center justify-center gap-2 cursor-pointer transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base shrink-0"
          >
            <FontAwesomeIcon icon={faLock} />
            Finalizar pedido
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default CheckoutSummary;
