import { useMemo } from "react";
import useAuthStore from "../../../store/useAuthStore";
import { useFolderContents, useRootFolder } from "../service/folderService";

function ExplorerStatusBar({ currentTrail, filterText }) {
  const user = useAuthStore((state) => state.user);
  const { data: rootFolder } = useRootFolder(user?.id);

  const effectiveTrail =
    currentTrail.length > 0 ? currentTrail : rootFolder ? [rootFolder] : [];
  const currentFolder = effectiveTrail[effectiveTrail.length - 1] || null;

  const { data: contents } = useFolderContents(currentFolder?.id);

  const count = useMemo(() => {
    const folderList = contents?.folders || [];
    const fileList = contents?.files || [];
    if (!filterText.trim()) return folderList.length + fileList.length;
    const query = filterText.trim().toLowerCase();
    const matchingFolders = folderList.filter((folder) =>
      folder.name.toLowerCase().includes(query),
    ).length;
    const matchingFiles = fileList.filter((file) =>
      file.name.toLowerCase().includes(query),
    ).length;
    return matchingFolders + matchingFiles;
  }, [contents, filterText]);

  return (
    <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-1.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
      <span>
        {count} {count === 1 ? "item" : "items"}
      </span>
      <span className="truncate">
        {currentFolder ? currentFolder.name : "Kumonole Vault"}
      </span>
    </div>
  );
}

export default ExplorerStatusBar;
