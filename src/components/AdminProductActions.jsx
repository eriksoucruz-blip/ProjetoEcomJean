
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCashRegister, faPenToSquare } from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";

const AdminProductActions = ({ product, compact = false }) => {
  const navigate = useNavigate();
  const indisponivel = product.active === false || (product.stock != null && Number(product.stock)<=0);
  const classe = `hmo-product-action flex items-center justify-center gap-2 w-full rounded-lg transition duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${compact ? "p-2 text-sm" : "p-3 font-semibold"}`;

  return (
    <>
      <button type="button" className={`${classe} hmo-action-primary`} disabled={indisponivel} onClick={() => navigate(`/admin/vendas/balcao/${product.id}`)}>
        <FontAwesomeIcon icon={faCashRegister} /> Vender
      </button>
      <button type="button" className={`${classe} hmo-action-secondary`} onClick={() => navigate(`/admin/produtos/${product.id}/editar`)}>
        <FontAwesomeIcon icon={faPenToSquare} /> Editar cadastro
      </button>
    </>
  );
};

export default AdminProductActions;
