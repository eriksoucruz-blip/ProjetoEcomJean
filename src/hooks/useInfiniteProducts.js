import { useState, useEffect, useRef, useCallback } from "react";
import { listarProdutos } from "../services/produtosService";
import { consultarVersaoCatalogo } from "../services/atualizacoesService";
import {
  obterCacheProdutos,
  salvarCacheProdutos,
  cachePrecisaAtualizar,
  limparCacheProdutos,
} from "../services/cacheService";

export { limparCacheProdutos };

const QUANTIDADE_INICIAL = 15;
const QUANTIDADE_ADICIONAL = 4;
const LIMITE_POR_CONSULTA = 100;

const criarEstado = (filtro, cache = obterCacheProdutos(filtro)) => ({
  filtro,
  produtos: cache?.produtos ?? [],
  temMais: cache?.temMais ?? true,
  carregando: false,
  carregamentoInicial: !cache,
  erro: null,
});

// Revalida a quantidade já carregada, preservando a extensão da vitrine.
const recarregarProdutos = async (filtro, quantidade, aindaAtivo) => {
  const produtos = [];
  let temMais = true;

  while (produtos.length < quantidade && temMais && aindaAtivo()) {
    const limite = Math.min(LIMITE_POR_CONSULTA, quantidade - produtos.length);
    const pagina = await listarProdutos(produtos.length, limite, filtro);
    produtos.push(...pagina);
    temMais = pagina.length === limite;
  }

  return { produtos, proximoIndice: produtos.length, temMais };
};

const useInfiniteProducts = (filtro = null) => {
  const [estado, setEstado] = useState(() => criarEstado(filtro));
  const sessaoRef = useRef(null);

  const executar = useCallback(async (sessao, acao = "validar") => {
    const aindaAtivo = () => sessaoRef.current === sessao;
    if (!aindaAtivo() || sessao.consultando) return;

    sessao.consultando = true;
    sessao.ultimaAcao = acao;

    const cache = obterCacheProdutos(sessao.filtro);
    const anterior = sessao.cache ?? cache;

    setEstado({
      ...criarEstado(sessao.filtro, anterior),
      carregando: true,
      erro: null,
    });

    try {
      const versao = await consultarVersaoCatalogo();
      if (!aindaAtivo()) return;

      let atualizado = cache;

      if (cachePrecisaAtualizar(cache, versao)) {
        // Nunca mistura uma página antiga com uma versão nova do catálogo.
        const quantidade = Math.max(
          QUANTIDADE_INICIAL,
          anterior?.proximoIndice ?? 0,
        );

        const carregadoEm = Date.now();
        const dados = await recarregarProdutos(sessao.filtro, quantidade, aindaAtivo);
        if (!aindaAtivo()) return;

        atualizado = { ...dados, versao, carregadoEm };
      } else if (acao === "mais" && cache.temMais) {
        const pagina = await listarProdutos(
          cache.proximoIndice,
          QUANTIDADE_ADICIONAL,
          sessao.filtro,
        );
        if (!aindaAtivo()) return;

        // Protege a interface contra IDs repetidos em paginação por offset.
        const porId = new Map(cache.produtos.map((produto) => [produto.id, produto]));
        pagina.forEach((produto) => porId.set(produto.id, produto));

        atualizado = {
          ...cache,
          produtos: Array.from(porId.values()),
          proximoIndice: cache.proximoIndice + pagina.length,
          temMais: pagina.length === QUANTIDADE_ADICIONAL,
          // Não renova carregadoEm: páginas antigas também precisam expirar.
        };
      }

      salvarCacheProdutos(sessao.filtro, atualizado);
      sessao.cache = atualizado;

      setEstado({
        ...criarEstado(sessao.filtro, atualizado),
        carregamentoInicial: false,
      });
    } catch (error) {
      if (!aindaAtivo()) return;
      console.error("Erro ao atualizar catálogo:", error);

      // Mantém a última vitrine válida em caso de falha de rede.
      setEstado({
        ...criarEstado(sessao.filtro, anterior),
        carregamentoInicial: false,
        erro: error?.message || "Não foi possível atualizar o catálogo.",
      });
    } finally {
      sessao.consultando = false;
    }
  }, []);

  useEffect(() => {
    const sessao = {
      filtro,
      cache: obterCacheProdutos(filtro),
      consultando: false,
      ultimaAcao: "validar",
    };
    sessaoRef.current = sessao;

    executar(sessao);

    const revalidar = () => {
      if (document.visibilityState === "visible") executar(sessao);
    };

    window.addEventListener("focus", revalidar);
    document.addEventListener("visibilitychange", revalidar);

    return () => {
      sessaoRef.current = null;
      window.removeEventListener("focus", revalidar);
      document.removeEventListener("visibilitychange", revalidar);
    };
  }, [filtro, executar]);

  const carregarMais = useCallback(() => {
    const sessao = sessaoRef.current;
    if (sessao?.filtro === filtro && sessao) executar(sessao, "mais");
  }, [filtro, executar]);

  const tentarNovamente = useCallback(() => {
    const sessao = sessaoRef.current;
    if (sessao?.filtro === filtro && sessao) executar(sessao, sessao.ultimaAcao);
  }, [filtro, executar]);

  // Não mostra os dados do filtro anterior enquanto o efeito é iniciado.
  const visivel = estado.filtro === filtro ? estado : criarEstado(filtro);

  return {
    produtos: visivel.produtos,
    carregando: visivel.carregando,
    carregamentoInicial: visivel.carregamentoInicial,
    temMais: visivel.temMais,
    erro: visivel.erro,
    carregarMais,
    tentarNovamente,
  };
};

export default useInfiniteProducts;
