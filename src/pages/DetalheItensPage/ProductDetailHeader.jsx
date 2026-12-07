import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";

const ProductDetailHeader = () => {
  const navigate = useNavigate();

  const voltarPagina = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  return (
    <button
      type="button"
      onClick={voltarPagina}
      className="flex items-center gap-2 text-slate-600 hover:text-blue-600 mb-6 cursor-pointer"
    >
      <FontAwesomeIcon icon={faArrowLeft} />
      Voltar para os produtos
    </button>
  );
};

export default ProductDetailHeader;
