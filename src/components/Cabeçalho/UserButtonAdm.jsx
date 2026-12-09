import { useAuthContext } from "../../contexts/AuthContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHandshake,
  faFileCirclePlus,
  faMoneyBillTrendUp,
  faBoxesPacking,
} from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";

const UserButtonAdm = () => {
  const { usuario, autenticado, logout } = useAuthContext();

  return (
    <div className="flex items-center justify-end gap-3">
      <Link
        to="/admin/vendas"
        className="px-2 text-white hover:text-blue-400
              transition duration-300"
      >
        <FontAwesomeIcon icon={faHandshake} size="xl" />
      </Link>

      <Link
        to="/admin/produtos/novo"
        className="px-2 text-white hover:text-blue-400
              transition duration-300"
      >
        <FontAwesomeIcon icon={faFileCirclePlus} size="xl" />
      </Link>

      <Link
        to="/history"
        className="px-2 text-white hover:text-blue-400
              transition duration-300"
      >
        <FontAwesomeIcon icon={faBoxesPacking} size="xl" />
      </Link>

      <Link
        to="/admin/financeiro"
        className="px-2 text-white hover:text-blue-400
              transition duration-300"
      >
        <FontAwesomeIcon icon={faMoneyBillTrendUp} size="xl" />
      </Link>
    </div>
  );
};

export default UserButtonAdm;
