import type { FastifyReply } from "fastify";
import type { ErrorCode } from "@codi402/shared";

export function sendOk<T>(reply: FastifyReply, data: T, statusCode = 200) {
  return reply.code(statusCode).send({
    ok: true,
    data,
  });
}

export function sendError(
  reply: FastifyReply,
  statusCode: number,
  code: ErrorCode,
  message: string,
  details?: unknown,
  requestId?: string,
) {
  return reply.code(statusCode).send({
    ok: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      ...(requestId ? { requestId } : {}),
    },
  });
}
