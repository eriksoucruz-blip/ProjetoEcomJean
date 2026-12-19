const CategoriaCard = ({ categoria, onEditar }) => {
  return (
    <article className="rounded-xl border border-white/15 bg-[#292929] p-4 text-white">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold text-lg break-words">{categoria.nome}</h3>

          <p className="text-xs text-slate-400 mt-1">
            Identificador: {categoria.slug}
          </p>
        </div>

        <span
          className={`rounded-full px-2 py-1 text-xs font-semibold ${
            categoria.ativo
              ? "bg-green-900/50 text-green-300"
              : "bg-red-900/50 text-red-300"
          }`}
        >
          {categoria.ativo ? "Ativa" : "Inativa"}
        </span>
      </div>

      <div className="flex items-center justify-between mt-4 border-t border-white/10 pt-3">
        <span className="text-sm text-slate-300">Ordem: {categoria.ordem}</span>

        <button
          type="button"
          onClick={() => onEditar(categoria)}
          className="rounded-lg border border-amber-500/50 px-4 py-2 text-sm text-amber-300 hover:bg-amber-500/10"
        >
          Editar
        </button>
      </div>
    </article>
  );
};

export default CategoriaCard;
