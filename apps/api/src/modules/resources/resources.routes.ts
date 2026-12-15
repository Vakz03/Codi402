import type { FastifyInstance } from "fastify";
import {
  API_ROUTES,
  CreateResourceSchema,
  MAX_FILE_BYTES,
  MAX_PREVIEW_IMAGE_BYTES,
  UpdateResourceSchema,
  type PublicResourcePreview,
  type Resource,
} from "@codi402/shared";
import { prisma } from "../../lib/prisma.js";
import { sendError, sendOk } from "../../lib/http.js";
import { requireAuth } from "../auth/auth.guard.js";
import { getRemainingUnlocks } from "./capacity.js";

function validatePayloadForType(data: {
  type: "ARTICLE" | "LINK" | "FILE" | "API_ENDPOINT";
  contentMarkdown?: string | null;
  targetUrl?: string | null;
  fileBase64?: string | null;
  fileName?: string | null;
}): string | null {
  if (data.type === "ARTICLE" && !data.contentMarkdown?.trim()) {
    return "Los recursos tipo ARTICLE requieren contentMarkdown";
  }
  if (data.type === "LINK" && !data.targetUrl?.trim()) {
    return "Los recursos tipo LINK requieren targetUrl";
  }
  if (data.type === "FILE" && (!data.fileBase64 || !data.fileName?.trim())) {
    return "Los recursos tipo FILE requieren fileBase64 y fileName";
  }
  return null;
}

