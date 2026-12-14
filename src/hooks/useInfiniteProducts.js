import { useState, useEffect, useRef, useCallback } from "react";

import { listarProdutos } from "../services/produtosService";

const QUANTIDADE_INICIAL = 15;
const QUANTIDADE_ADICIONAL = 4;

const useInfiniteProducts = (filtros = {}) => {
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [carregamentoInicial, setCarregamentoInicial] = useState(true);

  const [temMais, setTemMais] = useState(true);
  const [erro, setErro] = useState(null);

  const proximoIndice = useRef(0);
  const consultando = useRef(false);
  const temMaisRef = useRef(true);
  const versaoConsulta = useRef(0);

  const {
    genero = null,
    categoria = null,
    pesquisa = "",
    ordenacao = "recentes",
  } = filtros;

  const carregarProdutos = useCallback(
    async (quantidade, versao) => {
      if (consultando.current || !temMaisRef.current) {
        return;
      }

      consultando.current = true;
      setCarregando(true);

      try {
        const novosProdutos = await listarProdutos(
          proximoIndice.current,
          quantidade,
          {
            genero,
            categoria,
            pesquisa,
            ordenacao,
          },
        );

        if (versao !== versaoConsulta.current) return;

        setProdutos((anteriores) => [...anteriores, ...novosProdutos]);

        proximoIndice.current += novosProdutos.length;

        const existemMais = novosProdutos.length === quantidade;

        temMaisRef.current = existemMais;
        setTemMais(existemMais);
        setErro(null);
      } catch (error) {
        if (versao !== versaoConsulta.current) return;

        console.error("Erro ao carregar produtos:", error);
        setErro(error.message);
      } finally {
        if (versao === versaoConsulta.current) {
          consultando.current = false;
          setCarregando(false);
          setCarregamentoInicial(false);
        }
      }
    },
    [genero, categoria, pesquisa, ordenacao],
  );

  useEffect(() => {
    versaoConsulta.current += 1;

    const versao = versaoConsulta.current;

    setProdutos([]);
    setCarregamentoInicial(true);
    setTemMais(true);
    setCarregando(false);
    setErro(null);

    proximoIndice.current = 0;
    consultando.current = false;
    temMaisRef.current = true;

    carregarProdutos(QUANTIDADE_INICIAL, versao);

    return () => {
      versaoConsulta.current += 1;
    };
  }, [carregarProdutos]);

  const carregarMais = useCallback(() => {
    carregarProdutos(QUANTIDADE_ADICIONAL, versaoConsulta.current);
  }, [carregarProdutos]);

  return {
    produtos,
    carregando,
    carregamentoInicial,
    temMais,
    erro,
    carregarMais,
  };
};

export default useInfiniteProducts;
