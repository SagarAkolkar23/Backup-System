import { z } from "zod";

export const updateFolderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Folder name is required")
    .max(255, "Folder name cannot exceed 255 characters"),
});
