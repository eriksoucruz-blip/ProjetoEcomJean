import { supabase } from "../lib/supabase";

export const pesquisarUsuarios = async (pesquisa) => {
  const termo = pesquisa.trim();

  if (termo.length < 2) {
    return [];
  }

  const { data, error } = await supabase.functions.invoke("admin-usuarios", {
    body: {
      pesquisa: termo,
    },
  });

  if (error) {
    console.error("Erro na Edge Function:", error);

    let mensagem = error.message;

    // Recupera a mensagem real retornada pela função
    if (error.context instanceof Response) {
      try {
        const resposta = await error.context.json();

        mensagem = resposta.error || resposta.message || mensagem;
      } catch {
        // Mantém a mensagem original
      }
    }

    throw new Error(mensagem);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data?.usuarios || [];
};

// ==========================================
// ATUALIZAR PERMISSÕES DO USUÁRIO
// ==========================================

export const salvarPermissoesUsuario = async ({
  usuario_id,
  ativo,
  permissoes,
}) => {
  const { data, error } = await supabase.functions.invoke("admin-usuarios", {
    body: {
      acao: "atualizar_permissoes",
      usuario_id,
      ativo,
      permissoes,
    },
  });

  if (error) {
    let mensagem = error.message;

    if (error.context instanceof Response) {
      try {
        const resposta = await error.context.json();

        mensagem = resposta.error || resposta.message || mensagem;
      } catch {
        // Mantém a mensagem original.
      }
    }

    throw new Error(mensagem);
  }

  if (!data?.sucesso) {
    throw new Error(data?.error || "Não foi possível atualizar as permissões.");
  }

  return data;
};
