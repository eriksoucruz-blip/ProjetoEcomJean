import { useLayoutEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMoon, faSun } from "@fortawesome/free-solid-svg-icons";

const CHAVE_TEMA = "hmo-tema";

const obterTema = () => {
  try {
    const tema = localStorage.getItem(CHAVE_TEMA);
    if (tema === "claro" || tema === "escuro") return tema;
  } catch {
    // O tema continua funcionando quando o armazenamento está indisponível.
  }
  return document.documentElement.dataset.hmoTema === "claro" ? "claro" : "escuro";
};

const ThemeToggle = () => {
  const [tema, setTema] = useState(obterTema);
  const temaEscuro = tema === "escuro";
  const rotulo = temaEscuro ? "Ativar tema claro" : "Ativar tema escuro";

  useLayoutEffect(() => {
    document.documentElement.dataset.hmoTema = tema;
    try {
      localStorage.setItem(CHAVE_TEMA, tema);
    } catch {
      // A preferência permanece ativa durante a sessão.
    }
  }, [tema]);

  return (
    <button type="button" className="hmo-theme-toggle" title={rotulo} aria-label={rotulo}
      onClick={() => setTema((anterior) => anterior === "escuro" ? "claro" : "escuro")}>
      <FontAwesomeIcon icon={temaEscuro ? faSun : faMoon} aria-hidden="true" />
    </button>
  );
};

export default ThemeToggle;
