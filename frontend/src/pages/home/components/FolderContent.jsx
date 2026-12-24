import { useMemo } from "react";
import { FileText, Folder, FolderOpen } from "lucide-react";
import useAuthStore from "../../../store/useAuthStore";
import { useFolderContents, useRootFolder } from "../service/folderService";
import { useDownloadFile } from "../service/fileService";
import InlineFolderDraft from "./InlineFolderDraft";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatSize(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return "—";
  if (num < 1024) return `${num} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = num / 1024;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[idx]}`;
}

function formatFileType(fileName) {
  const parts = fileName?.split(".") || [];
  if (parts.length > 1) {
    return `${parts[parts.length - 1].toUpperCase()} File`;
  }
  return "File";
}

function FolderContent({
  currentTrail,
  viewMode,
  filterText,
  draftParentId,
  cutFolderId,
  actionError,
  onOpenFolder,
  onContextMenu,
  onCancelDraft,
  onDraftCreated,
}) {
  const user = useAuthStore((state) => state.user);
  const rootQuery = useRootFolder(user?.id);
  const rootFolder = rootQuery.data || null;

  const effectiveTrail =
    currentTrail.length > 0 ? currentTrail : rootFolder ? [rootFolder] : [];
  const currentFolder = effectiveTrail[effectiveTrail.length - 1] || null;

  const contentsQuery = useFolderContents(currentFolder?.id);
  const downloadMutation = useDownloadFile();

  const filteredSubfolders = useMemo(() => {
    const list = contentsQuery.data?.folders || [];
    if (!filterText.trim()) return list;
    const query = filterText.trim().toLowerCase();
    return list.filter((folder) => folder.name.toLowerCase().includes(query));
  }, [contentsQuery.data, filterText]);

  const filteredFiles = useMemo(() => {
    const list = contentsQuery.data?.files || [];
    if (!filterText.trim()) return list;
    const query = filterText.trim().toLowerCase();
    return list.filter((file) => file.name.toLowerCase().includes(query));
  }, [contentsQuery.data, filterText]);

  const totalItems = filteredSubfolders.length + filteredFiles.length;
  const isDraftOpenInCurrent =
    Boolean(currentFolder?.id) && draftParentId === currentFolder?.id;

  const activeError =
    actionError ||
    rootQuery.error?.response?.data?.message ||
    contentsQuery.error?.response?.data?.message ||
    (rootQuery.isError ? "Unable to load root folder." : "") ||
    (contentsQuery.isError ? "Failed to load folder contents." : "");

  const isLoadingView = contentsQuery.isLoading || contentsQuery.isFetching;

  const handleRetry = () => {
    if (!currentFolder) {
      rootQuery.refetch();
      return;
    }
    contentsQuery.refetch();
  };

  const handleFileDownload = async (file) => {
    if (downloadMutation.isPending) return;
    try {
      const result = await downloadMutation.mutateAsync(file.id);
      if (result?.downloadUrl) {
        window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      // Download failure is non-fatal; user can retry.
    }
  };

  return (
    <section
      onContextMenu={(e) => {
        if (currentFolder) {
          onContextMenu(e, currentFolder, effectiveTrail);
        }
      }}
      className="flex-1 overflow-y-auto bg-white dark:bg-slate-900"
    >
      {rootQuery.isLoading ? (
        <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          Loading cloud folders...
        </div>
      ) : activeError ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-red-600 dark:text-red-400">{activeError}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Retry
          </button>
        </div>
      ) : !rootFolder ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <Folder size={42} className="fill-amber-200 text-amber-400" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Root folder is not initialized yet.
          </p>
          <button
            type="button"
            onClick={() => rootQuery.refetch()}
            className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            Initialize Root Folder
          </button>
        </div>
      ) : isLoadingView && totalItems === 0 && !isDraftOpenInCurrent ? (
        <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          Loading folder contents...
        </div>
      ) : totalItems === 0 && !isDraftOpenInCurrent ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <FolderOpen size={40} className="fill-amber-100 text-amber-400" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {filterText.trim()
              ? "No items match your filter."
              : "This folder is empty."}
          </p>
          {!filterText.trim() && (
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Right-click anywhere to create a folder or upload a file.
            </p>
          )}
        </div>
      ) : viewMode === "details" ? (
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="hidden px-4 py-2.5 font-medium sm:table-cell">
                Date modified
              </th>
              <th className="hidden px-4 py-2.5 font-medium md:table-cell">
                Type
              </th>
              <th className="hidden px-4 py-2.5 text-right font-medium lg:table-cell">
                Size
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isDraftOpenInCurrent && (
              <InlineFolderDraft
                parentId={currentFolder.id}
                variant="details"
                onCancel={onCancelDraft}
                onCreated={onDraftCreated}
              />
            )}

            {filteredSubfolders.map((folder) => {
              const isCut = cutFolderId === folder.id;
              return (
                <tr
                  key={folder.id}
                  onClick={() => onOpenFolder(folder, effectiveTrail)}
                  onContextMenu={(e) =>
                    onContextMenu(e, folder, [...effectiveTrail, folder])
                  }
                  className={`cursor-pointer transition-colors hover:bg-blue-50/70 dark:hover:bg-slate-800/70 ${
                    isCut ? "opacity-55" : ""
                  }`}
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Folder
                        size={18}
                        className="shrink-0 fill-amber-300 text-amber-500"
                      />
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {folder.name}
                      </span>
                    </div>
                  </td>
                  <td className="hidden px-4 py-2.5 text-xs text-slate-500 sm:table-cell dark:text-slate-400">
                    {formatDate(folder.updated_at || folder.created_at)}
                  </td>
                  <td className="hidden px-4 py-2.5 text-xs text-slate-500 md:table-cell dark:text-slate-400">
                    File folder
                  </td>
                  <td className="hidden px-4 py-2.5 text-right text-xs text-slate-500 lg:table-cell dark:text-slate-400">
                    —
                  </td>
                </tr>
              );
            })}

            {filteredFiles.map((file) => (
              <tr
                key={file.id}
                onClick={() => handleFileDownload(file)}
                className="cursor-pointer transition-colors hover:bg-blue-50/70 dark:hover:bg-slate-800/70"
                title="Click to download"
              >
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <FileText
                      size={18}
                      className="shrink-0 text-blue-600 dark:text-blue-400"
                    />
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {file.name}
                    </span>
                  </div>
                </td>
                <td className="hidden px-4 py-2.5 text-xs text-slate-500 sm:table-cell dark:text-slate-400">
                  {formatDate(file.updated_at || file.created_at)}
                </td>
                <td className="hidden px-4 py-2.5 text-xs text-slate-500 md:table-cell dark:text-slate-400">
                  {formatFileType(file.name)}
                </td>
                <td className="hidden px-4 py-2.5 text-right text-xs text-slate-500 lg:table-cell dark:text-slate-400">
                  {formatSize(file.size)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {isDraftOpenInCurrent && (
            <InlineFolderDraft
              parentId={currentFolder.id}
              variant="grid"
              onCancel={onCancelDraft}
              onCreated={onDraftCreated}
            />
          )}

          {filteredSubfolders.map((folder) => {
            const isCut = cutFolderId === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => onOpenFolder(folder, effectiveTrail)}
                onContextMenu={(e) =>
                  onContextMenu(e, folder, [...effectiveTrail, folder])
                }
                className={`flex flex-col items-center gap-2 rounded-xl border border-transparent p-3 text-center transition-colors hover:border-blue-200 hover:bg-blue-50/70 dark:hover:border-slate-700 dark:hover:bg-slate-800/70 ${
                  isCut ? "opacity-55" : ""
                }`}
              >
                <Folder
                  size={44}
                  className="fill-amber-300 text-amber-500"
                />
                <span className="w-full truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                  {folder.name}
                </span>
              </button>
            );
          })}

          {filteredFiles.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => handleFileDownload(file)}
              title="Click to download"
              className="flex flex-col items-center gap-2 rounded-xl border border-transparent p-3 text-center transition-colors hover:border-blue-200 hover:bg-blue-50/70 dark:hover:border-slate-700 dark:hover:bg-slate-800/70"
            >
              <FileText
                size={44}
                className="text-blue-600 dark:text-blue-400"
              />
              <span className="w-full truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                {file.name}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export default FolderContent;
