import type { ErrorCode } from "@codi402/shared";

export interface AppErrorOptions {
  code: ErrorCode;
  statusCode: number;
  message: string;
  details?: unknown;
  cause?: unknown;
  isOperational?: boolean;
}

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(options: AppErrorOptions) {
    super(options.message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode;
    this.details = options.details;
    this.isOperational = options.isOperational ?? true;
  }
}

export class PeyProviderError extends AppError {
  public readonly upstreamStatus?: number;
  public readonly upstreamBody?: string;

  constructor(
    message = "No fue posible comunicarse con el proveedor CoDi (pey)",
    opts?: { upstreamStatus?: number; upstreamBody?: string; cause?: unknown },
  ) {
    super({
      code: "PEY_PROVIDER_ERROR",
      statusCode: 502,
      message,
      cause: opts?.cause,
      isOperational: true,
    });
    this.name = "PeyProviderError";
    this.upstreamStatus = opts?.upstreamStatus;
    this.upstreamBody = opts?.upstreamBody?.slice(0, 500);
  }
}

export const Errors = {
  validation(message = "Datos invalidos", details?: unknown) {
    return new AppError({
      code: "VALIDATION_ERROR",
      statusCode: 400,
      message,
      details,
    });
  },
  unauthorized(message = "No autorizado") {
    return new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      message,
    });
  },
  forbidden(message = "Acceso denegado") {
    return new AppError({
      code: "FORBIDDEN",
      statusCode: 403,
      message,
    });
  },
  notFound(message = "Recurso no encontrado") {
    return new AppError({
      code: "NOT_FOUND",
      statusCode: 404,
      message,
    });
  },
  conflict(message = "Conflicto con un recurso existente") {
    return new AppError({
      code: "CONFLICT",
      statusCode: 409,
      message,
    });
  },
  fileTooLarge(message = "El archivo supera el limite permitido") {
    return new AppError({
      code: "FILE_TOO_LARGE",
      statusCode: 413,
      message,
    });
  },
  internal(message = "Error interno del servidor", cause?: unknown) {
    return new AppError({
      code: "INTERNAL_ERROR",
      statusCode: 500,
      message,
      cause,
      isOperational: false,
    });
  },
} as const;
