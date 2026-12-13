const ProductVariations = ({
  variacao,
  onChange,
  tamanho,
  cor,
  onTamanhoChange,
  onCorChange,
}) => {
  const inputClass =
    "w-full border border-slate-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500";

  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  const atualizarVariacao = (campo, valor) => {
    onChange((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  return (
    <section className="bg-stone-100 rounded-xl shadow-md p-6">
      <h2 className="text-xl font-bold mb-5">Variações do produto</h2>

      {/* POSSUI VARIAÇÕES */}

      <div className="mb-5">
        <label className={labelClass}>Este produto possui variações?</label>

        <select
          value={variacao.possuiVariacao ? "sim" : "nao"}
          onChange={(e) =>
            onChange({
              possuiVariacao: e.target.value === "sim",
              variaTamanho: false,
              variaCor: false,
              grupo: "",
            })
          }
          className={inputClass}
        >
          <option value="nao">Não</option>
          <option value="sim">Sim</option>
        </select>
      </div>

      {variacao.possuiVariacao && (
        <div className="space-y-5">
          {/* CARACTERÍSTICAS VARIÁVEIS */}

          <div>
            <label className={labelClass}>Quais características variam?</label>

            <div className="flex flex-wrap gap-5 mt-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={variacao.variaTamanho}
                  onChange={(e) =>
                    atualizarVariacao("variaTamanho", e.target.checked)
                  }
                  className="w-5 h-5 accent-blue-600"
                />
                Tamanho
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={variacao.variaCor}
                  onChange={(e) =>
                    atualizarVariacao("variaCor", e.target.checked)
                  }
                  className="w-5 h-5 accent-blue-600"
                />
                Cor
              </label>
            </div>
          </div>

          {/* GRUPO */}

          <div>
            <label className={labelClass}>Grupo de produtos</label>

            <input
              type="text"
              value={variacao.grupo}
              onChange={(e) => atualizarVariacao("grupo", e.target.value)}
              placeholder="Ex: Anel Elegance"
              className={inputClass}
              required
            />

            <p className="text-xs text-slate-500 mt-2">
              Produtos do mesmo grupo serão exibidos juntos na loja.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};

export default ProductVariations;
