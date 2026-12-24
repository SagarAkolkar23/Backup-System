import z from "zod";
import { MAX_FILE_SIZE } from "../../../constants/s3Configs.js";



export const initiateUploadSchema = z
  .object({
    folderId: z.string().uuid(),

    fileName: z
      .string()
      .trim()
      .min(1, "File name cannot be empty")
      .max(255, "File name cannot exceed 255 characters"),

    fileSize: z
      .number()
      .int()
      .safe()
      .positive("File size must be greater than zero")
      .max(MAX_FILE_SIZE, "Maximum file size is 5 TiB"),

    mimeType: z.string().trim().min(1).max(150).optional(),
  })
  .strict();

export const completeUploadSchema = z
  .object({
    uploadSessionId: z.string().uuid("Invalid upload session ID"),
  })
  .strict();

export const cancelUploadSchema = completeUploadSchema;

