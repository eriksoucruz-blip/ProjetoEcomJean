export default function FormInput({
  id,
  label,
  type,
  name,
  onChange,
  Placeholder,
  Required,
  className = "",
}) {
  return (
    <div className={`flex flex-col ${className}`}>
      <label
        className="block text-sm font-medium text-slate-700 mb-2"
        htmlFor={id}
      >
        {label}
      </label>
      <input
        type={type}
        id={id}
        name={name}
        onChange={onChange}
        placeholder={Placeholder}
        Required={Required}
        className="border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}
