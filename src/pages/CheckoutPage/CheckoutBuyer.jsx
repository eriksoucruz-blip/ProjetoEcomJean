import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser } from "@fortawesome/free-solid-svg-icons";

const CheckoutBuyer = ({ usuario }) => {
  const cardStyle = "bg-white border border-slate-200 rounded-xl shadow-sm p-4";

  return (
    <div className={cardStyle}>
      <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
        <FontAwesomeIcon icon={faUser} />
        Dados do comprador
      </h2>

      <div className="text-sm text-slate-600 space-y-1">
        <p className="font-semibold text-slate-900">
          {usuario?.nome || "Usuário"}
        </p>

        <p>{usuario?.email || "E-mail não informado"}</p>

        <p>{usuario?.telefone || "Telefone não informado"}</p>
      </div>
    </div>
  );
};

export default CheckoutBuyer;
