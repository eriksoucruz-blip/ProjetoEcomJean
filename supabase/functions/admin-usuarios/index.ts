import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const FUNCOES_PERMITIDAS = [
  "ADMIN",
  "PRODUTOS",
  "VENDAS",
  "FINANCEIRO",
] as const;

type CodigoFuncao = (typeof FUNCOES_PERMITIDAS)[number];

type Requisicao = {
  acao?: string;
  pesquisa?: string;
  usuario_id?: string;
  ativo?: boolean;
  permissoes?: string[];
};

const responder = (dados: unknown, status = 200): Response => {
  return new Response(JSON.stringify(dados), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
};

const uuidValido = (valor: string): boolean => {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    valor,
  );
};

const permissoesValidas = (
  permissoes: unknown,
): permissoes is CodigoFuncao[] => {
  return (
    Array.isArray(permissoes) &&
    permissoes.every(
      (codigo) =>
        typeof codigo === "string" &&
        FUNCOES_PERMITIDAS.includes(codigo as CodigoFuncao),
    ) &&
    new Set(permissoes).size === permissoes.length
  );
};

Deno.serve(async (req: Request): Promise<Response> => {
  // ==========================================
  // CORS
  // ==========================================

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return responder({ error: "Método não permitido." }, 405);
  }

  try {
    // ========================================
    // VARIÁVEIS DE AMBIENTE
    // ========================================

    const supabaseUrl = Deno.env.get("SUPABASE_URL");

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey) {
      console.error("Configuração incompleta da Edge Function.");

      return responder({ error: "Configuração do servidor incompleta." }, 500);
    }

    // ========================================
    // VALIDAR TOKEN
    // ========================================

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return responder({ error: "Usuário não autenticado." }, 401);
    }

    const token = authorization.slice(7);

    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return responder({ error: "Sessão inválida ou expirada." }, 401);
    }

    // ========================================
    // CLIENTE ADMINISTRATIVO
    // ========================================

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // ========================================
    // VERIFICAR FUNCIONÁRIO ATIVO
    // ========================================

    const { data: funcionario, error: erroFuncionario } = await adminClient
      .from("funcionarios")
      .select("id, ativo")
      .eq("id", user.id)
      .maybeSingle();

    if (erroFuncionario) {
      throw erroFuncionario;
    }

    if (!funcionario?.ativo) {
      return responder({ error: "Acesso administrativo negado." }, 403);
    }

    // ========================================
    // VERIFICAR PERMISSÃO ADMIN
    // ========================================

    const { data: vinculos, error: erroVinculos } = await adminClient
      .from("funcionario_funcoes")
      .select("funcoes(codigo)")
      .eq("funcionario_id", user.id);

    if (erroVinculos) {
      throw erroVinculos;
    }

    const administrador = (vinculos || []).some(
      (item: any) => item.funcoes?.codigo === "ADMIN",
    );

    if (!administrador) {
      return responder({ error: "Permissão ADMIN necessária." }, 403);
    }

    // ========================================
    // RECEBER REQUISIÇÃO
    // ========================================

    let body: Requisicao;

    try {
      body = await req.json();
    } catch {
      return responder({ error: "JSON inválido." }, 400);
    }

    if (!body || typeof body !== "object") {
      return responder({ error: "Requisição inválida." }, 400);
    }

    const acao = body.acao || "pesquisar";

    // ========================================
    // CLIENTE COM IDENTIDADE DO ADMIN
    // ========================================

    const usuarioClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // ========================================
    // OPERAÇÃO: PESQUISAR
    // ========================================

    if (acao === "pesquisar") {
      const pesquisa = String(body.pesquisa || "").trim();

      if (pesquisa.length < 2) {
        return responder({
          usuarios: [],
          total: 0,
          mensagem: "Informe pelo menos 2 caracteres.",
        });
      }

      if (pesquisa.length > 100) {
        return responder({ error: "Pesquisa muito longa." }, 400);
      }

      const { data: usuarios, error: erroPesquisa } = await usuarioClient.rpc(
        "admin_pesquisar_usuarios",
        {
          p_pesquisa: pesquisa,
        },
      );

      if (erroPesquisa) {
        console.error("Erro na pesquisa administrativa:", erroPesquisa);

        throw erroPesquisa;
      }

      return responder({
        usuarios: usuarios || [],
        total: (usuarios || []).length,
      });
    }

    // ========================================
    // OPERAÇÃO: ATUALIZAR PERMISSÕES
    // ========================================

    if (acao === "atualizar_permissoes") {
      const usuarioId = String(body.usuario_id || "");

      const ativo = body.ativo;
      const permissoes = body.permissoes;

      // Validar ID
      if (!uuidValido(usuarioId)) {
        return responder({ error: "ID do usuário inválido." }, 400);
      }

      // Validar status
      if (typeof ativo !== "boolean") {
        return responder({ error: "Status do funcionário inválido." }, 400);
      }

      // Validar funções
      if (!permissoesValidas(permissoes)) {
        return responder({ error: "Permissões inválidas ou duplicadas." }, 400);
      }

      // ====================================
      // PROTEGER A PRÓPRIA CONTA
      // ====================================

      if (usuarioId === user.id && (!ativo || !permissoes.includes("ADMIN"))) {
        return responder(
          {
            error: "Não é permitido remover seu próprio acesso administrativo.",
          },
          403,
        );
      }

      // ====================================
      // EXECUTAR ATUALIZAÇÃO TRANSACIONAL
      // ====================================

      const { error: erroAtualizacao } = await usuarioClient.rpc(
        "admin_atualizar_permissoes",
        {
          p_usuario_id: usuarioId,
          p_ativo: ativo,
          p_permissoes: permissoes,
        },
      );

      if (erroAtualizacao) {
        console.error("Erro ao atualizar permissões:", erroAtualizacao);

        return responder(
          {
            error:
              erroAtualizacao.message ||
              "Não foi possível atualizar as permissões.",
          },
          400,
        );
      }

      // ====================================
      // SUCESSO
      // ====================================

      console.info("Permissões administrativas atualizadas.", {
        administrador_id: user.id,
        usuario_alterado_id: usuarioId,
      });

      return responder({
        sucesso: true,
        mensagem: "Permissões atualizadas com sucesso.",
      });
    }

    // ========================================
    // OPERAÇÃO DESCONHECIDA
    // ========================================

    return responder({ error: "Operação não reconhecida." }, 400);
  } catch (error) {
    console.error("Erro na Edge Function admin-usuarios:", error);

    return responder(
      {
        error: "Não foi possível concluir a operação administrativa.",
      },
      500,
    );
  }
});
