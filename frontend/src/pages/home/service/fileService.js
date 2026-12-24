import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "../../../api/axiosInstance";
import queryKeys from "../../../api/queryKeys";
import useUIStore from "../../../store/useUIStore";

const PART_URL_BATCH_SIZE = 20;

export async function getFilesInFolder(folderId) {
  const { data } = await axiosInstance.get(`/file/folder/${folderId}`);
  return data?.data || [];
}

export async function getFileDownloadUrl(itemId) {
  const { data } = await axiosInstance.get(`/file/${itemId}/download-url`);
  return data?.data || null;
}

export async function cancelUploadSession(uploadSessionId) {
  const { data } = await axiosInstance.post("/file/multipart/cancel", {
    uploadSessionId,
  });
  return data?.data || null;
}

export async function uploadFileToS3({
  folderId,
  file,
  signal,
  onSessionCreated,
  onStageChange,
  onProgress,
}) {
  if (!file || file.size <= 0) {
    throw new Error("File must be larger than 0 bytes.");
  }

  onStageChange?.("initiating");
  const initiateRes = await axiosInstance.post(
    "/file/multipart/initiate",
    {
      folderId,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || "application/octet-stream",
    },
    { signal },
  );

  const session = initiateRes.data?.data;
  if (!session?.uploadSessionId) {
    throw new Error("Failed to initiate upload session.");
  }

  const { uploadSessionId, partSize, totalParts } = session;
  onSessionCreated?.(uploadSessionId);

  if (signal?.aborted) {
    await cancelUploadSession(uploadSessionId).catch(() => {});
    throw new axios.Cancel("Upload cancelled");
  }

  onStageChange?.("uploading");
  let uploadedBytes = 0;

  for (
    let startPart = 1;
    startPart <= totalParts;
    startPart += PART_URL_BATCH_SIZE
  ) {
    if (signal?.aborted) {
      throw new axios.Cancel("Upload cancelled");
    }

    const endPart = Math.min(startPart + PART_URL_BATCH_SIZE - 1, totalParts);
    const partNumbers = [];
    for (let p = startPart; p <= endPart; p += 1) {
      partNumbers.push(p);
    }

    const urlsRes = await axiosInstance.post(
      "/file/multipart/parts",
      {
        uploadSessionId,
        partNumbers,
      },
      { signal },
    );

    const signedParts = urlsRes.data?.data?.parts || [];

    for (const part of signedParts) {
      if (signal?.aborted) {
        throw new axios.Cancel("Upload cancelled");
      }

      const startByte = (part.partNumber - 1) * partSize;
      const endByte = Math.min(startByte + partSize, file.size);
      const chunk = file.slice(startByte, endByte);

      await axios.put(part.url, chunk, {
        signal,
        onUploadProgress: (progressEvent) => {
          if (onProgress) {
            const currentLoaded = uploadedBytes + (progressEvent.loaded || 0);
            const percent = Math.min(
              100,
              Math.round((currentLoaded / file.size) * 100),
            );
            onProgress({
              loaded: currentLoaded,
              total: file.size,
              percent,
            });
          }
        },
      });

      uploadedBytes += chunk.size;
      if (onProgress) {
        onProgress({
          loaded: uploadedBytes,
          total: file.size,
          percent: Math.min(100, Math.round((uploadedBytes / file.size) * 100)),
        });
      }
    }
  }

  if (signal?.aborted) {
    throw new axios.Cancel("Upload cancelled");
  }

  onStageChange?.("completing");
  const completeRes = await axiosInstance.post(
    "/file/multipart/complete",
    { uploadSessionId },
    { signal },
  );

  return completeRes.data?.data;
}

export function useFolderFiles(folderId) {
  return useQuery({
    queryKey: [...queryKeys.folders.contents(folderId), "files"],
    queryFn: () => getFilesInFolder(folderId),
    enabled: Boolean(folderId),
    staleTime: 0,
  });
}

export function useUploadFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadFileToS3,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.folders.contents(variables.folderId),
      });
    },
  });
}

export function useUploadManager() {
  const queryClient = useQueryClient();

  const startUpload = async ({ folderId, folderName, file }) => {
    const { addUpload, updateUpload, setUploadPanelOpen } =
      useUIStore.getState();

    const uploadId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const abortController = new AbortController();

    addUpload({
      id: uploadId,
      uploadSessionId: null,
      folderId,
      folderName,
      fileName: file.name,
      fileSize: file.size,
      loadedBytes: 0,
      percent: 0,
      status: "initiating",
      error: "",
      abortController,
    });

    setUploadPanelOpen(true);

    try {
      await uploadFileToS3({
        folderId,
        file,
        signal: abortController.signal,
        onSessionCreated: (uploadSessionId) => {
          updateUpload(uploadId, { uploadSessionId });
        },
        onStageChange: (status) => {
          const current = useUIStore
            .getState()
            .uploads.find((u) => u.id === uploadId);
          if (
            current &&
            current.status !== "cancelling" &&
            current.status !== "cancelled"
          ) {
            updateUpload(uploadId, { status });
          }
        },
        onProgress: ({ loaded, percent }) => {
          const current = useUIStore
            .getState()
            .uploads.find((u) => u.id === uploadId);
          if (
            current &&
            current.status !== "cancelling" &&
            current.status !== "cancelled"
          ) {
            updateUpload(uploadId, { loadedBytes: loaded, percent });
          }
        },
      });

      updateUpload(uploadId, {
        status: "completed",
        percent: 100,
        loadedBytes: file.size,
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.folders.contents(folderId),
      });
    } catch (err) {
      const current = useUIStore
        .getState()
        .uploads.find((u) => u.id === uploadId);
      const isCancelled =
        axios.isCancel(err) ||
        err?.name === "CanceledError" ||
        err?.code === "ERR_CANCELED" ||
        current?.status === "cancelling" ||
        current?.status === "cancelled";

      if (isCancelled) {
        updateUpload(uploadId, { status: "cancelled", error: "" });
      } else {
        updateUpload(uploadId, {
          status: "error",
          error:
            err?.response?.data?.message ||
            err?.message ||
            "Upload failed.",
        });
      }
    }
  };

  const cancelUpload = async (uploadId) => {
    const { uploads, updateUpload } = useUIStore.getState();
    const target = uploads.find((u) => u.id === uploadId);
    if (!target) return;

    updateUpload(uploadId, { status: "cancelling", error: "" });
    target.abortController?.abort();

    if (target.uploadSessionId) {
      try {
        await cancelUploadSession(target.uploadSessionId);
      } catch (err) {
        // Keep cancelled locally even if session was not yet finalized or already aborted.
        console.warn("Cancel upload request warning:", err);
      }
    }

    updateUpload(uploadId, { status: "cancelled", error: "" });
    if (target.folderId) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.folders.contents(target.folderId),
      });
    }
  };

  return { startUpload, cancelUpload };
}

export function useDownloadFile() {
  return useMutation({
    mutationFn: getFileDownloadUrl,
  });
}
