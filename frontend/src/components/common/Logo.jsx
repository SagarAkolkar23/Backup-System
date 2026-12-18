import { Cloud } from "lucide-react";

function Logo({ size = "md", showText = true, tone = "dark" }) {
  const sizes = {
    sm: { box: "h-8 w-8 rounded-lg", icon: 18, text: "text-lg" },
    md: { box: "h-9 w-9 rounded-xl", icon: 20, text: "text-xl" },
    lg: { box: "h-11 w-11 rounded-xl", icon: 24, text: "text-2xl" },
  };

  const current = sizes[size] || sizes.md;
  const textColor =
    tone === "light" ? "text-white" : "text-slate-900 dark:text-white";

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${current.box} flex items-center justify-center bg-blue-600 text-white`}
      >
        <Cloud size={current.icon} strokeWidth={2.2} />
      </div>

      {showText && (
        <span
          className={`${current.text} font-bold tracking-tight ${textColor}`}
        >
          Kumonole
        </span>
      )}
    </div>
  );
}

export default Logo;
