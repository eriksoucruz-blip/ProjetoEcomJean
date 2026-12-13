import { useLocation, useNavigate } from "react-router-dom";

import FamilyForm from "./FamilyForm";

const FamilyPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const retornarPara = location.state?.retornarPara;

  const familiaCadastrada = (familia) => {
    if (retornarPara) {
      navigate(retornarPara, {
        replace: true,
        state: {
          familiaId: familia.id,
        },
      });

      return;
    }

    // Acesso direto à gestão de famílias
    navigate("/admin/produtos/novo", {
      state: {
        familiaId: familia.id,
      },
    });
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">
          Cadastro de Família
        </h1>

        <FamilyForm
          onSuccess={familiaCadastrada}
          onCancel={() => navigate(retornarPara || "/admin/produtos/novo")}
        />
      </div>
    </main>
  );
};

export default FamilyPage;
