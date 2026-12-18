import { useState } from "react";
import { X } from "lucide-react";
import ExplorerToolbar from "./components/ExplorerToolbar";
import FolderTree from "./components/FolderTree";
import FolderContent from "./components/FolderContent";
import FolderContextMenu from "./components/FolderContextMenu";
import ExplorerStatusBar from "./components/ExplorerStatusBar";

function Home() {
  const [navState, setNavState] = useState({ entries: [], index: -1 });
  const [expandedIds, setExpandedIds] = useState({});
  const [viewMode, setViewMode] = useState("details");
  const [filterText, setFilterText] = useState("");

  const [draftParentId, setDraftParentId] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [clipboard, setClipboard] = useState(null);

  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const currentTrail =
    navState.index >= 0 && navState.entries[navState.index]
      ? navState.entries[navState.index]
      : [];
  const currentFolder = currentTrail[currentTrail.length - 1] || null;

  const navigateToTrail = (trail, { pushHistory = true } = {}) => {
    const target = trail[trail.length - 1];
    if (!target) return;

    setActionError("");
    setFilterText("");
    setContextMenu(null);

    if (pushHistory) {
      setNavState((prev) => {
        const base =
          prev.index >= 0 ? prev.entries.slice(0, prev.index + 1) : [trail.slice(0, 1)];
        const entries = [...base, trail];
        return { entries, index: entries.length - 1 };
      });
    }

    setExpandedIds((prev) => {
      const next = { ...prev };
      for (const item of trail) {
        next[item.id] = true;
      }
      return next;
    });
  };

  const handleToggleExpand = (node) => {
    setExpandedIds((prev) => ({
      ...prev,
      [node.id]: !(prev[node.id] ?? node.parent_id === null),
    }));
  };

  const handleOpenFolder = (folder, activeTrail) => {
    const active = activeTrail[activeTrail.length - 1];
    if (!active || folder.id === active.id) return;
    setDraftParentId(null);
    navigateToTrail([...activeTrail, folder]);
  };

  const handleBack = () => {
    if (navState.index <= 0) return;
    const nextIndex = navState.index - 1;
    const targetTrail = navState.entries[nextIndex];
    setNavState((prev) => ({ ...prev, index: nextIndex }));
    navigateToTrail(targetTrail, { pushHistory: false });
  };

  const handleForward = () => {
    if (navState.index >= navState.entries.length - 1) return;
    const nextIndex = navState.index + 1;
    const targetTrail = navState.entries[nextIndex];
    setNavState((prev) => ({ ...prev, index: nextIndex }));
    navigateToTrail(targetTrail, { pushHistory: false });
  };

  const handleUp = (activeTrail) => {
    if (activeTrail.length <= 1) return;
    setDraftParentId(null);
    navigateToTrail(activeTrail.slice(0, -1));
  };

  const startInlineFolderCreate = (targetFolder, targetTrail) => {
    if (!targetFolder) return;
    setContextMenu(null);
    setActionError("");
    setNotice("");

    const active = currentFolder;
    if (targetTrail && targetFolder.id !== active?.id) {
      navigateToTrail(targetTrail);
    } else if (active && targetFolder.id !== active.id) {
      navigateToTrail([...currentTrail, targetFolder]);
    }

    setExpandedIds((prev) => ({ ...prev, [targetFolder.id]: true }));
    setDraftParentId(targetFolder.id);
  };

  const openContextMenu = (e, folder, trail) => {
    e.preventDefault();
    e.stopPropagation();

    const menuWidth = 220;
    const menuHeight = 250;
    const x = Math.min(e.clientX, window.innerWidth - menuWidth - 12);
    const y = Math.min(e.clientY, window.innerHeight - menuHeight - 12);

    setContextMenu({
      x: Math.max(12, x),
      y: Math.max(12, y),
      folder,
      trail,
    });
  };

  const canGoBack = navState.index > 0;
  const canGoForward = navState.index < navState.entries.length - 1;
  const cutFolderId = clipboard?.mode === "cut" ? clipboard.folder?.id : null;

  return (
    <div className="relative flex h-[calc(100vh-7rem)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <ExplorerToolbar
        currentTrail={currentTrail}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        viewMode={viewMode}
        filterText={filterText}
        clipboard={clipboard}
        onClearClipboard={() => setClipboard(null)}
        onViewModeChange={setViewMode}
        onFilterChange={setFilterText}
        onBack={handleBack}
        onForward={handleForward}
        onUp={handleUp}
        onSelectBreadcrumb={(trail) => {
          setDraftParentId(null);
          navigateToTrail(trail);
        }}
        onNotice={setNotice}
        onError={setActionError}
      />

      {notice && (
        <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50 px-4 py-1.5 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="rounded p-0.5 text-blue-600 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900"
            aria-label="Dismiss notice"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <FolderTree
          activeFolderId={currentFolder?.id}
          cutFolderId={cutFolderId}
          expandedIds={expandedIds}
          onToggleExpand={handleToggleExpand}
          onSelectFolder={(trail) => {
            setDraftParentId(null);
            navigateToTrail(trail);
          }}
          onContextMenu={openContextMenu}
        />

        <FolderContent
          currentTrail={currentTrail}
          viewMode={viewMode}
          filterText={filterText}
          draftParentId={draftParentId}
          cutFolderId={cutFolderId}
          actionError={actionError}
          onOpenFolder={handleOpenFolder}
          onContextMenu={openContextMenu}
          onCancelDraft={() => setDraftParentId(null)}
          onDraftCreated={(name) => {
            setDraftParentId(null);
            setNotice(`Created folder "${name}".`);
          }}
        />
      </div>

      <ExplorerStatusBar currentTrail={currentTrail} filterText={filterText} />

      <FolderContextMenu
        contextMenu={contextMenu}
        clipboard={clipboard}
        currentFolderId={currentFolder?.id}
        onClose={() => setContextMenu(null)}
        onCreateFolder={startInlineFolderCreate}
        onSetClipboard={setClipboard}
        onDeletedCurrentFolder={() => {
          if (currentTrail.length > 1) {
            navigateToTrail(currentTrail.slice(0, -1));
          }
        }}
        onNotice={setNotice}
        onError={setActionError}
      />
    </div>
  );
}

export default Home;
