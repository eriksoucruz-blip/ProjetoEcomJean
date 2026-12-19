import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLock, faTruck } from "@fortawesome/free-solid-svg-icons";

const formatarPreco = (valor) =>
  Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const CheckoutSummary = ({
  modo = "valores",
  subtotal = 0,
  subtotalOriginal = 0,
  descontoPix = 0,
  precosValidos = true,
  frete = null,
  total = null,
  resultadoFrete = {
    tipo: "pendente",
    mensagem: "Informe o endereço de entrega.",
  },
  enderecoValido = false,
  estoqueValido = false,
  produtosCompletos = true,
  podeFinalizar = false,
  podeSolicitarCotacao = false,
  onFinalizar,
  onSolicitarCotacao,
  onTentarFrete,
}) => {
  const tipo = resultadoFrete.tipo;
  const manual = tipo === "manual";
  const gratis = tipo === "gratis" && frete === 0;
  const cotacao = tipo === "vendedor";
  const consultando = tipo === "consultando";
  const erro = tipo === "erro";
  const textoFrete = gratis
    ? "Grátis"
    : manual
      ? "Grátis, prazo a definir"
      : cotacao
        ? "A cotar"
        : consultando
          ? "Consultando..."
          : erro
            ? "Não confirmado"
            : "Aguardando endereço";
  const corFrete =
    gratis || manual
      ? "text-green-700"
      : cotacao
        ? "text-amber-700"
        : erro
          ? "text-red-600"
          : "text-slate-500";

  if (modo === "valores") {
    return (
      <div className="border-t border-slate-200 p-4 space-y-2 text-sm shrink-0">
        {descontoPix > 0 && (
          <>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Produtos (preço normal)</span>
              <span className="font-medium">{formatarPreco(subtotalOriginal)}</span>
            </div>
            <div className="flex justify-between gap-2 text-green-700">
              <span>Desconto no Pix</span>
              <span className="font-medium">− {formatarPreco(descontoPix)}</span>
            </div>
          </>
        )}
        <div className="flex justify-between">
          <span className="text-slate-600">Subtotal</span>
          <span className="font-medium text-slate-900">
            {precosValidos ? formatarPreco(subtotal) : "—"}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-600">Frete</span>
          <span className={`font-medium ${corFrete}`}>{textoFrete}</span>
        </div>

        <p role="status" aria-live="polite" className={`text-xs ${corFrete}`}>
          {resultadoFrete.mensagem}
        </p>

        {erro && (
          <button
            type="button"
            onClick={onTentarFrete}
            className="text-sm font-medium text-blue-600 hover:text-blue-800 underline cursor-pointer"
          >
            Tentar novamente
          </button>
        )}
      </div>
    );
  }

  if (modo === "rodape") {
    // No rodapé, o total nulo significa frete ainda não definido.
    const totalConfirmado = tipo === "gratis" && total !== null;
    return (
      <div className="bg-white border-t border-slate-200 shadow-lg shrink-0">
        <div className="max-w-7xl mx-auto p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {totalConfirmado ? "Total do pedido" : "Subtotal dos produtos"}
            </p>
            <p className="text-xl md:text-2xl font-bold text-green-700">
              {precosValidos ? formatarPreco(totalConfirmado ? total : subtotal) : "—"}
            </p>
            {cotacao && (
              <p className="text-xs text-amber-700">
                Frete e total final sujeitos à cotação.
              </p>
            )}
            {!enderecoValido && (
              <p className="text-xs text-orange-600 mt-1">
                Informe o endereço.
              </p>
            )}
            {!produtosCompletos && (
              <p className="text-xs text-red-600 mt-1">
                Revise os produtos do carrinho.
              </p>
            )}
            {!precosValidos && (
              <p className="text-xs text-red-600 mt-1">
                Confira os preços dos produtos antes de finalizar.
              </p>
            )}
            {!estoqueValido && (
              <p className="text-xs text-red-600 mt-1">
                Revise o estoque dos produtos.
              </p>
            )}
          </div>

          <div className="flex flex-wrap sm:justify-end gap-2">
            {cotacao && (
              <button
                type="button"
                disabled={!podeSolicitarCotacao}
                onClick={onSolicitarCotacao}
                className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700 text-white rounded-lg px-3 md:px-5 py-3 flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
              >
                <FontAwesomeIcon icon={faTruck} />
                Solicitar cotação de frete
              </button>
            )}

            <button
              type="button"
              disabled={!podeFinalizar}
              onClick={onFinalizar}
              className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 md:px-8 py-3 flex items-center justify-center gap-2 cursor-pointer transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base whitespace-nowrap"
            >
              <FontAwesomeIcon icon={faLock} />
              Finalizar pedido
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default CheckoutSummary;
