import useAuthStore from "../../../store/useAuthStore";
import { useRootFolder } from "../service/folderService";
import FolderTreeNode from "./FolderTreeNode";

function FolderTree({
  activeFolderId,
  cutFolderId,
  expandedIds,
  onToggleExpand,
  onSelectFolder,
  onContextMenu,
}) {
  const user = useAuthStore((state) => state.user);
  const { data: rootFolder, isLoading } = useRootFolder(user?.id);

  const effectiveActiveId = activeFolderId || rootFolder?.id;
  const effectiveExpandedIds = rootFolder
    ? { ...expandedIds, [rootFolder.id]: expandedIds[rootFolder.id] ?? true }
    : expandedIds;

  return (
    <aside className="hidden w-64 shrink-0 overflow-y-auto border-r border-slate-200 bg-slate-50/50 p-2 md:block dark:border-slate-800 dark:bg-slate-900/70">
      <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        Folders
      </p>

      {isLoading ? (
        <p className="px-2 py-2 text-xs text-slate-400 dark:text-slate-500">
          Loading tree...
        </p>
      ) : rootFolder ? (
        <FolderTreeNode
          node={rootFolder}
          depth={0}
          activeFolderId={effectiveActiveId}
          cutFolderId={cutFolderId}
          expandedIds={effectiveExpandedIds}
          onToggleExpand={onToggleExpand}
          onSelectFolder={onSelectFolder}
          onContextMenu={onContextMenu}
          pathTrail={[]}
        />
      ) : (
        <p className="px-2 py-2 text-xs text-slate-400 dark:text-slate-500">
          No root folder found
        </p>
      )}
    </aside>
  );
}

export default FolderTree;
