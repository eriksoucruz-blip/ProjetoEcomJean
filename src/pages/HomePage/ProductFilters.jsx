import { useSearchParams } from "react-router-dom";

const ProductFilters = ({ setSearchParams }) => {
  const [searchParams] = useSearchParams();
  const activeFilter = searchParams.get("filterbay");

  return (
    <section className="flex justify-center items-center py-4 gap-0.5">

      <input
        id="filter-1"
        type="radio"
        name="filter-Selection"
        className="hidden peer/todos"
        checked={!activeFilter}
        onChange={() => setSearchParams({})}
      />
      <label
        htmlFor="filter-1"
        className="rounded-s-lg bg-slate-950 p-2
        hover:bg-slate-800 cursor-pointer text-white text-sm
        peer-checked/todos:bg-blue-600
        transition-colors duration-200"
      >
        Todos
      </label>

      <input
        id="filter-2"
        type="radio"
        name="filter-Selection"
        className="hidden peer/masc"
        checked={activeFilter === "Masc"}
        onChange={() => setSearchParams({ filterbay: "Masc" })}
      />
      <label
        htmlFor="filter-2"
        className="bg-slate-950 p-2
        hover:bg-slate-800 cursor-pointer text-white text-sm
        peer-checked/masc:bg-blue-600
        transition-colors duration-200"
      >
        Masculino
      </label>

      <input
        id="filter-3"
        type="radio"
        name="filter-Selection"
        className="hidden peer/fem"
        checked={activeFilter === "Fem"}
        onChange={() => setSearchParams({ filterbay: "Fem" })}
      />
      <label
        htmlFor="filter-3"
        className="rounded-e-lg bg-slate-950 p-2
        hover:bg-slate-800 cursor-pointer text-white text-sm
        peer-checked/fem:bg-blue-600
        transition-colors duration-200"
      >
        Feminino
      </label>

    </section>
  );
};

export default ProductFilters;