import { TELEFONE_VENDEDOR } from "../../services/freteService";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faShareNodes } from "@fortawesome/free-solid-svg-icons";

import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

const ProductActions = ({ product, precoFormatado }) => {
  const compartilharProduto = async () => {
    const dados = {
      title: product.name,
      text: `Confira este produto!

Produto: ${product.name}
Marca: ${product.brand}
Valor: ${precoFormatado}`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(dados);
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${dados.text}\n\n${dados.url}`);

      alert("Informações e link do produto copiados!");
    } catch {
      window.prompt("Copie o link do produto:", dados.url);
    }
  };

  const tirarDuvidas = () => {
    const telefone = TELEFONE_VENDEDOR;

    const mensagem = `Olá! Gostaria de tirar algumas dúvidas sobre este produto.

*Produto:* ${product.name}
*Marca:* ${product.brand}
*Valor:* ${precoFormatado}

*Link do produto:*
${window.location.href}`;

    window.open(
      `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <div className="grid grid-cols-2 gap-2 w-full">
      <button
        type="button"
        onClick={compartilharProduto}
        className="border border-slate-400 bg-white hover:bg-slate-200 text-slate-900 rounded-lg p-3 flex items-center justify-center gap-2 transition duration-300 cursor-pointer text-sm"
      >
        <FontAwesomeIcon icon={faShareNodes} />
        Compartilhar
      </button>

      <button
        type="button"
        onClick={tirarDuvidas}
        className="bg-green-600 hover:bg-green-700 text-white rounded-lg p-3 flex items-center justify-center gap-2 transition duration-300 cursor-pointer text-sm"
      >
        <FontAwesomeIcon icon={faWhatsapp} className="text-lg" />
        Tirar dúvidas
      </button>
    </div>
  );
};

export default ProductActions;
