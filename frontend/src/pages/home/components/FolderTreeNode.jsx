import { ChevronDown, ChevronRight, Folder, FolderOpen } from "lucide-react";
import { useSubfolders } from "../service/folderService";

function FolderTreeNode({
  node,
  depth,
  activeFolderId,
  cutFolderId,
  expandedIds,
  onToggleExpand,
  onSelectFolder,
  onContextMenu,
  pathTrail,
}) {
  const isExpanded = Boolean(expandedIds[node.id]);
  const isActive = activeFolderId === node.id;
  const isCut = cutFolderId === node.id;
  const currentTrail = [...pathTrail, node];

  const { data: childNodes, isFetching } = useSubfolders(node.id, {
    enabled: isExpanded,
  });

  const hasLoadedChildren = Array.isArray(childNodes);
  const canExpand = !hasLoadedChildren || childNodes.length > 0;

  return (
    <div>
      <div
        onContextMenu={(e) => onContextMenu(e, node, currentTrail)}
        className={`group flex items-center gap-1 rounded-md px-1.5 py-1 text-sm transition-colors ${
          isActive
            ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
            : "text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800"
        } ${isCut ? "opacity-55" : ""}`}
        style={{ paddingLeft: `${depth * 14 + 6}px` }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand(node);
          }}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200 ${
            !canExpand ? "invisible" : ""
          }`}
          aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
        >
          {isFetching ? (
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
          ) : isExpanded ? (
            <ChevronDown size={14} />
          ) : (
            <ChevronRight size={14} />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectFolder(currentTrail)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          {isExpanded || isActive ? (
            <FolderOpen
              size={16}
              className="shrink-0 fill-amber-300 text-amber-500"
            />
          ) : (
            <Folder
              size={16}
              className="shrink-0 fill-amber-300 text-amber-500"
            />
          )}
          <span className="truncate text-[13px]">{node.name}</span>
        </button>
      </div>

      {isExpanded && hasLoadedChildren && childNodes.length > 0 && (
        <div>
          {childNodes.map((child) => (
            <FolderTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              activeFolderId={activeFolderId}
              cutFolderId={cutFolderId}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              onSelectFolder={onSelectFolder}
              onContextMenu={onContextMenu}
              pathTrail={currentTrail}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default FolderTreeNode;
