// Tempos configuráveis, em milissegundos.
export const INTERVALO_VERIFICACAO = 60 * 1000;
export const VALIDADE_CACHE = 15 * 60 * 1000;

const cacheProdutos = new Map();

export const obterCacheProdutos = (filtro) =>
  cacheProdutos.get(filtro) ?? null;

export const salvarCacheProdutos = (filtro, dados) => {
  cacheProdutos.set(filtro, dados);
};

export const cachePrecisaAtualizar = (cache, versao, agora = Date.now()) =>
  !cache ||
  cache.versao !== versao ||
  agora - cache.carregadoEm >= VALIDADE_CACHE;

export const limparCacheProdutos = () => {
  cacheProdutos.clear();
};
