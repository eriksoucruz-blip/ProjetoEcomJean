import { useParams, Link, useNavigate } from "react-router-dom";
import { catalogIndexedById } from "../../utils/catalog";
import { useCartContext } from "../../contexts/CartContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
  faCartPlus,
  faArrowLeft,
  faShareNodes,
} from "@fortawesome/free-solid-svg-icons";

import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

const DetalheitensPage = () => {
  const { id } = useParams();
  const { addtocart } = useCartContext();
  const navigate = useNavigate();
  const product = catalogIndexedById[id];

  // Verificação de produto existente
  if (!product) {
    return (
      <section className="text-center p-10">
        <h1 className="text-2xl font-bold">
          Produto não encontrado
        </h1>

        <Link to="/" className="text-blue-600">
          Voltar para os produtos
        </Link>
      </section>
    );
  }

  // Formatação do preço
  const precoFormatado = product.price.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  // Compartilhamento nativo do dispositivo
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

    // Alternativa para navegadores incompatíveis
    try {
      await navigator.clipboard.writeText(
        `${dados.text}\n\n${dados.url}`
      );

      alert("Informações e link do produto copiados!");
    } catch (error) {
      window.prompt("Copie o link do produto:", dados.url);
    }
  };

  // Atendimento pelo WhatsApp
  const tirarDuvidas = () => {
    const telefone = "5524999448208";

    const mensagem = `Olá! Gostaria de tirar algumas dúvidas sobre este produto.

*Produto:* ${product.name}
*Marca:* ${product.brand}
*Valor:* ${precoFormatado}

*Link do produto:*
${window.location.href}`;

    window.open(
      `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <section className="max-w-5xl mx-auto p-4">

      {/* Voltar para a página anterior */}

      <button
        type="button"
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-600
        hover:text-blue-600 mb-6 cursor-pointer"
      >
        <FontAwesomeIcon icon={faArrowLeft} />
        Voltar para os produtos
      </button>

      {/* Informações principais */}

      <div className="grid grid-cols-1 md:grid-cols-2
        gap-8 bg-stone-100 rounded-xl shadow-md p-6">

        {/* Imagem */}

        <div className="flex justify-center items-center">
          <img
            src={product.image}
            alt={product.name}
            className="w-full max-w-sm rounded-lg object-contain"
          />
        </div>

        {/* Dados do produto */}

        <div className="flex flex-col justify-center gap-3">

          <p className="text-slate-500 uppercase">
            {product.brand}
          </p>

          <h1 className="text-3xl font-bold text-slate-900">
            {product.name}
          </h1>

          <p className="text-sm text-slate-500">
            Código: {product.sku}
          </p>

          <p className="text-3xl font-bold text-green-700">
            {precoFormatado}
          </p>

          <p className="text-green-600">
            {product.stock} unidades em estoque
          </p>

          {/* Botão adicionar ao carrinho */}

          <button
            type="button"
            className="bg-slate-950 hover:bg-slate-700
            text-white rounded-lg p-3 flex items-center
            justify-center gap-2 transition duration-300
            cursor-pointer disabled:opacity-50
            disabled:cursor-not-allowed"
            disabled={product.stock <= 0 || !product.active}
            onClick={() => addtocart(product.id)}
          >
            <FontAwesomeIcon icon={faCartPlus} />
            Adicionar ao carrinho
          </button>

          {/* Botões secundários */}

          <div className="grid grid-cols-2 gap-2 w-full">

            {/* Compartilhar */}

            <button
              type="button"
              onClick={compartilharProduto}
              className="border border-slate-400
              bg-white hover:bg-slate-200
              text-slate-900 rounded-lg p-3
              flex items-center justify-center gap-2
              transition duration-300 cursor-pointer text-sm"
            >
              <FontAwesomeIcon icon={faShareNodes} />
              Compartilhar
            </button>

            {/* Tirar dúvidas */}

            <button
              type="button"
              onClick={tirarDuvidas}
              className="bg-green-600 hover:bg-green-700
              text-white rounded-lg p-3
              flex items-center justify-center gap-2
              transition duration-300 cursor-pointer text-sm"
            >
              <FontAwesomeIcon
                icon={faWhatsapp}
                className="text-lg"
              />
              Tirar dúvidas
            </button>

          </div>

        </div>

      </div>

      {/* Especificações */}

      <div className="mt-6 bg-stone-100 rounded-xl
        shadow-md p-6">

        <h2 className="text-xl font-bold mb-4">
          Especificações do produto
        </h2>

        <div className="divide-y divide-slate-300">

          <div className="flex justify-between py-3">
            <span>Gênero</span>
            <span>{product.gender}</span>
          </div>

          <div className="flex justify-between py-3">
            <span>Cor</span>
            <span>{product.color}</span>
          </div>

          <div className="flex justify-between py-3">
            <span>Material da caixa</span>
            <span>{product.caseMaterial}</span>
          </div>

          <div className="flex justify-between py-3">
            <span>Material da pulseira</span>
            <span>{product.strapMaterial}</span>
          </div>

          <div className="flex justify-between py-3">
            <span>Tipo</span>
            <span>{product.type}</span>
          </div>

          <div className="flex justify-between py-3">
            <span>Marca</span>
            <span>{product.brand}</span>
          </div>

        </div>

      </div>

    </section>
  );
};

export default DetalheitensPage;