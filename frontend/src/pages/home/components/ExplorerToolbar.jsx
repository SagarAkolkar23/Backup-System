import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  ClipboardPaste,
  Folder,
  LayoutGrid,
  List,
  RotateCw,
  Search,
  X,
} from "lucide-react";
import queryKeys from "../../../api/queryKeys";
import useAuthStore from "../../../store/useAuthStore";
import {
  useCopyFolder,
  useMoveFolder,
  useRootFolder,
} from "../service/folderService";

function ExplorerToolbar({
  currentTrail,
  canGoBack,
  canGoForward,
  viewMode,
  filterText,
  clipboard,
  onClearClipboard,
  onViewModeChange,
  onFilterChange,
  onBack,
  onForward,
  onUp,
  onSelectBreadcrumb,
  onNotice,
  onError,
}) {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const isFetchingFolders = useIsFetching({ queryKey: queryKeys.folders.all });
  const { data: rootFolder } = useRootFolder(user?.id);

  const moveMutation = useMoveFolder();
  const copyMutation = useCopyFolder();
  const isPasting = moveMutation.isPending || copyMutation.isPending;

  const effectiveTrail =
    currentTrail.length > 0 ? currentTrail : rootFolder ? [rootFolder] : [];
  const currentFolder = effectiveTrail[effectiveTrail.length - 1] || null;
  const canGoUp = effectiveTrail.length > 1;

  const handleRefresh = () => {
    onError("");
    if (!currentFolder) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.folders.detail("root"),
      });
      return;
    }
    queryClient.invalidateQueries({
      queryKey: queryKeys.folders.contents(currentFolder.id),
    });
  };

  const handlePasteHere = async () => {
    if (!clipboard?.folder || !currentFolder || isPasting) return;
    const source = clipboard.folder;
    const mode = clipboard.mode;

    onError("");
    onNotice("");
    try {
      if (mode === "cut") {
        await moveMutation.mutateAsync({
          folderId: source.id,
          sourceParentId: source.parent_id,
          targetParentId: currentFolder.id,
        });
        onClearClipboard();
        onNotice(`Moved "${source.name}" into "${currentFolder.name}".`);
      } else {
        await copyMutation.mutateAsync({
          folderId: source.id,
          targetParentId: currentFolder.id,
        });
        onNotice(`Copied "${source.name}" into "${currentFolder.name}".`);
      }
    } catch (err) {
      onError(err.response?.data?.message || `Failed to ${mode} folder.`);
    }
  };

  return (
    <>
      {/* Navigation, Address Bar, Search & View Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onBack}
            disabled={!canGoBack}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Back"
            title="Back"
          >
            <ArrowLeft size={16} />
          </button>

          <button
            type="button"
            onClick={onForward}
            disabled={!canGoForward}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Forward"
            title="Forward"
          >
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            onClick={() => onUp(effectiveTrail)}
            disabled={!canGoUp}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Up one level"
            title="Up one level"
          >
            <ArrowUp size={16} />
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Refresh"
            title="Refresh"
          >
            <RotateCw
              size={15}
              className={
                isFetchingFolders > 0
                  ? "animate-spin text-blue-600 dark:text-blue-400"
                  : ""
              }
            />
          </button>
        </div>

        {/* Breadcrumb Address Box */}
        <div className="flex min-w-[200px] flex-1 items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950">
          <Folder
            size={15}
            className="mr-1 shrink-0 fill-amber-300 text-amber-500"
          />
          {effectiveTrail.length === 0 ? (
            <span className="text-slate-400 dark:text-slate-500">
              No root folder
            </span>
          ) : (
            effectiveTrail.map((segment, index) => {
              const isLast = index === effectiveTrail.length - 1;
              return (
                <div key={segment.id} className="flex items-center gap-1">
                  {index > 0 && (
                    <ChevronRight
                      size={13}
                      className="shrink-0 text-slate-400 dark:text-slate-500"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onSelectBreadcrumb(effectiveTrail.slice(0, index + 1))
                    }
                    className={`rounded px-1.5 py-0.5 transition-colors ${
                      isLast
                        ? "font-semibold text-slate-900 dark:text-white"
                        : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    }`}
                  >
                    {segment.name}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Search Box & View Mode Switcher */}
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-52">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            />
            <input
              type="text"
              value={filterText}
              onChange={(e) => onFilterChange(e.target.value)}
              placeholder={
                currentFolder
                  ? `Search ${currentFolder.name}`
                  : "Filter folders..."
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
            />
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => onViewModeChange("details")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === "details"
                  ? "bg-white text-blue-700 shadow-2xs dark:bg-slate-800 dark:text-blue-400"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
              title="Details view"
            >
              <List size={14} />
              <span>Details</span>
            </button>

            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === "grid"
                  ? "bg-white text-blue-700 shadow-2xs dark:bg-slate-800 dark:text-blue-400"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
              title="Icons view"
            >
              <LayoutGrid size={14} />
              <span>Icons</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Clipboard Bar (only shown when a folder is copied/cut) */}
      {clipboard?.folder && currentFolder && (
        <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-4 py-1.5 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200">
          <span>
            {clipboard.mode === "cut" ? "Cut:" : "Copied:"}{" "}
            <strong>{clipboard.folder.name}</strong>
          </span>
          <div className="flex items-center gap-2">
            {clipboard.folder.id !== currentFolder.id && (
              <button
                type="button"
                disabled={isPasting}
                onClick={handlePasteHere}
                className="inline-flex items-center gap-1 rounded bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <ClipboardPaste size={12} />
                <span>{isPasting ? "Pasting..." : "Paste here"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClearClipboard}
              className="rounded p-0.5 text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900"
              aria-label="Clear clipboard"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default ExplorerToolbar;
