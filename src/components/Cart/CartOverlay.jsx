import { useState, useEffect } from "react";
import { buscarProdutosCarrinho } from "../../services/produtosService";
import { useCartContext } from "../../contexts/CartContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import CartProduts from "./CartProduts";
import TotalPriceCell from "./TotalPriceCell";
import { Link } from "react-router-dom";

const CartOverlay = () => {
  const { isCartOpen, toggleSetIsCartOpen, cartItems } = useCartContext();

  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  const chaveIds = Object.keys(cartItems)
    .sort((a, b) => Number(a) - Number(b))
    .join(",");

  useEffect(() => {
    if (!isCartOpen) return;

    if (!chaveIds) {
      setProdutos([]);
      setErro(null);
      return;
    }

    let ativo = true;

    const carregarProdutos = async () => {
      setCarregando(true);
      setErro(null);

      try {
        const ids = chaveIds.split(",").map(Number);

        const dados = await buscarProdutosCarrinho(ids);

        if (ativo) {
          setProdutos(dados);
        }
      } catch (error) {
        console.error("Erro ao carregar carrinho:", error);

        if (ativo) {
          setErro("Não foi possível carregar os produtos.");
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    };

    carregarProdutos();

    return () => {
      ativo = false;
    };
  }, [chaveIds, isCartOpen]);

  // Bloquear a rolagem da página com o carrinho aberto
  useEffect(() => {
    if (!isCartOpen) return;

    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = overflowAnterior;
    };
  }, [isCartOpen]);

  return (
    <div
      className={`fixed inset-0 h-dvh w-full flex z-[60]
        overflow-hidden transition-transform duration-300 ${
          isCartOpen ? "translate-x-0" : "translate-x-full"
        }`}
    >
      {/* Fundo externo */}
      <section
        id="outside"
        onClick={toggleSetIsCartOpen}
        className="flex-1 bg-slate-950/30"
      />

      {/* Carrinho */}
      <section
        id="cart"
        className="w-full sm:w-96 lg:w-1/4 lg:min-w-96
        max-w-full h-full bg-slate-950 text-white
        px-6 py-4
        border-l-2 border-slate-400 flex flex-col
        overflow-hidden"
      >
        {/* Cabeçalho fixo */}
        <div
          className="flex justify-between items-center
          mb-4 border-b-2 pb-2 shrink-0"
        >
          <p className="font-semibold">Meu Carrinho</p>

          <button
            type="button"
            onClick={toggleSetIsCartOpen}
            aria-label="Fechar carrinho"
            className="cursor-pointer hover:text-red-400
            transition duration-300"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        {/* Lista de produtos com rolagem */}
        <CartProduts
          produtos={produtos}
          cartItems={cartItems}
          carregando={carregando}
          erro={erro}
        />

        {/* Rodapé fixo */}
        <div className="shrink-0 pt-4">
          <TotalPriceCell produtos={produtos} cartItems={cartItems} />

          <Link
            to="/checkout"
            onClick={toggleSetIsCartOpen}
            className="block text-center bg-blue-600
            hover:bg-blue-700 text-white font-bold
            py-3 px-4 rounded-lg mt-4 w-full
            transition duration-300"
          >
            Finalizar Compra
          </Link>
        </div>
      </section>
    </div>
  );
};

export default CartOverlay;
