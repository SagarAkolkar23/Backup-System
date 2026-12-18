import { useMemo } from "react";
import { Folder, FolderOpen } from "lucide-react";
import useAuthStore from "../../../store/useAuthStore";
import { useRootFolder, useSubfolders } from "../service/folderService";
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

  const subfoldersQuery = useSubfolders(currentFolder?.id);

  const filteredSubfolders = useMemo(() => {
    const list = subfoldersQuery.data || [];
    if (!filterText.trim()) return list;
    const query = filterText.trim().toLowerCase();
    return list.filter((folder) => folder.name.toLowerCase().includes(query));
  }, [subfoldersQuery.data, filterText]);

  const isDraftOpenInCurrent =
    Boolean(currentFolder?.id) && draftParentId === currentFolder?.id;

  const activeError =
    actionError ||
    rootQuery.error?.response?.data?.message ||
    subfoldersQuery.error?.response?.data?.message ||
    (rootQuery.isError ? "Unable to load root folder." : "") ||
    (subfoldersQuery.isError ? "Failed to load subfolders." : "");

  const isLoadingView =
    subfoldersQuery.isLoading || subfoldersQuery.isFetching;

  const handleRetry = () => {
    if (!currentFolder) {
      rootQuery.refetch();
      return;
    }
    subfoldersQuery.refetch();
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
      ) : isLoadingView &&
        filteredSubfolders.length === 0 &&
        !isDraftOpenInCurrent ? (
        <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          Loading subfolders...
        </div>
      ) : filteredSubfolders.length === 0 && !isDraftOpenInCurrent ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <FolderOpen size={40} className="fill-amber-100 text-amber-400" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {filterText.trim()
              ? "No folders match your filter."
              : "This folder is empty."}
          </p>
          {!filterText.trim() && (
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Right-click anywhere to create a subfolder.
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
                </tr>
              );
            })}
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
        </div>
      )}
    </section>
  );
}

export default FolderContent;
