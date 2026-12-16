import { z } from "zod";

export const generatePartUrlsSchema = z
  .object({
    uploadSessionId: z.string().uuid(),

    partNumbers: z
      .array(z.number().int().min(1, "Part number must be at least 1"))
      .min(1, "At least one part number is required")
      .max(20, "Maximum 20 part URLs can be requested at once")
      .refine(
        (parts) => new Set(parts).size === parts.length,
        "Duplicate part numbers are not allowed",
      ),
  })
  .strict();
