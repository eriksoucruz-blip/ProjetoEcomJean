import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faArrowTrendUp,
  faArrowTrendDown,
  faWallet,
  faBagShopping,
} from "@fortawesome/free-solid-svg-icons";

const ResumoFinanceiro = ({ receitas, despesas, saldo, vendas }) => {
  const formatarMoeda = (valor) =>
    valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

  const indicadores = [
    {
      titulo: "Receitas",
      valor: formatarMoeda(receitas),
      icon: faArrowTrendUp,
      cor: "text-green-600",
      fundo: "bg-green-100",
    },
    {
      titulo: "Despesas gerenciais",
      valor: formatarMoeda(despesas),
      icon: faArrowTrendDown,
      cor: "text-red-600",
      fundo: "bg-red-100",
    },
    {
      titulo: "Saldo gerencial",
      valor: formatarMoeda(saldo),
      icon: faWallet,
      cor: "text-blue-600",
      fundo: "bg-blue-100",
    },
    {
      titulo: "Vendas recebidas",
      valor: vendas,
      icon: faBagShopping,
      cor: "text-purple-600",
      fundo: "bg-purple-100",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
      {indicadores.map((item) => (
        <div
          key={item.titulo}
          className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 flex items-center gap-4"
        >
          <div
            className={`${item.fundo} ${item.cor} w-14 h-14 rounded-xl flex items-center justify-center shrink-0`}
          >
            <FontAwesomeIcon icon={item.icon} size="xl" />
          </div>

          <div>
            <p className="text-sm text-slate-500">{item.titulo}</p>

            <p className="text-xl font-bold text-slate-900">{item.valor}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ResumoFinanceiro;