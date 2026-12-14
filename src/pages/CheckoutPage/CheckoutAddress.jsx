import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLocationDot } from "@fortawesome/free-solid-svg-icons";

const CheckoutAddress = ({ endereco, enderecoValido, onAlterarEndereco }) => {
  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
      {/* TÍTULO */}

      <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
        <FontAwesomeIcon icon={faLocationDot} />
        Endereço de entrega
      </h2>

      {enderecoValido ? (
        <div className="text-sm text-slate-600">
          {/* LINHA 1: RUA, NÚMERO E COMPLEMENTO */}

          <p className="font-medium text-slate-900">
            {endereco.rua}, {endereco.numero}
            {endereco.complemento && ` - ${endereco.complemento}`}
          </p>

          {/* LINHA 2: BAIRRO, CIDADE, ESTADO E CEP */}

          <p className="mt-1 text-slate-600">
            {endereco.bairro} • {endereco.cidade} - {endereco.estado} • CEP:{" "}
            {endereco.cep}
          </p>
        </div>
      ) : (
        <p className="text-sm text-orange-600">
          Nenhum endereço de entrega informado.
        </p>
      )}

      {/* BOTÃO */}

      <button
        type="button"
        onClick={onAlterarEndereco}
        className="mt-3 border border-blue-600 text-blue-600 hover:bg-blue-50 rounded-lg px-4 py-2 text-sm cursor-pointer transition duration-300"
      >
        {enderecoValido ? "Alterar endereço" : "Informar endereço"}
      </button>
    </section>
  );
};

export default CheckoutAddress;
