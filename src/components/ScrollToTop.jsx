import { useLayoutEffect } from "react";

import { useLocation, useNavigationType } from "react-router-dom";

// Armazena a posição de cada entrada do histórico
const posicoesScroll = new Map();

const ScrollToTop = () => {
  const { key } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    const comportamentoAnterior = window.history.scrollRestoration;

    window.history.scrollRestoration = "manual";

    // Recupera a posição ao voltar ou avançar
    const posicao = navigationType === "POP" ? posicoesScroll.get(key) || 0 : 0;

    window.scrollTo({
      top: posicao,
      behavior: "instant",
    });

    // Registra a posição durante a navegação
    const salvarPosicao = () => {
      posicoesScroll.set(key, window.scrollY);
    };

    window.addEventListener("scroll", salvarPosicao, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", salvarPosicao);

      window.history.scrollRestoration = comportamentoAnterior;
    };
  }, [key, navigationType]);

  return null;
};

export default ScrollToTop;
