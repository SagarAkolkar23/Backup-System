import z from "zod";

const loginValidation = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(255, "Email cannot exceed 255 characters"),

    password: z
      .string()
      .min(1, "Password is required")
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 1024,
        "Password is too long",
      ),
  })
  .strict();

export default loginValidation;
