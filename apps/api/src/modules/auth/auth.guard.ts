import type { FastifyRequest } from "fastify";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { Errors } from "../../lib/errors.js";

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

export async function requireAuth(request: FastifyRequest): Promise<void> {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw Errors.unauthorized("Token de autenticacion requerido");
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw Errors.unauthorized("Token de autenticacion requerido");
  }

  let decoded: Partial<AuthJwtPayload>;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET) as Partial<AuthJwtPayload>;
  } catch {
    throw Errors.unauthorized("Token invalido o expirado");
  }

  if (!decoded.creatorId || !decoded.email) {
    throw Errors.unauthorized("Token invalido o expirado");
  }
  request.auth = { creatorId: decoded.creatorId, email: decoded.email };
}
