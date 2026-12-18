import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAuthStore from "../../../store/useAuthStore";
import axiosInstance from "../../../api/axiosInstance";

export function useLogin() {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await axiosInstance.post("/auth/login", payload);

      return data;
    },

    onSuccess: (data) => {
      setAuth({
        user: data.user,
        accessToken: data.accessToken,
      });
    },
  });
}

export function useSignup() {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await axiosInstance.post(
        "/auth/register",
        payload
      );

      return data;
    },

    onSuccess: (data) => {
      setAuth({
        user: data.user,
        accessToken: data.accessToken,
      });
    },
  });
}

export function useLogout() {
  const logout = useAuthStore((state) => state.logout);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await axiosInstance.post("/auth/logout");
    },

    onSettled: () => {
      logout();
      queryClient.clear();
    },
  });
}
