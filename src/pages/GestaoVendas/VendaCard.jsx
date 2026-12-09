import { Link } from "react-router-dom";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faEye,
  faCalendarDays,
  faBox,
} from "@fortawesome/free-solid-svg-icons";

const VendaCard = ({ venda }) => {
  const valorFormatado = venda.valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const dataFormatada = new Date(`${venda.data}T12:00:00`).toLocaleDateString(
    "pt-BR",
  );

  const coresStatus = {
    Pendente: "bg-yellow-100 text-yellow-700",
    Aprovado: "bg-blue-100 text-blue-700",
    "Em entrega": "bg-purple-100 text-purple-700",
    Entregue: "bg-green-100 text-green-700",
    Cancelado: "bg-red-100 text-red-700",
  };

  return (
    <article className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* DADOS */}

        <div className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            Pedido #{venda.id}
          </h2>

          <p className="text-slate-700">{venda.cliente}</p>

          <div className="flex flex-wrap gap-4 text-sm text-slate-500">
            <span className="flex items-center gap-2">
              <FontAwesomeIcon icon={faCalendarDays} />
              {dataFormatada}
            </span>

            <span className="flex items-center gap-2">
              <FontAwesomeIcon icon={faBox} />
              {venda.quantidade} itens
            </span>
          </div>
        </div>

        {/* VALOR E STATUS */}

        <div className="flex flex-col md:items-end gap-3">
          <span className="text-xl font-bold text-slate-900">
            {valorFormatado}
          </span>

          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              coresStatus[venda.status] || "bg-slate-100 text-slate-700"
            }`}
          >
            {venda.status}
          </span>

          <Link
            to={`/admin/vendas/${venda.id}`}
            className="bg-slate-950 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm flex items-center justify-center gap-2 transition"
          >
            <FontAwesomeIcon icon={faEye} />
            Visualizar pedido
          </Link>
        </div>
      </div>
    </article>
  );
};

export default VendaCard;
