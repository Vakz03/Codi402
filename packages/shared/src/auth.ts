import { z } from "zod";

export const RegisterSchema = z.object({
  creatorName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(72),
  clabe: z
    .string()
    .trim()
    .regex(/^\d{18}$/, "CLABE debe tener 18 digitos")
    .optional(),
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const CreatorProfileSchema = z.object({
  id: z.string(),
  creatorName: z.string(),
  email: z.string().email(),
  clabe: z.string().nullable(),
  createdAt: z.string().datetime(),
});
export type CreatorProfile = z.infer<typeof CreatorProfileSchema>;

export const AuthResponseSchema = z.object({
  accessToken: z.string(),
  creator: CreatorProfileSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;
