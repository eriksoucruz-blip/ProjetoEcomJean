import { useEffect, useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faShieldHalved,
  faUserGear,
  faXmark,
  faFloppyDisk,
} from "@fortawesome/free-solid-svg-icons";

const funcoesDisponiveis = [
  {
    codigo: "ADMIN",
    nome: "Administrador",
    descricao: "Acesso completo às áreas administrativas.",
  },
  {
    codigo: "PRODUTOS",
    nome: "Gestão de produtos",
    descricao: "Cadastro e gerenciamento de produtos e famílias.",
  },
  {
    codigo: "VENDAS",
    nome: "Gestão de vendas",
    descricao: "Consulta e gerenciamento de pedidos.",
  },
  {
    codigo: "FINANCEIRO",
    nome: "Gestão financeira",
    descricao: "Acesso às informações financeiras.",
  },
];

const UsuarioPermissoes = ({
  usuario,
  usuarioAtualId,
  onCancelar,
  onSalvar,
  salvando = false,
}) => {
  const [ativo, setAtivo] = useState(false);
  const [permissoes, setPermissoes] = useState([]);

  const propriaConta = String(usuario?.id) === String(usuarioAtualId);

  useEffect(() => {
    if (!usuario) return;

    setAtivo(usuario.funcionario_ativo === true);
    setPermissoes(usuario.permissoes || []);
  }, [usuario]);

  if (!usuario) return null;

  const alterarPermissao = (codigo) => {
    if (propriaConta && codigo === "ADMIN") return;

    setPermissoes((anterior) =>
      anterior.includes(codigo)
        ? anterior.filter((item) => item !== codigo)
        : [...anterior, codigo],
    );
  };

  const salvar = async (e) => {
    e.preventDefault();

    if (salvando) return;

    await onSalvar({
      usuario_id: usuario.id,
      ativo,
      permissoes,
    });
  };

  return (
    <section className="border border-slate-500 rounded-xl p-5 space-y-5">
      {/* CABEÇALHO */}

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FontAwesomeIcon
            icon={faUserGear}
            className="text-amber-500 text-xl"
          />

          <h3 className="text-lg font-bold">Gerenciar permissões</h3>
        </div>

        <button
          type="button"
          onClick={onCancelar}
          aria-label="Fechar gerenciamento"
          className="p-2 cursor-pointer"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>

      {/* USUÁRIO */}

      <div className="rounded-lg border border-slate-600 p-4">
        <p className="font-semibold">{usuario.nome}</p>

        <p className="text-sm opacity-70">{usuario.email}</p>

        <p className="text-xs mt-2 opacity-70">
          {usuario.is_funcionario ? "Funcionário cadastrado" : "Cliente"}
        </p>
      </div>

      <form onSubmit={salvar} className="space-y-5">
        {/* STATUS */}

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={ativo}
            disabled={propriaConta}
            onChange={(e) => setAtivo(e.target.checked)}
            className="w-5 h-5 accent-amber-500"
          />

          <div>
            <p className="font-semibold">Funcionário ativo</p>

            <p className="text-xs opacity-70">
              Permite utilizar as funções administrativas atribuídas.
            </p>
          </div>
        </label>

        {/* PERMISSÕES */}

        <div className="border-t border-slate-600 pt-5">
          <h4 className="font-semibold mb-4 flex items-center gap-2">
            <FontAwesomeIcon icon={faShieldHalved} />
            Permissões administrativas
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {funcoesDisponiveis.map((funcao) => {
              const selecionada = permissoes.includes(funcao.codigo);

              const bloqueada = propriaConta && funcao.codigo === "ADMIN";

              return (
                <label
                  key={funcao.codigo}
                  className={`flex items-start gap-3 border rounded-lg p-4 ${
                    selecionada ? "border-amber-500" : "border-slate-600"
                  } ${
                    bloqueada
                      ? "opacity-70 cursor-not-allowed"
                      : "cursor-pointer"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selecionada}
                    disabled={bloqueada}
                    onChange={() => alterarPermissao(funcao.codigo)}
                    className="w-5 h-5 accent-amber-500 mt-1"
                  />

                  <div>
                    <p className="font-semibold">{funcao.nome}</p>

                    <p className="text-xs opacity-70 mt-1">
                      {funcao.descricao}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* AÇÕES */}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancelar}
            className="border border-slate-500 rounded-lg px-5 py-2 cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={salvando}
            className="bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-5 py-2 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faFloppyDisk} className="mr-2" />

            {salvando ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </section>
  );
};

export default UsuarioPermissoes;
