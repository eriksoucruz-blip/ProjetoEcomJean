import { Link } from "react-router-dom";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faCalendarDays,
  faBox,
  faTruckFast,
  faEye,
} from "@fortawesome/free-solid-svg-icons";

const PurchaseCard = ({ pedido }) => {
  const formatarData = (data) => {
    if (!data) return null;

    return new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR");
  };

  const valorFormatado = pedido.valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const coresStatus = {
    "Aguardando aprovação": "bg-yellow-100 text-yellow-700",
    Aprovado: "bg-blue-100 text-blue-700",
    "Em entrega": "bg-purple-100 text-purple-700",
    Entregue: "bg-green-100 text-green-700",
    Cancelado: "bg-red-100 text-red-700",
  };

  const previsaoEntrega = () => {
    if (!pedido.entregaInicio || !pedido.entregaFim) {
      return "Aguardando definição da entrega";
    }

    if (pedido.entregaInicio === pedido.entregaFim) {
      return `Entrega prevista para ${formatarData(pedido.entregaInicio)}`;
    }

    return `Previsão entre ${formatarData(
      pedido.entregaInicio,
    )} e ${formatarData(pedido.entregaFim)}`;
  };

  return (
    <article className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* INFORMAÇÕES */}

        <div className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            Pedido #{pedido.id}
          </h2>

          <div className="flex flex-wrap gap-4 text-sm text-slate-500">
            <span className="flex items-center gap-2">
              <FontAwesomeIcon icon={faCalendarDays} />
              {formatarData(pedido.data)}
            </span>

            <span className="flex items-center gap-2">
              <FontAwesomeIcon icon={faBox} />
              {pedido.quantidade} itens
            </span>
          </div>

          {/* PREVISÃO DE ENTREGA */}

          <p className="flex items-center gap-2 text-sm text-slate-700">
            <FontAwesomeIcon icon={faTruckFast} className="text-blue-600" />

            {previsaoEntrega()}
          </p>
        </div>

        {/* VALOR E STATUS */}

        <div className="flex flex-col md:items-end gap-3">
          <span className="text-xl font-bold text-slate-900">
            {valorFormatado}
          </span>

          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              coresStatus[pedido.status] || "bg-slate-100 text-slate-700"
            }`}
          >
            {pedido.status}
          </span>

          <Link
            to={`/history/${pedido.id}`}
            className="bg-slate-950 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm flex items-center justify-center gap-2 transition"
          >
            <FontAwesomeIcon icon={faEye} />
            Visualizar detalhes
          </Link>
        </div>
      </div>
    </article>
  );
};

export default PurchaseCard;
