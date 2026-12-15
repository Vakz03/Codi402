import type { FastifyError, FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { AppError, PeyProviderError } from "../lib/errors.js";
import { sendError } from "../lib/http.js";

interface PrismaKnownErrorLike {
  name?: string;
  code?: string;
  meta?: { target?: unknown };
}

function isPrismaKnownError(err: unknown): err is PrismaKnownErrorLike {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as PrismaKnownErrorLike).code === "string" &&
    ((err as PrismaKnownErrorLike).name === "PrismaClientKnownRequestError" ||
      /^P2\d{3}$/.test((err as PrismaKnownErrorLike).code!))
  );
}

export function registerErrorHandlers(app: FastifyInstance): void {
  app.setNotFoundHandler((request, reply) => {
    return sendError(
      reply,
      404,
      "NOT_FOUND",
      `Ruta no encontrada: ${request.method} ${request.url}`,
      undefined,
      request.id,
    );
  });

  app.setErrorHandler((err: FastifyError | Error, request, reply) => {
    const requestId = request.id;

    // 1. Errores de dominio controlados (AppError / PeyProviderError)
    if (err instanceof AppError) {
      if (err.statusCode >= 500) {
        request.log.error(
          {
            err,
            requestId,
            code: err.code,
            ...(err instanceof PeyProviderError
              ? {
                  upstreamStatus: err.upstreamStatus,
                  upstreamBody: err.upstreamBody,
                }
              : {}),
          },
          err.message,
        );
      } else {
        request.log.warn(
          { requestId, code: err.code, statusCode: err.statusCode },
          err.message,
        );
      }

      return sendError(
        reply,
        err.statusCode,
        err.code,
        err.message,
        err.details,
        requestId,
      );
    }

    // 2. Errores de validacion Zod
    if (err instanceof ZodError) {
      request.log.warn({ requestId, issues: err.issues.length }, "Validation error");
      return sendError(
        reply,
        400,
        "VALIDATION_ERROR",
        "Datos de entrada invalidos",
        err.flatten(),
        requestId,
      );
    }

    // 3. Errores conocidos de Prisma (condiciones de carrera / integridad)
    if (isPrismaKnownError(err)) {
      const prismaErr = err as PrismaKnownErrorLike;
      if (prismaErr.code === "P2002") {
        request.log.warn(
          { requestId, prismaCode: prismaErr.code, meta: prismaErr.meta },
          "Unique constraint conflict",
        );
        return sendError(
          reply,
          409,
          "CONFLICT",
          "Ya existe un registro con esos datos unicos",
          undefined,
          requestId,
        );
      }
      if (prismaErr.code === "P2025") {
        request.log.warn({ requestId, prismaCode: prismaErr.code }, "Record not found");
        return sendError(
          reply,
          404,
          "NOT_FOUND",
          "Registro no encontrado",
          undefined,
          requestId,
        );
      }
      if (prismaErr.code === "P2003") {
        request.log.warn(
          { requestId, prismaCode: prismaErr.code },
          "Foreign key constraint failed",
        );
        return sendError(
          reply,
          400,
          "VALIDATION_ERROR",
          "Referencia invalida en la solicitud",
          undefined,
          requestId,
        );
      }
    }

    // 4. Errores propios del parser HTTP de Fastify
    const fastifyCode = "code" in err ? err.code : undefined;
    if (fastifyCode === "FST_ERR_CTP_BODY_TOO_LARGE") {
      return sendError(
        reply,
        413,
        "FILE_TOO_LARGE",
        "El cuerpo de la solicitud supera el limite permitido",
        undefined,
        requestId,
      );
    }
    if (
      fastifyCode === "FST_ERR_CTP_INVALID_JSON_BODY" ||
      fastifyCode === "FST_ERR_CTP_EMPTY_JSON_BODY"
    ) {
      return sendError(
        reply,
        400,
        "VALIDATION_ERROR",
        "El cuerpo JSON de la solicitud es invalido",
        undefined,
        requestId,
      );
    }

    if (
      "statusCode" in err &&
      typeof err.statusCode === "number" &&
      err.statusCode >= 400 &&
      err.statusCode < 500
    ) {
      request.log.warn(
        { requestId, fastifyCode, statusCode: err.statusCode },
        err.message,
      );
      return sendError(
        reply,
        err.statusCode,
        err.statusCode === 404 ? "NOT_FOUND" : "VALIDATION_ERROR",
        err.message || "Solicitud invalida",
        undefined,
        requestId,
      );
    }

    // 5. Fallback seguro: nunca exponer stack traces ni detalles internos al cliente
    request.log.error({ err, requestId }, "Unhandled internal error");
    return sendError(
      reply,
      500,
      "INTERNAL_ERROR",
      "Error interno del servidor",
      undefined,
      requestId,
    );
  });
}
