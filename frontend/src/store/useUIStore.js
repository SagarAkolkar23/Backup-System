import { create } from "zustand";

const THEME_STORAGE_KEY = "kumonole_theme";

function applyThemeToDocument(theme) {
  if (typeof document === "undefined") return;
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch {
    // Ignore storage access errors.
  }
  return "light";
}

const initialTheme = readInitialTheme();
applyThemeToDocument(initialTheme);

const useUIStore = create((set) => ({
  // Theme
  theme: initialTheme,

  setTheme: (theme) => {
    const nextTheme = theme === "dark" ? "dark" : "light";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage access errors.
    }
    applyThemeToDocument(nextTheme);
    set({ theme: nextTheme });
  },

  toggleTheme: () =>
    set((state) => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch {
        // Ignore storage access errors.
      }
      applyThemeToDocument(nextTheme);
      return { theme: nextTheme };
    }),

  // Sidebar
  sidebarOpen: true,
  mobileSidebarOpen: false,

  toggleSidebar: () =>
    set((state) => ({
      sidebarOpen: !state.sidebarOpen,
    })),

  setSidebarOpen: (value) => set({ sidebarOpen: value }),

  toggleMobileSidebar: () =>
    set((state) => ({
      mobileSidebarOpen: !state.mobileSidebarOpen,
    })),

  closeMobileSidebar: () => set({ mobileSidebarOpen: false }),

  // Dropdowns
  profileMenuOpen: false,
  notificationOpen: false,

  toggleProfileMenu: () =>
    set((state) => ({
      profileMenuOpen: !state.profileMenuOpen,
      notificationOpen: false,
    })),

  toggleNotification: () =>
    set((state) => ({
      notificationOpen: !state.notificationOpen,
      profileMenuOpen: false,
    })),

  closeDropdowns: () =>
    set({
      profileMenuOpen: false,
      notificationOpen: false,
    }),

  // Search
  searchOpen: false,
  searchQuery: "",

  setSearchQuery: (query) => set({ searchQuery: query }),

  toggleSearch: () =>
    set((state) => ({
      searchOpen: !state.searchOpen,
      searchQuery: state.searchOpen ? "" : state.searchQuery,
    })),

  closeSearch: () =>
    set({
      searchOpen: false,
      searchQuery: "",
    }),

  // File view
  viewMode: "grid",

  setViewMode: (mode) => set({ viewMode: mode }),

  // File selection
  selectedFileIds: [],

  toggleFileSelection: (fileId) =>
    set((state) => ({
      selectedFileIds: state.selectedFileIds.includes(fileId)
        ? state.selectedFileIds.filter((id) => id !== fileId)
        : [...state.selectedFileIds, fileId],
    })),

  selectFiles: (fileIds) => set({ selectedFileIds: fileIds }),

  clearSelection: () => set({ selectedFileIds: [] }),

  // Modal management
  activeModal: null,
  modalData: null,

  openModal: (modal, data = null) =>
    set({
      activeModal: modal,
      modalData: data,
    }),

  closeModal: () =>
    set({
      activeModal: null,
      modalData: null,
    }),

  // Uploads queue
  uploads: [],
  uploadPanelOpen: false,

  setUploadPanelOpen: (open) => set({ uploadPanelOpen: open }),

  toggleUploadPanel: () =>
    set((state) => ({
      uploadPanelOpen: !state.uploadPanelOpen,
    })),

  addUpload: (upload) =>
    set((state) => ({
      uploads: [upload, ...state.uploads],
    })),

  updateUpload: (id, patch) =>
    set((state) => ({
      uploads: state.uploads.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    })),

  removeUpload: (id) =>
    set((state) => ({
      uploads: state.uploads.filter((item) => item.id !== id),
    })),

  clearFinishedUploads: () =>
    set((state) => ({
      uploads: state.uploads.filter(
        (item) =>
          item.status === "initiating" ||
          item.status === "uploading" ||
          item.status === "completing" ||
          item.status === "cancelling",
      ),
    })),
}));

export default useUIStore;
