import { z } from "zod";
import { AccessModeSchema, ResourceTypeSchema } from "./enums.js";

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PREVIEW_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_PREVIEW_IMAGE_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

const OptionalPreviewImageUrlSchema = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === "string") {
      const trimmed = val.trim();
      return trimmed === "" ? null : trimmed;
    }
    return val;
  },
  z
    .string()
    .url("La imagen de portada debe ser una URL valida")
    .max(1000)
    .refine(
      (u) => u.startsWith("https://") || u.startsWith("http://"),
      "La imagen de portada debe iniciar con https:// o http://",
    )
    .nullable()
    .optional(),
);

export const CreateResourceSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,64}$/, "Slug solo acepta minusculas, numeros y guiones"),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(500).optional(),
  previewText: z.string().trim().max(1000).optional(),
  previewImageUrl: OptionalPreviewImageUrlSchema,
  previewImageMimeType: z.enum(ALLOWED_PREVIEW_IMAGE_MIMES).nullable().optional(),
  previewImageBase64: z.string().nullable().optional(),
  type: ResourceTypeSchema,
  accessMode: AccessModeSchema.default("ONE_TIME"),
  passDurationHours: z.number().int().min(1).max(720).default(24),
  priceCents: z.number().int().min(1).max(800000), // $0.01 a $8,000.00 MXN (limite CoDi)
  maxUnlocks: z.number().int().min(1).max(1000000).nullable().optional(),
  active: z.boolean().default(true),
  // Payload protegido segun el tipo
  contentMarkdown: z.string().max(100000).optional(),
  targetUrl: z.string().url().optional(),
  fileName: z.string().max(180).optional(),
  fileMimeType: z.string().max(120).optional(),
  fileBase64: z.string().optional(),
});
export type CreateResourceInput = z.infer<typeof CreateResourceSchema>;

export const UpdateResourceSchema = CreateResourceSchema.omit({ slug: true }).partial();
export type UpdateResourceInput = z.infer<typeof UpdateResourceSchema>;

export const ResourceSchema = z.object({
  id: z.string(),
  creatorId: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  previewText: z.string().nullable(),
  previewImageUrl: z.string().nullable(),
  hasPreviewImage: z.boolean().default(false),
  type: ResourceTypeSchema,
  accessMode: AccessModeSchema,
  passDurationHours: z.number().int(),
  priceCents: z.number().int(),
  currency: z.literal("MXN"),
  maxUnlocks: z.number().int().nullable(),
  active: z.boolean(),
  fileName: z.string().nullable(),
  fileMimeType: z.string().nullable(),
  fileSizeBytes: z.number().int().nullable(),
  unlockCount: z.number().int(),
  totalRevenueCents: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Resource = z.infer<typeof ResourceSchema>;

export const PublicResourcePreviewSchema = z.object({
  id: z.string(),
  slug: z.string(),
  creatorName: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  previewText: z.string().nullable(),
  previewImageUrl: z.string().nullable(),
  hasPreviewImage: z.boolean().default(false),
  type: ResourceTypeSchema,
  accessMode: AccessModeSchema,
  passDurationHours: z.number().int(),
  priceCents: z.number().int(),
  currency: z.literal("MXN"),
  maxUnlocks: z.number().int().nullable(),
  remainingUnlocks: z.number().int().nullable(),
  fileName: z.string().nullable(),
  fileSizeBytes: z.number().int().nullable(),
});
export type PublicResourcePreview = z.infer<typeof PublicResourcePreviewSchema>;
