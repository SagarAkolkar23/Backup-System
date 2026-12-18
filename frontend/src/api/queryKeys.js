const queryKeys = {
  folders: {
    all: ["folders"],
    detail: (folderId) => ["folders", folderId],
    contents: (folderId) => ["folders", folderId, "contents"],
  },

  files: {
    all: ["files"],
    detail: (fileId) => ["files", fileId],
  },

  permissions: {
    all: ["permissions"],
    folder: (folderId) => ["permissions", folderId],
  },

  user: {
    profile: ["user", "profile"],
  },
};

export default queryKeys;
