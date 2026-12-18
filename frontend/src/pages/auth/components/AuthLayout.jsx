import Logo from "../../../components/common/Logo";
import ThemeToggle from "../../../components/common/ThemeToggle";

function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-slate-950">
      <header className="flex items-center justify-between gap-4 px-6 py-5 md:px-12">
        <Logo size="md" tone="dark" />
        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-block dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            Cloud Storage · Document RAG · Search
          </span>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        {children}
      </main>

      <footer className="px-6 py-5 text-center text-xs text-slate-400 dark:text-slate-500">
        © {new Date().getFullYear()} Kumonole · Encrypted Cloud Storage &amp;
        Document RAG
      </footer>
    </div>
  );
}

export default AuthLayout;
