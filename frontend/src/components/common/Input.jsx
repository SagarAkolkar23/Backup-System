function Input({
  label,
  error,
  hint,
  icon,
  rightElement,
  id,
  type = "text",
  className = "",
  ...props
}) {
  const errorId = id && error ? `${id}-error` : undefined;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 text-slate-400 dark:text-slate-500">
            {icon}
          </span>
        )}

        <input
          id={id}
          type={type}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          className={`
            w-full rounded-xl border bg-white py-2.5
            text-sm text-slate-900 outline-none
            placeholder:text-slate-400
            transition-all duration-150
            focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10
            dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500
            ${icon ? "pl-10" : "px-3.5"}
            ${rightElement ? "pr-11" : "pr-3.5"}
            ${error ? "border-red-400 focus:border-red-500 focus:ring-red-500/10 dark:border-red-500" : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"}
            ${className}
          `}
          {...props}
        />

        {rightElement && (
          <div className="absolute right-2.5 flex items-center">
            {rightElement}
          </div>
        )}
      </div>

      {hint && !error && (
        <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      )}

      {error && (
        <p
          id={errorId}
          className="text-xs font-medium text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default Input;
