import { useState } from "react";
import { Link, Navigate } from "react-router-dom";

import { useCartContext } from "../../contexts/CartContext";
import { useAuthContext } from "../../contexts/AuthContext";
import { catalogIndexedById } from "../../utils/catalog";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faUser,
  faLocationDot,
  faCreditCard,
  faBarcode,
  faPlus,
  faMinus,
  faTrash,
  faLock,
  faCheckCircle,
  faShoppingBag,
} from "@fortawesome/free-solid-svg-icons";

import { faPix } from "@fortawesome/free-brands-svg-icons";

const Checkout = () => {
  const {
    cartItems,
    addtocart,
    decreaseunit,
    removeFromCart,
  } = useCartContext();

  const { usuario, autenticado } = useAuthContext();

  const [pagamento, setPagamento] = useState("pix");
  const [alterarEndereco, setAlterarEndereco] = useState(false);
  const [pedidoFinalizado, setPedidoFinalizado] = useState(false);

  const [endereco, setEndereco] = useState(
    usuario?.endereco || {
      cep: "",
      rua: "",
      numero: "",
      complemento: "",
      bairro: "",
      cidade: "",
      estado: "",
    }
  );

  const [enderecoTemporario, setEnderecoTemporario] =
    useState(endereco);

  // Login obrigatório
  if (!autenticado) {
    return <Navigate to="/logon?retorno=checkout" replace />;
  }

  // Formatação monetária
  const formatarPreco = (valor) =>
    valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

  // Produtos do carrinho
  const produtos = Object.entries(cartItems)
    .map(([id, quantidade]) => ({
      ...catalogIndexedById[id],
      quantidade,
    }))
    .filter((product) => product.id && product.quantidade > 0);

  // Valores do pedido
  const subtotal = produtos.reduce(
    (total, product) => total + product.price * product.quantidade,
    0
  );

  const frete = 0;
  const total = subtotal + frete;

  const quantidadeTotal = produtos.reduce(
    (total, product) => total + product.quantidade,
    0
  );

  const enderecoValido =
    ["cep", "rua", "numero", "bairro", "cidade", "estado"]
      .every((campo) => String(endereco[campo] || "").trim()) &&
    endereco.cep.replace(/\D/g, "").length === 8;

  const estoqueValido = produtos.every(
    (product) =>
      product.active && product.quantidade <= product.stock
  );

  const inputStyle =
    "w-full min-w-0 border border-slate-300 rounded-lg p-2 text-sm outline-none focus:border-blue-600";

  const cardStyle =
    "bg-white border border-slate-200 rounded-xl shadow-sm p-4";

  // Abrir edição do endereço
  const abrirEndereco = () => {
    setEnderecoTemporario({ ...endereco });
    setAlterarEndereco(true);
  };

  // Atualizar campo do endereço
  const atualizarEndereco = (campo, valor) => {
    setEnderecoTemporario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  // Salvar endereço da entrega
  const salvarEndereco = (e) => {
    e.preventDefault();
    setEndereco({ ...enderecoTemporario });
    setAlterarEndereco(false);
  };

  // Finalização simulada
  const finalizarPedido = () => {
    if (!produtos.length || !enderecoValido || !estoqueValido) {
      return;
    }

    setPedidoFinalizado(true);
  };

  // Confirmação do pedido
  if (pedidoFinalizado) {
    return (
      <main className="h-[calc(100dvh-6rem)] bg-slate-100 flex items-center justify-center p-4 overflow-y-auto">

        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full">

          <FontAwesomeIcon
            icon={faCheckCircle}
            className="text-green-600 text-6xl mb-5"
          />

          <h1 className="text-2xl font-bold text-slate-950">
            Pedido realizado!
          </h1>

          <p className="text-slate-500 mt-3 text-sm">
            Obrigado pela preferência, {usuario.nome.split(" ")[0]}!
          </p>

          <div className="bg-slate-100 rounded-lg p-4 my-5">

            <p className="text-sm text-slate-500">
              Valor do pedido
            </p>

            <p className="text-2xl font-bold text-green-700">
              {formatarPreco(total)}
            </p>

            <p className="text-sm uppercase mt-2">
              Pagamento: {pagamento === "cartao" ? "Cartão" : pagamento}
            </p>

          </div>

          <p className="text-xs text-slate-500 mb-4">
            Pedido simulado. Nenhum pagamento foi realizado.
          </p>

          <Link
            to="/"
            className="block bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-3 transition duration-300"
          >
            Continuar comprando
          </Link>

        </div>
      </main>
    );
  }

  // Carrinho vazio
  if (!produtos.length) {
    return (
      <main className="h-[calc(100dvh-6rem)] flex flex-col items-center justify-center bg-slate-100 gap-4">

        <FontAwesomeIcon
          icon={faShoppingBag}
          className="text-5xl text-slate-400"
        />

        <h1 className="text-2xl font-bold">
          Seu carrinho está vazio
        </h1>

        <Link
          to="/"
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-3"
        >
          Continuar comprando
        </Link>

      </main>
    );
  }

  return (
    <main className="bg-slate-100 h-[calc(100dvh-6rem)] overflow-hidden flex flex-col">

      {/* Cabeçalho do checkout */}

      <div className="w-full max-w-7xl mx-auto px-4 py-3 shrink-0">

        <Link
          to="/"
          className="text-slate-600 hover:text-blue-600 text-sm flex items-center gap-2"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          Continuar comprando
        </Link>

        <h1 className="text-xl md:text-2xl font-bold text-slate-950 mt-2">
          Finalizar compra
        </h1>

      </div>

      {/* Conteúdo principal */}

      <div className="flex-1 min-h-0 w-full max-w-7xl mx-auto px-4 pb-4 overflow-y-auto lg:overflow-hidden">

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:h-full">

          {/* COLUNA ESQUERDA */}

          <div className="lg:col-span-3 flex flex-col gap-3 min-h-0 lg:overflow-y-auto">

            {/* Dados pessoais */}

            <div className={cardStyle}>

              <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <FontAwesomeIcon icon={faUser} />
                Dados do comprador
              </h2>

              <div className="text-sm text-slate-600 space-y-1">

                <p className="font-semibold text-slate-900">
                  {usuario.nome}
                </p>

                <p>{usuario.email}</p>

                <p>
                  {usuario.telefone || "Telefone não informado"}
                </p>

              </div>

            </div>

            {/* Endereço de entrega */}

            <div className={cardStyle}>

              <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <FontAwesomeIcon icon={faLocationDot} />
                Endereço de entrega
              </h2>

              {enderecoValido ? (
                <div className="text-sm text-slate-600 space-y-1">

                  <p className="font-semibold text-slate-900">
                    Endereço selecionado
                  </p>

                  <p>{endereco.rua}, {endereco.numero}</p>

                  {endereco.complemento && (
                    <p>{endereco.complemento}</p>
                  )}

                  <p>{endereco.bairro}</p>

                  <p>
                    {endereco.cidade} - {endereco.estado}
                  </p>

                  <p>CEP: {endereco.cep}</p>

                </div>
              ) : (
                <p className="text-sm text-orange-600">
                  Nenhum endereço de entrega informado.
                </p>
              )}

              <button
                type="button"
                onClick={abrirEndereco}
                className="mt-3 border border-blue-600 text-blue-600 hover:bg-blue-50 rounded-lg px-4 py-2 text-sm cursor-pointer transition duration-300"
              >
                {enderecoValido
                  ? "Alterar endereço"
                  : "Informar endereço"}
              </button>

            </div>

            {/* Forma de pagamento */}

            <div className={cardStyle}>

              <h2 className="font-semibold text-slate-900 mb-3">
                Forma de pagamento
              </h2>

              <div className="grid grid-cols-3 gap-2">

                {[
                  {
                    id: "pix",
                    nome: "PIX",
                    icon: faPix,
                  },
                  {
                    id: "cartao",
                    nome: "Cartão",
                    icon: faCreditCard,
                  },
                  {
                    id: "boleto",
                    nome: "Boleto",
                    icon: faBarcode,
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPagamento(item.id)}
                    aria-pressed={pagamento === item.id}
                    className={`border rounded-lg p-3 flex flex-col items-center justify-center gap-2 text-sm cursor-pointer transition duration-300 ${
                      pagamento === item.id
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <FontAwesomeIcon icon={item.icon} size="lg" />

                    {item.nome}

                  </button>
                ))}

              </div>

              <p className="text-xs text-slate-500 mt-3">
                Pagamento demonstrativo.
              </p>

            </div>

          </div>

          {/* COLUNA DIREITA */}

          <div className="lg:col-span-2 min-h-0 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col">

            <div className="p-4 border-b border-slate-200 shrink-0">

              <h2 className="font-semibold text-slate-900">
                Resumo do pedido
              </h2>

              <p className="text-sm text-slate-500">
                {quantidadeTotal} item(ns)
              </p>

            </div>

            {/* Lista de produtos */}

            <div className="flex-1 min-h-0 lg:overflow-y-auto px-4 divide-y divide-slate-200">

              {produtos.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center gap-3 py-4"
                >

                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-16 h-16 object-contain rounded-lg shrink-0"
                  />

                  <div className="flex-1 min-w-0">

                    <p className="text-sm font-semibold truncate">
                      {product.name}
                    </p>

                    <p className="text-xs text-slate-500">
                      {product.brand}
                    </p>

                    <p className="font-semibold text-green-700 text-sm my-1">
                      {formatarPreco(product.price * product.quantidade)}
                    </p>

                    {/* Controle de quantidade */}

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        aria-label="Diminuir quantidade"
                        onClick={() => decreaseunit(product.id)}
                        className="border border-slate-300 rounded w-7 h-7 hover:bg-slate-100 cursor-pointer"
                      >
                        <FontAwesomeIcon icon={faMinus} size="xs" />
                      </button>

                      <span className="text-sm">
                        {product.quantidade}
                      </span>

                      <button
                        type="button"
                        aria-label="Aumentar quantidade"
                        onClick={() => addtocart(product.id)}
                        disabled={!product.active || product.quantidade >= product.stock}
                        className="border border-slate-300 rounded w-7 h-7 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
                      >
                        <FontAwesomeIcon icon={faPlus} size="xs" />
                      </button>

                    </div>

                  </div>

                  <button
                    type="button"
                    aria-label={`Remover ${product.name}`}
                    onClick={() => removeFromCart(product.id)}
                    className="text-red-500 hover:text-red-700 cursor-pointer p-2"
                  >
                    <FontAwesomeIcon icon={faTrash} />
                  </button>

                </div>
              ))}

            </div>

            {/* Resumo dos valores */}

            <div className="border-t border-slate-200 p-4 space-y-2 text-sm shrink-0">

              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span>{formatarPreco(subtotal)}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-600">Frete simulado</span>
                <span className="text-green-600">Grátis</span>
              </div>

            </div>

          </div>

        </div>

      </div>

      {/* Rodapé fixo dentro do checkout */}

      <div className="bg-white border-t border-slate-200 shadow-lg shrink-0">

        <div className="max-w-7xl mx-auto p-4 flex items-center justify-between gap-4">

          <div>

            <p className="text-xs text-slate-500">
              Total do pedido
            </p>

            <p className="text-xl md:text-2xl font-bold text-green-700">
              {formatarPreco(total)}
            </p>

            {!enderecoValido && (
              <p className="text-xs text-orange-600">
                Informe o endereço.
              </p>
            )}

            {!estoqueValido && (
              <p className="text-xs text-red-600">
                Revise o estoque dos produtos.
              </p>
            )}

          </div>

          <button
            type="button"
            disabled={!enderecoValido || !estoqueValido}
            onClick={finalizarPedido}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-5 md:px-10 py-3 flex items-center justify-center gap-2 cursor-pointer transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base"
          >
            <FontAwesomeIcon icon={faLock} />
            Finalizar pedido
          </button>

        </div>

      </div>

      {/* MODAL DE ENDEREÇO */}

      {alterarEndereco && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">

          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90dvh] overflow-y-auto p-5">

            <h2 className="text-xl font-bold mb-4">
              Selecionar endereço de entrega
            </h2>

            {/* Endereço cadastrado */}

            {usuario.endereco && (
              <button
                type="button"
                onClick={() =>
                  setEnderecoTemporario({ ...usuario.endereco })
                }
                className="w-full text-left border border-blue-300 bg-blue-50 rounded-lg p-3 mb-4 text-sm cursor-pointer"
              >
                <p className="font-semibold">
                  Utilizar endereço principal
                </p>

                <p>
                  {usuario.endereco.rua}, {usuario.endereco.numero}
                </p>

                <p>
                  {usuario.endereco.cidade} - {usuario.endereco.estado}
                </p>
              </button>
            )}

            <form
              onSubmit={salvarEndereco}
              className="grid grid-cols-2 gap-3"
            >

              {[
                {
                  campo: "cep",
                  label: "CEP",
                  span: "col-span-2",
                },
                {
                  campo: "rua",
                  label: "Rua",
                  span: "col-span-2",
                },
                {
                  campo: "numero",
                  label: "Número",
                  span: "col-span-1",
                },
                {
                  campo: "complemento",
                  label: "Complemento",
                  span: "col-span-1",
                },
                {
                  campo: "bairro",
                  label: "Bairro",
                  span: "col-span-2",
                },
                {
                  campo: "cidade",
                  label: "Cidade",
                  span: "col-span-1",
                },
                {
                  campo: "estado",
                  label: "Estado / UF",
                  span: "col-span-1",
                },
              ].map((item) => (
                <div key={item.campo} className={item.span}>

                  <label
                    htmlFor={`endereco-${item.campo}`}
                    className="text-sm"
                  >
                    {item.label}
                  </label>

                  <input
                    id={`endereco-${item.campo}`}
                    className={inputStyle}
                    value={enderecoTemporario[item.campo] || ""}
                    onChange={(e) =>
                      atualizarEndereco(item.campo, e.target.value)
                    }
                    required={item.campo !== "complemento"}
                    pattern={
                      item.campo === "cep"
                        ? "[0-9]{5}-?[0-9]{3}"
                        : undefined
                    }
                    maxLength={
                      item.campo === "cep"
                        ? 9
                        : item.campo === "estado"
                          ? 2
                          : undefined
                    }
                  />

                </div>
              ))}

              <div className="col-span-2 grid grid-cols-2 gap-3 mt-3">

                <button
                  type="button"
                  onClick={() => setAlterarEndereco(false)}
                  className="border border-slate-300 rounded-lg p-3 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-3 cursor-pointer"
                >
                  Utilizar endereço
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </main>
  );
};

export default Checkout;