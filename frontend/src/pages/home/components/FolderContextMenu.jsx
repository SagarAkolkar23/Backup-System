import { useEffect, useRef, useState } from "react";
import {
  ClipboardPaste,
  Copy,
  FilePlus,
  FolderPlus,
  Scissors,
  Trash2,
} from "lucide-react";
import {
  useCopyFolder,
  useDeleteFolder,
  useMoveFolder,
} from "../service/folderService";
import { useUploadManager } from "../service/fileService";

function FolderContextMenu({
  contextMenu,
  clipboard,
  currentFolderId,
  onClose,
  onCreateFolder,
  onSetClipboard,
  onDeletedCurrentFolder,
  onNotice,
  onError,
}) {
  const menuRef = useRef(null);
  const fileInputRef = useRef(null);
  const [fileUploadTarget, setFileUploadTarget] = useState(null);

  const deleteMutation = useDeleteFolder();
  const moveMutation = useMoveFolder();
  const copyMutation = useCopyFolder();
  const { startUpload } = useUploadManager();

  const isBusy =
    deleteMutation.isPending ||
    moveMutation.isPending ||
    copyMutation.isPending;

  useEffect(() => {
    if (!contextMenu) return;

    const handleMouseDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [contextMenu, onClose]);

  const handleAddFile = () => {
    const target = contextMenu.folder;
    onClose();
    setFileUploadTarget(target);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileChosen = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    const target = fileUploadTarget;
    setFileUploadTarget(null);
    if (selectedFiles.length === 0 || !target) return;

    onError("");
    for (const file of selectedFiles) {
      startUpload({
        folderId: target.id,
        folderName: target.name,
        file,
      });
    }
  };

  const handleDelete = async () => {
    const target = contextMenu.folder;
    onClose();

    if (!target || target.parent_id === null) {
      onError("Root folder cannot be deleted.");
      return;
    }

    onError("");
    onNotice("");
    try {
      await deleteMutation.mutateAsync({
        folderId: target.id,
        parentId: target.parent_id,
      });

      if (clipboard?.folder?.id === target.id) {
        onSetClipboard(null);
      }

      if (currentFolderId === target.id) {
        onDeletedCurrentFolder();
      }

      onNotice(`Deleted folder "${target.name}".`);
    } catch (err) {
      onError(err.response?.data?.message || "Failed to delete folder.");
    }
  };

  const handleCopy = () => {
    const target = contextMenu.folder;
    onClose();

    if (!target || target.parent_id === null) {
      onError("Root folder cannot be copied.");
      return;
    }

    onError("");
    onSetClipboard({ mode: "copy", folder: target });
    onNotice(`Copied "${target.name}". Right-click a folder to paste.`);
  };

  const handleCut = () => {
    const target = contextMenu.folder;
    onClose();

    if (!target || target.parent_id === null) {
      onError("Root folder cannot be cut.");
      return;
    }

    onError("");
    onSetClipboard({ mode: "cut", folder: target });
    onNotice(`Cut "${target.name}". Right-click a folder to move it.`);
  };

  const handlePaste = async () => {
    const destination = contextMenu.folder;
    onClose();

    if (!clipboard?.folder || !destination) return;
    const source = clipboard.folder;
    const mode = clipboard.mode;

    onError("");
    onNotice("");
    try {
      if (mode === "cut") {
        await moveMutation.mutateAsync({
          folderId: source.id,
          sourceParentId: source.parent_id,
          targetParentId: destination.id,
        });
        onSetClipboard(null);
        onNotice(`Moved "${source.name}" into "${destination.name}".`);
      } else {
        await copyMutation.mutateAsync({
          folderId: source.id,
          targetParentId: destination.id,
        });
        onNotice(`Copied "${source.name}" into "${destination.name}".`);
      }
    } catch (err) {
      onError(err.response?.data?.message || `Failed to ${mode} folder.`);
    }
  };

  const isTargetRoot = contextMenu?.folder?.parent_id === null;
  const canPasteIntoContext =
    Boolean(clipboard?.folder) &&
    Boolean(contextMenu?.folder) &&
    clipboard.folder.id !== contextMenu.folder.id;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileChosen}
        className="hidden"
      />

      {contextMenu && (
        <div
          ref={menuRef}
          role="menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          className="fixed z-50 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40"
        >
          <div className="border-b border-slate-100 px-2.5 py-1.5 dark:border-slate-800">
            <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
              {contextMenu.folder.name}
            </p>
          </div>

          <div className="py-1">
            <button
              type="button"
              role="menuitem"
              disabled={isBusy}
              onClick={() =>
                onCreateFolder(contextMenu.folder, contextMenu.trail)
              }
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-300"
            >
              <FolderPlus
                size={15}
                className="text-blue-600 dark:text-blue-400"
              />
              <span>Create folder</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={isBusy}
              onClick={handleAddFile}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-300"
            >
              <FilePlus
                size={15}
                className="text-slate-500 dark:text-slate-400"
              />
              <span>Add file</span>
            </button>

            {canPasteIntoContext && (
              <button
                type="button"
                role="menuitem"
                disabled={isBusy}
                onClick={handlePaste}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-slate-800"
              >
                <ClipboardPaste size={15} />
                <span className="truncate">
                  Paste &ldquo;{clipboard.folder.name}&rdquo;
                </span>
              </button>
            )}
          </div>

          <div className="my-0.5 border-t border-slate-100 dark:border-slate-800" />

          <div className="py-1">
            <button
              type="button"
              role="menuitem"
              disabled={isTargetRoot || isBusy}
              onClick={handleCopy}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Copy size={15} className="text-slate-500 dark:text-slate-400" />
              <span>Copy folder</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={isTargetRoot || isBusy}
              onClick={handleCut}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Scissors
                size={15}
                className="text-slate-500 dark:text-slate-400"
              />
              <span>Cut folder</span>
            </button>
          </div>

          <div className="my-0.5 border-t border-slate-100 dark:border-slate-800" />

          <div className="pt-1">
            <button
              type="button"
              role="menuitem"
              disabled={isTargetRoot || isBusy}
              onClick={handleDelete}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-950/50"
            >
              <Trash2 size={15} />
              <span>Delete folder</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default FolderContextMenu;