function mapResource(row: {
  id: string;
  creatorId: string;
  slug: string;
  title: string;
  description: string | null;
  previewText: string | null;
  previewImageUrl: string | null;
  previewImageMimeType: string | null;
  type: "ARTICLE" | "LINK" | "FILE" | "API_ENDPOINT";
  accessMode: "ONE_TIME" | "TIME_PASS";
  passDurationHours: number;
  priceCents: number;
  maxUnlocks: number | null;
  active: boolean;
  fileName: string | null;
  fileMimeType: string | null;
  fileSizeBytes: number | null;
  unlockCount: number;
  totalRevenueCents: number;
  createdAt: Date;
  updatedAt: Date;
}): Resource {
  return {
    id: row.id,
    creatorId: row.creatorId,
    slug: row.slug,
    title: row.title,
    description: row.description,
    previewText: row.previewText,
    previewImageUrl: row.previewImageUrl,
    hasPreviewImage: Boolean(row.previewImageMimeType),
    type: row.type,
    accessMode: row.accessMode,
    passDurationHours: row.passDurationHours,
    priceCents: row.priceCents,
    currency: "MXN",
    maxUnlocks: row.maxUnlocks,
    active: row.active,
    fileName: row.fileName,
    fileMimeType: row.fileMimeType,
    fileSizeBytes: row.fileSizeBytes,
    unlockCount: row.unlockCount,
    totalRevenueCents: row.totalRevenueCents,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function resourcesRoutes(app: FastifyInstance) {
  app.get(
    API_ROUTES.resources.list,
    { preHandler: requireAuth },
    async (request, reply) => {
      const rows = await prisma.resource.findMany({
        where: { creatorId: request.auth!.creatorId },
        orderBy: { createdAt: "desc" },
      });
      return sendOk(reply, rows.map(mapResource));
    },
  );

  app.post(
    API_ROUTES.resources.create,
    { preHandler: requireAuth },
    async (request, reply) => {
      const parsed = CreateResourceSchema.safeParse(request.body);
      if (!parsed.success) {
        return sendError(
          reply,
          400,
          "VALIDATION_ERROR",
          "Datos de recurso invalidos",
          parsed.error.flatten(),
        );
      }

      const data = parsed.data;
      const payloadError = validatePayloadForType(data);
      if (payloadError) {
        return sendError(reply, 400, "VALIDATION_ERROR", payloadError);
      }

      const slugTaken = await prisma.resource.findUnique({
        where: { slug: data.slug },
      });
      if (slugTaken) {
        return sendError(reply, 409, "CONFLICT", "Ese slug ya esta en uso");
      }

      let fileBytes: Uint8Array<ArrayBuffer> | null = null;
      let fileSizeBytes: number | null = null;
      if (data.fileBase64) {
        fileBytes = Uint8Array.from(Buffer.from(data.fileBase64, "base64"));
        fileSizeBytes = fileBytes.byteLength;
        if (fileSizeBytes > MAX_FILE_BYTES) {
          return sendError(
            reply,
            413,
            "FILE_TOO_LARGE",
            "El archivo supera el limite de 5 MB",
          );
        }
      }

      let previewImageBytes: Uint8Array<ArrayBuffer> | null = null;
      let previewImageMimeType: string | null = null;
      if (data.previewImageBase64) {
        if (!data.previewImageMimeType) {
          return sendError(
            reply,
            400,
            "VALIDATION_ERROR",
            "Se requiere previewImageMimeType (PNG, JPG, WebP o GIF)",
          );
        }
        previewImageBytes = Uint8Array.from(
          Buffer.from(data.previewImageBase64, "base64"),
        );
        if (previewImageBytes.byteLength > MAX_PREVIEW_IMAGE_BYTES) {
          return sendError(
            reply,
            413,
            "FILE_TOO_LARGE",
            "La imagen de portada supera el limite de 2 MB",
          );
        }
        previewImageMimeType = data.previewImageMimeType;
      }

      const created = await prisma.resource.create({
        data: {
          creatorId: request.auth!.creatorId,
          slug: data.slug,
          title: data.title,
          description: data.description ?? null,
          previewText: data.previewText ?? null,
          previewImageUrl: data.previewImageUrl ?? null,
          previewImageMimeType,
          previewImageBytes,
          type: data.type,
          accessMode: data.accessMode,
          passDurationHours: data.passDurationHours,
          priceCents: data.priceCents,
          maxUnlocks: data.maxUnlocks ?? null,
          active: data.active,
          contentMarkdown: data.contentMarkdown ?? null,
          targetUrl: data.targetUrl ?? null,
          fileName: data.fileName ?? null,
          fileMimeType: data.fileMimeType ?? null,
          fileSizeBytes,
          fileBytes,
        },
      });

      return sendOk(reply, mapResource(created), 201);
    },
  );

  app.patch<{ Params: { id: string } }>(
    "/api/v1/resources/:id",
    { preHandler: requireAuth },
    async (request, reply) => {
      const parsed = UpdateResourceSchema.safeParse(request.body);
      if (!parsed.success) {
        return sendError(
          reply,
          400,
          "VALIDATION_ERROR",
          "Datos de actualizacion invalidos",
          parsed.error.flatten(),
        );
      }

      const existing = await prisma.resource.findFirst({
        where: {
          id: request.params.id,
          creatorId: request.auth!.creatorId,
        },
      });
      if (!existing) {
        return sendError(reply, 404, "NOT_FOUND", "Recurso no encontrado");
      }

      const data = parsed.data;
      let fileBytes: Uint8Array<ArrayBuffer> | undefined;
      let fileSizeBytes: number | undefined;
      if (data.fileBase64 !== undefined) {
        fileBytes = Uint8Array.from(Buffer.from(data.fileBase64, "base64"));
        fileSizeBytes = fileBytes.byteLength;
        if (fileSizeBytes > MAX_FILE_BYTES) {
          return sendError(
            reply,
            413,
            "FILE_TOO_LARGE",
            "El archivo supera el limite de 5 MB",
          );
        }
      }

      let previewImageUpdate:
        | {
            previewImageBytes: Uint8Array<ArrayBuffer> | null;
            previewImageMimeType: string | null;
          }
        | undefined;
      if (data.previewImageBase64 === null) {
        previewImageUpdate = {
          previewImageBytes: null,
          previewImageMimeType: null,
        };
      } else if (data.previewImageBase64) {
        if (!data.previewImageMimeType) {
          return sendError(
            reply,
            400,
            "VALIDATION_ERROR",
            "Se requiere previewImageMimeType (PNG, JPG, WebP o GIF)",
          );
        }
        const imgBytes = Uint8Array.from(
          Buffer.from(data.previewImageBase64, "base64"),
        );
        if (imgBytes.byteLength > MAX_PREVIEW_IMAGE_BYTES) {
          return sendError(
            reply,
            413,
            "FILE_TOO_LARGE",
            "La imagen de portada supera el limite de 2 MB",
          );
        }
        previewImageUpdate = {
          previewImageBytes: imgBytes,
          previewImageMimeType: data.previewImageMimeType,
        };
      }

      const updated = await prisma.resource.update({
        where: { id: existing.id },
        data: {
          title: data.title,
          description: data.description,
          previewText: data.previewText,
          previewImageUrl: data.previewImageUrl,
          type: data.type,
          accessMode: data.accessMode,
          passDurationHours: data.passDurationHours,
          priceCents: data.priceCents,
          maxUnlocks: data.maxUnlocks,
          active: data.active,
          contentMarkdown: data.contentMarkdown,
          targetUrl: data.targetUrl,
          fileName: data.fileName,
          fileMimeType: data.fileMimeType,
          ...(fileBytes !== undefined ? { fileBytes, fileSizeBytes } : {}),
          ...(previewImageUpdate ?? {}),
        },
      });

      return sendOk(reply, mapResource(updated));
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/api/v1/resources/:id",
    { preHandler: requireAuth },
    async (request, reply) => {
      const existing = await prisma.resource.findFirst({
        where: {
          id: request.params.id,
          creatorId: request.auth!.creatorId,
        },
      });
      if (!existing) {
        return sendError(reply, 404, "NOT_FOUND", "Recurso no encontrado");
      }

      await prisma.resource.delete({ where: { id: existing.id } });
      return sendOk(reply, { deleted: true, id: existing.id });
    },
  );

  // Vista previa publica (sin exponer contentMarkdown, targetUrl ni fileBytes)
  app.get<{ Params: { slug: string } }>(
    "/api/v1/public/resources/:slug",
    async (request, reply) => {
      const resource = await prisma.resource.findUnique({
        where: { slug: request.params.slug },
        include: { creator: true },
      });

      if (!resource || !resource.active) {
        return sendError(reply, 404, "NOT_FOUND", "Recurso no encontrado");
      }

      const remainingUnlocks = await getRemainingUnlocks({
        resourceId: resource.id,
        maxUnlocks: resource.maxUnlocks,
        unlockCount: resource.unlockCount,
      });

      const preview: PublicResourcePreview = {
        id: resource.id,
        slug: resource.slug,
        creatorName: resource.creator.creatorName,
        title: resource.title,
        description: resource.description,
        previewText: resource.previewText,
        previewImageUrl: resource.previewImageUrl,
        hasPreviewImage: Boolean(resource.previewImageMimeType),
        type: resource.type,
        accessMode: resource.accessMode,
        passDurationHours: resource.passDurationHours,
        priceCents: resource.priceCents,
        currency: "MXN",
        maxUnlocks: resource.maxUnlocks,
        remainingUnlocks,
        fileName: resource.fileName,
        fileSizeBytes: resource.fileSizeBytes,
      };

      return sendOk(reply, preview);
    },
  );

  // Portada publica de vista previa subida por el creador (PNG/JPG/WebP/GIF <= 2 MB)
  app.get<{ Params: { slug: string } }>(
    "/api/v1/public/resources/:slug/cover",
    async (request, reply) => {
      const resource = await prisma.resource.findUnique({
        where: { slug: request.params.slug },
        select: {
          active: true,
          previewImageMimeType: true,
          previewImageBytes: true,
        },
      });

      if (
        !resource ||
        !resource.active ||
        !resource.previewImageBytes ||
        !resource.previewImageMimeType
      ) {
        return sendError(reply, 404, "NOT_FOUND", "Portada no encontrada");
      }

      reply.header("content-type", resource.previewImageMimeType);
      reply.header("x-content-type-options", "nosniff");
      reply.header("cache-control", "public, max-age=300");
      return reply.code(200).send(Buffer.from(resource.previewImageBytes));
    },
  );
}
