import { z } from "zod";

const CLABE_WEIGHTS = [3, 7, 1] as const;

/**
 * Valida los 18 digitos y el digito verificador oficial de Banxico (modulo 10).
 */
export function isValidClabe(clabe: string): boolean {
  if (!/^\d{18}$/.test(clabe)) return false;

  let sum = 0;
  for (let i = 0; i < 17; i += 1) {
    const digit = Number(clabe[i]);
    const weight = CLABE_WEIGHTS[i % 3] ?? 1;
    sum += (digit * weight) % 10;
  }

  const expectedCheckDigit = (10 - (sum % 10)) % 10;
  return expectedCheckDigit === Number(clabe[17]);
}

export const ClabeSchema = z
  .string()
  .trim()
  .regex(/^\d{18}$/, "CLABE debe tener 18 digitos")
  .refine(isValidClabe, "Digito verificador de CLABE invalido");

/**
 * CLABE opcional e informativa en registro:
 * permite omitir el campo o enviar "", espacios o null sin error.
 */
const OptionalRegisterClabeSchema = z.preprocess((value) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}, ClabeSchema.optional());

/**
 * CLABE opcional en actualizacion de perfil (PATCH /api/v1/auth/me):
 * - undefined: no modifica el valor actual
 * - null / "" / espacios: elimina la CLABE guardada (null)
 * - string 18 digitos validos: guarda la nueva CLABE
 */
const NullableUpdateClabeSchema = z.preprocess((value) => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  return value;
}, ClabeSchema.nullable().optional());

export const RegisterSchema = z.object({
  creatorName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(72),
  clabe: OptionalRegisterClabeSchema,
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const UpdateProfileSchema = z
  .object({
    creatorName: z.string().trim().min(2).max(120).optional(),
    clabe: NullableUpdateClabeSchema,
  })
  .refine(
    (data) => data.creatorName !== undefined || data.clabe !== undefined,
    "Debes enviar al menos un campo para actualizar (creatorName o clabe)",
  );
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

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
