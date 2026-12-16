import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faTruckFast,
  faCalendarDays,
  faCircleCheck,
  faTriangleExclamation,
  faLocationDot,
} from "@fortawesome/free-solid-svg-icons";

import { formatarPrevisaoEntrega } from "../../services/freteService";

const ResultadoFrete = ({ resultado, compacto = false }) => {
  if (!resultado) return null;

  const tipo = resultado.tipo;

  // AGUARDANDO CONSULTA
  if (tipo === "pendente") {
    return (
      <p className="text-sm opacity-70">
        Informe o CEP para consultar a entrega.
      </p>
    );
  }

  if (tipo === "consultando") {
    return (
      <div role="status" className="flex items-center gap-3 text-sm opacity-80">
        <div className="w-5 h-5 border-2 border-slate-500 border-t-amber-400 rounded-full animate-spin" />
        Consultando condições de entrega...
      </div>
    );
  }

  // ERRO
  if (tipo === "erro") {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-500/40 bg-red-950/20 p-3 text-sm text-red-300"
      >
        <FontAwesomeIcon icon={faTriangleExclamation} className="mr-2" />

        {resultado.mensagem}
      </div>
    );
  }

  const gratis = tipo === "gratis";
  const manual = tipo === "manual";

  const titulo = gratis
    ? "Entrega gratuita disponível"
    : manual
      ? "Entrega gratuita"
      : "Entrega mediante cotação";

  return (
    <div
      className={`
        rounded-xl border
        ${gratis ? "border-green-600/40" : "border-amber-500/40"}
        bg-[#292929]
        text-white
        ${compacto ? "p-3" : "p-4"}
      `}
    >
      {/* CABEÇALHO */}

      <div className="flex items-start gap-3">
        <div
          className={`
            w-10 h-10 rounded-lg shrink-0
            flex items-center justify-center
            ${
              gratis
                ? "bg-green-900/40 text-green-400"
                : "bg-amber-900/30 text-amber-400"
            }
          `}
        >
          <FontAwesomeIcon icon={faTruckFast} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-sm">{titulo}</h3>

          <p className="text-xs text-slate-300 mt-1">{resultado.mensagem}</p>
        </div>

        {gratis && (
          <FontAwesomeIcon icon={faCircleCheck} className="text-green-400" />
        )}
      </div>

      {/* DESTINO */}

      {resultado.cidade && (
        <div className="flex items-start gap-2 text-xs text-slate-300 mt-3">
          <FontAwesomeIcon
            icon={faLocationDot}
            className="mt-0.5 text-amber-400"
          />

          <span>
            {resultado.cidade} - {resultado.uf}
          </span>
        </div>
      )}

      {/* PREVISÃO */}

      <div className="border-t border-slate-600 mt-3 pt-3">
        <div className="flex items-start gap-2">
          <FontAwesomeIcon
            icon={faCalendarDays}
            className="text-amber-400 mt-1"
          />

          <div className="min-w-0">
            <p className="text-xs text-slate-400">Previsão de entrega</p>

            {resultado.dataEntrega ? (
              <p className="text-sm font-semibold text-green-400 mt-1 capitalize">
                {formatarPrevisaoEntrega(resultado.dataEntrega)}
              </p>
            ) : (
              <p className="text-sm font-medium text-amber-300 mt-1">
                {manual
                  ? "Aguardando definição da administração"
                  : "A definir após cotação"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultadoFrete;
