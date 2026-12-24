import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "../../../api/axiosInstance";
import queryKeys from "../../../api/queryKeys";

export async function getRootFolder() {
  const { data } = await axiosInstance.get("/folder");
  return data?.data?.[0] || null;
}

export async function initializeRootFolder(userId) {
  const { data } = await axiosInstance.post(`/folder/root/${userId}`);
  return data?.data || null;
}

export async function getFolderContents(parentId) {
  const { data } = await axiosInstance.get(`/folder/${parentId}`);
  return {
    folders: data?.data || [],
    files: data?.files || [],
  };
}

export async function getSubfolders(parentId) {
  const contents = await getFolderContents(parentId);
  return contents.folders;
}

export async function createFolder({ name, parentId }) {
  const { data } = await axiosInstance.post("/folder", { name, parentId });
  return data?.data || null;
}

export async function deleteFolder(folderId) {
  const { data } = await axiosInstance.delete(`/folder/${folderId}`);
  return data?.data || null;
}

export async function moveFolder({ folderId, targetParentId }) {
  const { data } = await axiosInstance.patch(`/folder/${folderId}/move`, {
    targetParentId,
  });
  return data?.data || null;
}

export async function copyFolder({ folderId, targetParentId }) {
  const { data } = await axiosInstance.post(`/folder/${folderId}/copy`, {
    targetParentId,
  });
  return data?.data || null;
}

export function useRootFolder(userId) {
  return useQuery({
    queryKey: queryKeys.folders.detail("root"),
    queryFn: async () => {
      let root = await getRootFolder();
      if (!root && userId) {
        root = await initializeRootFolder(userId);
      }
      return root;
    },
    staleTime: 0,
  });
}

export function useFolderContents(folderId, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.folders.contents(folderId),
    queryFn: () => getFolderContents(folderId),
    enabled: Boolean(folderId) && enabled,
    staleTime: 0,
  });
}

export function useSubfolders(folderId, { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.folders.contents(folderId),
    queryFn: () => getFolderContents(folderId),
    select: (res) => res.folders,
    enabled: Boolean(folderId) && enabled,
    staleTime: 0,
  });
}

export function useCreateFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createFolder,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.folders.contents(variables.parentId),
      });
    },
  });
}

export function useDeleteFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ folderId }) => deleteFolder(folderId),
    onSuccess: (_data, variables) => {
      if (variables.parentId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.folders.contents(variables.parentId),
        });
      }
    },
  });
}

export function useMoveFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ folderId, targetParentId }) =>
      moveFolder({ folderId, targetParentId }),
    onSuccess: (_data, variables) => {
      if (variables.sourceParentId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.folders.contents(variables.sourceParentId),
        });
      }
      queryClient.invalidateQueries({
        queryKey: queryKeys.folders.contents(variables.targetParentId),
      });
    },
  });
}

export function useCopyFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ folderId, targetParentId }) =>
      copyFolder({ folderId, targetParentId }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.folders.contents(variables.targetParentId),
      });
    },
  });
}
