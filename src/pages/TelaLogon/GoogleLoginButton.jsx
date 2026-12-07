import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGoogle } from "@fortawesome/free-brands-svg-icons";

const GoogleLoginButton = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-center gap-3
      border border-gray-300 rounded-lg p-3
      bg-white hover:bg-gray-100 text-slate-800
      cursor-pointer transition duration-300"
    >
      <FontAwesomeIcon
        icon={faGoogle}
        className="text-blue-600 text-xl"
      />
      Acessar com Google
    </button>
  );
};

export default GoogleLoginButton;