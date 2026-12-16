import { useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useLoading } from "../../contexts/LoadingContext";

import {
  faMagnifyingGlass,
  faUserGear,
} from "@fortawesome/free-solid-svg-icons";

import { useAuthContext } from "../../contexts/AuthContext";
import UsuarioPermissoes from "./UsuarioPermissoes";
import { pesquisarUsuarios } from "../../services/usuariosAdminService";

import { useAlert } from "../../contexts/AlertContext";

import { salvarPermissoesUsuario } from "../../services/usuariosAdminService";

const UsuariosAdmin = () => {
  const [pesquisa, setPesquisa] = useState("");
  const [usuarios, setUsuarios] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const { showLoading, hideLoading } = useLoading();

  const [salvandoPermissoes, setSalvandoPermissoes] = useState(false);

  const { usuario: usuarioAtual } = useAuthContext();
  const [usuarioSelecionado, setUsuarioSelecionado] = useState(null);

  const { alert, confirm } = useAlert();

  const pesquisar = async (e) => {
    e.preventDefault();

    if (pesquisa.trim().length < 2 || carregando) return;

    setCarregando(true);
    setUsuarios([]);

    showLoading("Pesquisando usuários cadastrados...");

    let erroPesquisa = null;

    try {
      const dados = await pesquisarUsuarios(pesquisa);

      setUsuarios(dados);
    } catch (error) {
      console.error("Erro ao pesquisar usuários:", error);

      erroPesquisa = error.message || "Não foi possível consultar os usuários.";
    } finally {
      hideLoading();
      setCarregando(false);
    }

    // Abre o alerta depois de fechar o carregamento
    if (erroPesquisa) {
      await alert({
        tipo: "erro",
        titulo: "Erro na pesquisa",
        mensagem: erroPesquisa,
      });
    }
  };

  const salvarPermissoes = async (dados) => {
    if (salvandoPermissoes) return;

    const confirmado = await confirm({
      tipo: "aviso",
      titulo: "Confirmar alterações",
      mensagem: "Deseja salvar as permissões administrativas deste usuário?",
      textoConfirmar: "Sim, salvar",
      textoCancelar: "Cancelar",
    });

    if (!confirmado) return;

    setSalvandoPermissoes(true);

    showLoading("Atualizando permissões...");

    let erroOperacao = null;

    try {
      await salvarPermissoesUsuario(dados);

      setUsuarioSelecionado(null);

      // Atualiza a pesquisa para refletir as novas permissões.
      const atualizados = await pesquisarUsuarios(pesquisa);

      setUsuarios(atualizados);
    } catch (error) {
      console.error("Erro ao salvar permissões:", error);

      erroOperacao =
        error.message || "Não foi possível atualizar as permissões.";
    } finally {
      hideLoading();
      setSalvandoPermissoes(false);
    }

    if (erroOperacao) {
      await alert({
        tipo: "erro",
        titulo: "Erro ao atualizar",
        mensagem: erroOperacao,
      });

      return;
    }

    await alert({
      tipo: "sucesso",
      titulo: "Permissões atualizadas",
      mensagem: "As alterações foram salvas com sucesso.",
    });
  };

  return (
    <div className="space-y-5">
      {/* CABEÇALHO */}

      <div>
        <h2 className="text-xl font-bold">Usuários e permissões</h2>

        <p className="text-sm opacity-70 mt-1">
          Pesquise usuários cadastrados para gerenciar seus acessos.
        </p>
      </div>

      {/* PESQUISA */}

      <form onSubmit={pesquisar} className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={pesquisa}
          onChange={(e) => setPesquisa(e.target.value)}
          placeholder="Pesquisar pelo nome..."
          className="flex-1 min-w-0 border border-slate-500 rounded-lg px-4 py-3 bg-slate-900 text-white outline-none focus:ring-2 focus:ring-amber-500"
        />

        <button
          type="submit"
          disabled={carregando || pesquisa.trim().length < 2}
          className="bg-slate-950 hover:bg-slate-700 text-white rounded-lg px-6 py-3 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <FontAwesomeIcon icon={faMagnifyingGlass} />

          {carregando ? "Pesquisando..." : "Pesquisar"}
        </button>
      </form>

      {/* RESULTADOS */}

      <div className="border border-slate-500 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="p-3">Nome</th>
                <th className="p-3">E-mail</th>
                <th className="p-3">Situação</th>
                <th className="p-3">Permissões</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-600">
              {usuarios.map((usuario) => (
                <tr key={usuario.id}>
                  <td className="p-3 font-medium">{usuario.nome}</td>

                  <td className="p-3 text-sm">{usuario.email}</td>

                  <td className="p-3">
                    {usuario.is_funcionario
                      ? usuario.funcionario_ativo
                        ? "Funcionário ativo"
                        : "Funcionário inativo"
                      : "Cliente"}
                  </td>

                  <td className="p-3">
                    {usuario.permissoes?.length
                      ? usuario.permissoes.join(", ")
                      : "Nenhuma"}
                  </td>

                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => setUsuarioSelecionado(usuario)}
                      className="text-amber-500 hover:text-amber-400 cursor-pointer"
                    >
                      Gerenciar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!carregando && usuarios.length === 0 && (
          <p className="text-center py-8 opacity-70">
            Nenhum usuário encontrado.
          </p>
        )}
      </div>

      {/* MODAL DE PERMISSÕES */}

      {usuarioSelecionado && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#242424] border border-amber-500/30 shadow-2xl">
            <UsuarioPermissoes
              usuario={usuarioSelecionado}
              usuarioAtualId={usuarioAtual?.id}
              onCancelar={() => setUsuarioSelecionado(null)}
              onSalvar={salvarPermissoes}
              salvando={salvandoPermissoes}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default UsuariosAdmin;
