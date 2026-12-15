import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCashRegister, faPenToSquare } from "@fortawesome/free-solid-svg-icons";
import { useAlert } from "../contexts/AlertContext";

const AdminProductActions = ({ product, compact = false }) => {
  const { alert } = useAlert();
  const avisar = (acao) => alert({
    tipo: "info",
    titulo: `${acao} — em desenvolvimento`,
    mensagem: `${product.name || "Produto"}${product.sku ? ` (${product.sku})` : ""}. A ação será implementada em uma próxima etapa. Nenhum dado foi alterado.`,
    textoBotao: "OK",
  });

  const classe = `hmo-product-action flex items-center justify-center gap-2 w-full rounded-lg transition duration-300 cursor-pointer ${compact ? "p-2 text-sm" : "p-3 font-semibold"}`;

  return (
    <>
      <button type="button" className={`${classe} hmo-action-primary`} onClick={() => avisar("Vender")}>
        <FontAwesomeIcon icon={faCashRegister} /> Vender
      </button>
      <button type="button" className={`${classe} hmo-action-secondary`} onClick={() => avisar("Editar cadastro")}>
        <FontAwesomeIcon icon={faPenToSquare} /> Editar cadastro
      </button>
    </>
  );
};

export default AdminProductActions;
