import { useEffect, useRef, useState } from "react";
import { Folder } from "lucide-react";
import { useCreateFolder } from "../service/folderService";

function InlineFolderDraft({ parentId, variant = "details", onCancel, onCreated }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const createMutation = useCreateFolder();

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => clearTimeout(timer);
  }, [parentId]);

  const handleSubmit = async () => {
    if (createMutation.isPending) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a folder name and press Enter");
      inputRef.current?.focus();
      return;
    }

    setError("");
    try {
      await createMutation.mutateAsync({ name: trimmed, parentId });
      onCreated?.(trimmed);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create folder.");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (!createMutation.isPending) {
        onCancel();
      }
    }
  };

  const handleBlur = () => {
    if (!name.trim() && !createMutation.isPending) {
      onCancel();
    }
  };

  if (variant === "grid") {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-blue-300 bg-blue-50/40 p-3 text-center dark:border-blue-800 dark:bg-blue-950/30">
        <Folder size={44} className="fill-amber-300 text-amber-500" />
        <input
          ref={inputRef}
          type="text"
          value={name}
          disabled={createMutation.isPending}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder="Folder name..."
          className="w-full rounded border border-blue-500 bg-white px-2 py-1 text-center text-xs font-medium text-slate-900 outline-none ring-2 ring-blue-500/15 dark:bg-slate-950 dark:text-white"
        />
        {error && (
          <span className="text-[11px] font-medium text-red-600 dark:text-red-400">
            {error}
          </span>
        )}
      </div>
    );
  }

  return (
    <tr className="bg-blue-50/40 dark:bg-blue-950/30">
      <td className="px-4 py-2">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <Folder
              size={18}
              className="shrink-0 fill-amber-300 text-amber-500"
            />
            <input
              ref={inputRef}
              type="text"
              value={name}
              disabled={createMutation.isPending}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              placeholder="Folder name..."
              className="w-64 rounded border border-blue-500 bg-white px-2 py-1 text-sm font-medium text-slate-900 outline-none ring-2 ring-blue-500/15 dark:bg-slate-950 dark:text-white"
            />
            <span className="hidden text-[11px] text-slate-400 sm:inline dark:text-slate-500">
              Press Enter to create · Esc to cancel
            </span>
          </div>
          {error && (
            <span className="pl-7 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </span>
          )}
        </div>
      </td>
      <td className="hidden px-4 py-2 text-xs text-slate-400 sm:table-cell dark:text-slate-500">
        Just now
      </td>
      <td className="hidden px-4 py-2 text-xs text-slate-400 md:table-cell dark:text-slate-500">
        File folder
      </td>
      <td className="hidden px-4 py-2 text-right text-xs text-slate-400 lg:table-cell dark:text-slate-500">
        —
      </td>
    </tr>
  );
}

export default InlineFolderDraft;
