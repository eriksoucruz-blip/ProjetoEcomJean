const AtributosCategoria = ({
  atributos = [],
  configuracoes = [],
  onChange,
  desabilitado = false,
}) => {
  const obterConfiguracao = (atributo) =>
    configuracoes.find(
      (item) => Number(item.atributo_id) === Number(atributo.id),
    ) || {
      atributo_id: atributo.id,
      disponivel: false,
      gera_variacao: false,
      obrigatorio: false,
      ordem: atributo.ordem,
    };

  const atualizar = (atributo, campo, valor) => {
    const atual = obterConfiguracao(atributo);

    const nova = {
      ...atual,
      [campo]: valor,
    };

    // Um atributo desativado não pode gerar
    // variações nem ser obrigatório.
    if (campo === "disponivel" && !valor) {
      nova.gera_variacao = false;
      nova.obrigatorio = false;
    }

    const restantes = configuracoes.filter(
      (item) => Number(item.atributo_id) !== Number(atributo.id),
    );

    onChange([...restantes, nova]);
  };

  return (
    <section className="space-y-4">
      <div>
        <h3 className="font-bold text-lg text-white">
          Características da categoria
        </h3>

        <p className="text-xs text-slate-400 mt-1">
          Escolha quais características estarão disponíveis e quais poderão
          gerar variações de SKU.
        </p>
      </div>

      <div className="space-y-2">
        {atributos.map((atributo) => {
          const config = obterConfiguracao(atributo);

          return (
            <div
              key={atributo.id}
              className={`rounded-lg border p-3 ${
                config.disponivel
                  ? "border-amber-500/40 bg-amber-500/5"
                  : "border-white/10 bg-[#242424]"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-white">{atributo.nome}</p>

                  <p className="text-xs text-slate-400">{atributo.slug}</p>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={config.disponivel}
                    disabled={desabilitado}
                    onChange={(e) =>
                      atualizar(atributo, "disponivel", e.target.checked)
                    }
                    className="h-4 w-4 accent-amber-500"
                  />
                  Disponível
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {atributos.length === 0 && (
        <p className="text-sm text-slate-400">
          Nenhuma característica cadastrada.
        </p>
      )}
    </section>
  );
};

export default AtributosCategoria;
