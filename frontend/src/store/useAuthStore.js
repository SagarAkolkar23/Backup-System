import { create } from "zustand";

const AUTH_STORAGE_KEY = "kumonole_auth";

function isTokenExpired(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (typeof payload.exp === "number") {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return false;
  }
}

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return { user: null, accessToken: null, isAuthenticated: false };
    }

    const parsed = JSON.parse(raw);
    if (!parsed?.accessToken || isTokenExpired(parsed.accessToken)) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return { user: null, accessToken: null, isAuthenticated: false };
    }

    return {
      user: parsed.user || null,
      accessToken: parsed.accessToken,
      isAuthenticated: true,
    };
  } catch {
    return { user: null, accessToken: null, isAuthenticated: false };
  }
}

const initialAuth = readStoredAuth();

const useAuthStore = create((set) => ({
  user: initialAuth.user,
  accessToken: initialAuth.accessToken,
  isAuthenticated: initialAuth.isAuthenticated,

  setAuth: ({ user, accessToken }) => {
    try {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ user, accessToken }),
      );
    } catch {
      // Ignore storage quota/privacy mode errors and keep in-memory state.
    }

    set({
      user,
      accessToken,
      isAuthenticated: true,
    });
  },

  logout: () => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }

    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });
  },
}));

export default useAuthStore;
