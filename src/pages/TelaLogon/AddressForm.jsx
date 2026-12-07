const AddressForm = ({ endereco, onChange }) => {
  const inputStyle = "w-full border border-gray-300 bg-white rounded-lg p-3 text-sm outline-none focus:border-blue-500";

  const estados = [
    "AC", "AL", "AP", "AM", "BA", "CE", "DF",
    "ES", "GO", "MA", "MT", "MS", "MG", "PA",
    "PB", "PR", "PE", "PI", "RJ", "RN", "RS",
    "RO", "RR", "SC", "SP", "SE", "TO",
  ];

  const atualizarCampo = (campo, valor) => {
    onChange({
      ...endereco,
      [campo]: valor,
    });
  };

  return (
    <div className="flex flex-col gap-3">

      <h2 className="text-base font-semibold text-slate-900">
        Endereço principal
      </h2>

      <div className="grid grid-cols-2 gap-3">

        {/* CEP */}
        <div className="col-span-2">
          <label className="text-sm">CEP</label>

          <input
            className={inputStyle}
            placeholder="00000-000"
            value={endereco.cep}
            onChange={(e) =>
              atualizarCampo("cep", e.target.value)
            }
            inputMode="numeric"
            maxLength={9}
            pattern="[0-9]{5}-?[0-9]{3}"
            autoComplete="postal-code"
            required
          />
        </div>

        {/* Rua */}
        <div className="col-span-2">
          <label className="text-sm">Rua / Logradouro</label>

          <input
            className={inputStyle}
            placeholder="Nome da rua"
            value={endereco.rua}
            onChange={(e) =>
              atualizarCampo("rua", e.target.value)
            }
            required
          />
        </div>

        {/* Número */}
        <div>
          <label className="text-sm">Número</label>

          <input
            className={inputStyle}
            placeholder="123"
            value={endereco.numero}
            onChange={(e) =>
              atualizarCampo("numero", e.target.value)
            }
            required
          />
        </div>

        {/* Complemento */}
        <div>
          <label className="text-sm">Complemento</label>

          <input
            className={inputStyle}
            placeholder="Opcional"
            value={endereco.complemento}
            onChange={(e) =>
              atualizarCampo("complemento", e.target.value)
            }
          />
        </div>

        {/* Bairro */}
        <div className="col-span-2">
          <label className="text-sm">Bairro</label>

          <input
            className={inputStyle}
            placeholder="Nome do bairro"
            value={endereco.bairro}
            onChange={(e) =>
              atualizarCampo("bairro", e.target.value)
            }
            required
          />
        </div>

        {/* Cidade */}
        <div>
          <label className="text-sm">Cidade</label>

          <input
            className={inputStyle}
            placeholder="Sua cidade"
            value={endereco.cidade}
            onChange={(e) =>
              atualizarCampo("cidade", e.target.value)
            }
            required
          />
        </div>

        {/* Estado */}
        <div>
          <label className="text-sm">Estado</label>

          <select
            className={inputStyle}
            value={endereco.estado}
            onChange={(e) =>
              atualizarCampo("estado", e.target.value)
            }
            required
          >
            <option value="">Selecione</option>

            {estados.map((estado) => (
              <option key={estado} value={estado}>
                {estado}
              </option>
            ))}
          </select>
        </div>

      </div>
    </div>
  );
};

export default AddressForm;