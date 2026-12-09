import { useState } from "react";

const LancamentoDespesa = ({ onClose, onSave }) => {
  // Data atual no formato YYYY-MM-DD
  const dataAtual = () => {
    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
  };

  // Estado inicial do formulário
  const [despesa, setDespesa] = useState({
    descricao: "",
    categoria: "Outros",
    valor: "",
    data: dataAtual(),
    formaPagamento: "Pix",
    observacoes: "",
  });

  // Atualização dos campos
  const atualizarCampo = (e) => {
    const { name, value } = e.target;

    setDespesa((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  };

  // Salvar despesa
  const salvar = (e) => {
    e.preventDefault();

    const valorNumerico = Number(despesa.valor);

    if (!despesa.descricao.trim()) {
      alert("Informe a descrição da despesa.");
      return;
    }

    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      alert("Informe um valor válido maior que zero.");
      return;
    }

    if (!despesa.data) {
      alert("Informe a data da despesa.");
      return;
    }

    // Envia os dados para o componente principal
    onSave({
      ...despesa,
      descricao: despesa.descricao.trim(),
      valor: valorNumerico,
    });
  };

  // Classes reutilizáveis
  const inputClass =
    "w-full border border-slate-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500";

  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-despesa"
        className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6"
      >
        {/* CABEÇALHO */}

        <div className="mb-6">
          <h2 id="titulo-despesa" className="text-2xl font-bold text-slate-900">
            Nova despesa
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Registre uma saída financeira do caixa.
          </p>
        </div>

        {/* FORMULÁRIO */}

        <form onSubmit={salvar} className="space-y-4">
          {/* DESCRIÇÃO */}

          <div>
            <label htmlFor="despesa-descricao" className={labelClass}>
              Descrição
            </label>

            <input
              id="despesa-descricao"
              type="text"
              name="descricao"
              value={despesa.descricao}
              onChange={atualizarCampo}
              placeholder="Ex: Compra de embalagens"
              className={inputClass}
              required
            />
          </div>

          {/* CATEGORIA */}

          <div>
            <label htmlFor="despesa-categoria" className={labelClass}>
              Categoria
            </label>

            <select
              id="despesa-categoria"
              name="categoria"
              value={despesa.categoria}
              onChange={atualizarCampo}
              className={inputClass}
            >
              <option value="Compra de mercadorias">
                Compra de mercadorias
              </option>

              <option value="Transporte">Transporte</option>

              <option value="Embalagens">Embalagens</option>

              <option value="Marketing">Marketing</option>

              <option value="Taxas">Taxas</option>

              <option value="Outros">Outros</option>
            </select>
          </div>

          {/* VALOR E DATA */}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="despesa-valor" className={labelClass}>
                Valor (R$)
              </label>

              <input
                id="despesa-valor"
                type="number"
                name="valor"
                min="0.01"
                step="0.01"
                value={despesa.valor}
                onChange={atualizarCampo}
                placeholder="0,00"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label htmlFor="despesa-data" className={labelClass}>
                Data
              </label>

              <input
                id="despesa-data"
                type="date"
                name="data"
                value={despesa.data}
                onChange={atualizarCampo}
                className={inputClass}
                required
              />
            </div>
          </div>

          {/* FORMA DE PAGAMENTO */}

          <div>
            <label htmlFor="despesa-pagamento" className={labelClass}>
              Forma de pagamento
            </label>

            <select
              id="despesa-pagamento"
              name="formaPagamento"
              value={despesa.formaPagamento}
              onChange={atualizarCampo}
              className={inputClass}
            >
              <option value="Pix">Pix</option>

              <option value="Dinheiro">Dinheiro</option>

              <option value="Cartão">Cartão</option>

              <option value="Transferência">Transferência</option>

              <option value="Boleto">Boleto</option>
            </select>
          </div>

          {/* OBSERVAÇÕES */}

          <div>
            <label htmlFor="despesa-observacoes" className={labelClass}>
              Observações
            </label>

            <textarea
              id="despesa-observacoes"
              name="observacoes"
              value={despesa.observacoes}
              onChange={atualizarCampo}
              rows={3}
              placeholder="Informações adicionais..."
              className={`${inputClass} resize-none`}
            />
          </div>

          {/* BOTÕES */}

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="border border-slate-300 px-5 py-2 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer transition duration-300"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="bg-slate-950 hover:bg-slate-700 text-white px-5 py-2 rounded-lg cursor-pointer transition duration-300"
            >
              Salvar despesa
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LancamentoDespesa;
