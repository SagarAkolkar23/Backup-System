import z from "zod";

const registerValidation = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name cannot exceed 100 characters"),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(255, "Email cannot exceed 255 characters"),

    password: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 1024,
        "Password is too long",
      ),
  })
  .strict();

  export default registerValidation