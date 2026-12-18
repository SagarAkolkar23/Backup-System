function AuthCard({ title, description, badge, children }) {
  return (
    <div className="w-full max-w-[440px] rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
      <div className="mb-6 space-y-2">
        {badge && (
          <span className="inline-block rounded-full border border-blue-100 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300">
            {badge}
          </span>
        )}

        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>

        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      {children}
    </div>
  );
}

export default AuthCard;
