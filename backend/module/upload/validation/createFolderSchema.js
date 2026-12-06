import { z } from "zod";

export const createFolderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Folder name is required")
    .max(255, "Folder name cannot exceed 255 characters"),

  parentId: z.string().uuid("Invalid parent folder ID"),
});
