import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuthContext } from "../contexts/AuthContext";

const ProtectedRoute = ({ permissoes = [] }) => {
  const { autenticado, usuario, loadingAuth } = useAuthContext();

  const location = useLocation();

  // Aguarda o Supabase verificar a sessão e as permissões
  if (loadingAuth) {
    return null;
  }

  // Usuário não autenticado
  if (!autenticado) {
    return <Navigate to="/logon" state={{ from: location }} replace />;
  }

  // Rota exige uma função administrativa
  if (permissoes.length > 0) {
    const funcoesUsuario = usuario?.permissoes || [];

    const autorizado =
      usuario?.isFuncionario === true &&
      (funcoesUsuario.includes("ADMIN") ||
        permissoes.some((funcao) => funcoesUsuario.includes(funcao)));

    if (!autorizado) {
      return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
};

export default ProtectedRoute;
