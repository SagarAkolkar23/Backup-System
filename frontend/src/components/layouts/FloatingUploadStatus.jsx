import { useEffect, useMemo, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  UploadCloud,
  X,
} from "lucide-react";
import useUIStore from "../../store/useUIStore";
import { useUploadManager } from "../../pages/home/service/fileService";

const ACTIVE_STATUSES = new Set([
  "initiating",
  "uploading",
  "completing",
  "cancelling",
]);

function formatBytes(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return "0 B";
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

function getStatusLabel(item) {
  switch (item.status) {
    case "initiating":
      return "Starting...";
    case "uploading":
      return `Uploading · ${item.percent}%`;
    case "completing":
      return "Finalizing...";
    case "cancelling":
      return "Cancelling...";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "error":
      return item.error || "Upload failed";
    default:
      return "";
  }
}

function FloatingUploadStatus() {
  const uploads = useUIStore((state) => state.uploads);
  const open = useUIStore((state) => state.uploadPanelOpen);
  const toggleUploadPanel = useUIStore((state) => state.toggleUploadPanel);
  const setUploadPanelOpen = useUIStore((state) => state.setUploadPanelOpen);
  const removeUpload = useUIStore((state) => state.removeUpload);
  const clearFinishedUploads = useUIStore((state) => state.clearFinishedUploads);

  const { cancelUpload } = useUploadManager();
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setUploadPanelOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setUploadPanelOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, setUploadPanelOpen]);

  const activeUploads = useMemo(
    () => uploads.filter((item) => ACTIVE_STATUSES.has(item.status)),
    [uploads],
  );

  const finishedCount = uploads.length - activeUploads.length;

  const overallPercent = useMemo(() => {
    if (activeUploads.length === 0) return 0;
    const totalBytes = activeUploads.reduce(
      (sum, item) => sum + (item.fileSize || 0),
      0,
    );
    if (totalBytes <= 0) return 0;
    const loadedBytes = activeUploads.reduce(
      (sum, item) => sum + (item.loadedBytes || 0),
      0,
    );
    return Math.min(100, Math.round((loadedBytes / totalBytes) * 100));
  }, [activeUploads]);

  const isUploading = activeUploads.length > 0;
  const hasErrors = uploads.some((item) => item.status === "error");
  const allCompleted =
    uploads.length > 0 && !isUploading && !hasErrors &&
    uploads.some((item) => item.status === "completed");

  // SVG progress ring geometry (radius 20 around 48x48 button)
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (overallPercent / 100) * circumference;

  return (
    <div ref={containerRef} className="relative">
      {open && (
        <section
          aria-label="File uploads"
          className="absolute bottom-16 right-0 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 sm:w-96 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Uploads
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isUploading
                  ? `${activeUploads.length} uploading · ${overallPercent}%`
                  : uploads.length > 0
                    ? `${uploads.length} ${uploads.length === 1 ? "file" : "files"}`
                    : "No active uploads"}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {finishedCount > 0 && (
                <button
                  type="button"
                  onClick={clearFinishedUploads}
                  className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setUploadPanelOpen(false)}
                aria-label="Close uploads panel"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {uploads.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <UploadCloud
                  size={28}
                  className="mx-auto mb-2 text-slate-300 dark:text-slate-600"
                />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  No files are currently being uploaded.
                </p>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Right-click a folder and choose Add file to upload to S3.
                </p>
              </div>
            ) : (
              uploads.map((item) => {
                const isItemActive = ACTIVE_STATUSES.has(item.status);
                const isCancelling = item.status === "cancelling";

                return (
                  <div key={item.id} className="space-y-2 px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                          {item.status === "completed" ? (
                            <CheckCircle2
                              size={15}
                              className="text-emerald-600 dark:text-emerald-400"
                            />
                          ) : item.status === "error" ? (
                            <AlertCircle
                              size={15}
                              className="text-red-600 dark:text-red-400"
                            />
                          ) : (
                            <FileText size={15} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {item.fileName}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            in {item.folderName || "Folder"} ·{" "}
                            {isItemActive
                              ? `${formatBytes(item.loadedBytes)} / ${formatBytes(item.fileSize)}`
                              : formatBytes(item.fileSize)}
                          </p>
                        </div>
                      </div>

                      {isItemActive ? (
                        <button
                          type="button"
                          disabled={isCancelling}
                          onClick={() => cancelUpload(item.id)}
                          title="Cancel upload"
                          aria-label={`Cancel upload for ${item.fileName}`}
                          className="shrink-0 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/50"
                        >
                          {isCancelling ? "Cancelling" : "Cancel"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => removeUpload(item.id)}
                          aria-label={`Remove ${item.fileName} from list`}
                          className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            item.status === "completed"
                              ? "bg-emerald-500"
                              : item.status === "error"
                                ? "bg-red-500"
                                : item.status === "cancelled" ||
                                    item.status === "cancelling"
                                  ? "bg-slate-400"
                                  : "bg-blue-600"
                          }`}
                          style={{
                            width: `${
                              item.status === "completed"
                                ? 100
                                : Math.max(4, item.percent || 0)
                            }%`,
                          }}
                        />
                      </div>

                      <p
                        className={`text-[11px] ${
                          item.status === "error"
                            ? "text-red-600 dark:text-red-400"
                            : item.status === "completed"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {getStatusLabel(item)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={toggleUploadPanel}
        aria-expanded={open}
        aria-label="Toggle upload status"
        title={
          isUploading
            ? `Uploading ${activeUploads.length} file(s) (${overallPercent}%)`
            : "Upload status"
        }
        className={`relative flex h-12 w-12 items-center justify-center rounded-full border shadow-lg transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
          isUploading
            ? "border-blue-200 bg-white text-blue-600 shadow-blue-600/15 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-slate-800"
            : allCompleted
              ? "border-emerald-200 bg-white text-emerald-600 shadow-slate-900/10 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-400 dark:hover:bg-slate-800"
              : "border-slate-200 bg-white text-slate-600 shadow-slate-900/10 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        }`}
      >
        {isUploading && (
          <svg
            className="pointer-events-none absolute inset-0 h-12 w-12 -rotate-90"
            viewBox="0 0 48 48"
          >
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.15"
              strokeWidth="3"
            />
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
        )}

        <UploadCloud size={20} />

        {isUploading && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white shadow">
            {activeUploads.length}
          </span>
        )}
      </button>
    </div>
  );
}

export default FloatingUploadStatus;
