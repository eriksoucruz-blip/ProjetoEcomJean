import FormInput from "../../utils/FormInput";

const Checkout = () => {
  return (
    <main className="bg-stone-200 h-[calc(100dvh-6rem)]">
      <p className="text-center text-2xl font-bold text-slate-950 pt-2">
        Finalizar compra
      </p>

      <form className="grid grid-rows-5 grid-cols-3 grid-flow-col gap-4 p-4 h-3/4 mt-5 px-8">
        <FormInput
          id="nome"
          label="Nome"
          type="text"
          name="nome"
          onChange={() => {}}
          Placeholder="Digite seu nome"
          required
          className="bg-gray-200 border border-gray-300 rounded-lg w-full p-2"
        />
        <p>Elemento 2</p>
        <p>Elemento 3</p>
        <p>Elemento 4</p>
        <p>Elemento 5</p>
        <p>Elemento 6</p>
      </form>
    </main>
  );
};

export default Checkout;
