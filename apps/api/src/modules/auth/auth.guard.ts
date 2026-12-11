import type { FastifyReply, FastifyRequest } from "fastify";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { sendError } from "../../lib/http.js";

export interface AuthJwtPayload {
  creatorId: string;
  email: string;
}

declare module "fastify" {
  interface FastifyRequest {
    auth?: AuthJwtPayload;
  }
}

export function signCreatorToken(payload: AuthJwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" });
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    sendError(reply, 401, "UNAUTHORIZED", "Token de autenticacion requerido");
    return;
  }

  const token = header.slice("Bearer ".length).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthJwtPayload;
    request.auth = { creatorId: decoded.creatorId, email: decoded.email };
  } catch {
    sendError(reply, 401, "UNAUTHORIZED", "Token invalido o expirado");
  }
}
