import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import {
  API_ROUTES,
  LoginSchema,
  RegisterSchema,
  type CreatorProfile,
} from "@codi402/shared";
import { prisma } from "../../lib/prisma.js";
import { sendError, sendOk } from "../../lib/http.js";
import { requireAuth, signCreatorToken } from "./auth.guard.js";

function toProfile(row: {
  id: string;
  creatorName: string;
  email: string;
  clabe: string | null;
  createdAt: Date;
}): CreatorProfile {
  return {
    id: row.id,
    creatorName: row.creatorName,
    email: row.email,
    clabe: row.clabe,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function authRoutes(app: FastifyInstance) {
  app.post(API_ROUTES.auth.register, async (request, reply) => {
    const parsed = RegisterSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        reply,
        400,
        "VALIDATION_ERROR",
        "Datos de registro invalidos",
        parsed.error.flatten(),
      );
    }

    const exists = await prisma.creator.findUnique({
      where: { email: parsed.data.email },
    });
    if (exists) {
      return sendError(reply, 409, "CONFLICT", "El correo ya esta registrado");
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const creator = await prisma.creator.create({
      data: {
        creatorName: parsed.data.creatorName,
        email: parsed.data.email,
        passwordHash,
        clabe: parsed.data.clabe ?? null,
      },
    });

    const accessToken = signCreatorToken({
      creatorId: creator.id,
      email: creator.email,
    });

    return sendOk(reply, { accessToken, creator: toProfile(creator) }, 201);
  });

  app.post(API_ROUTES.auth.login, async (request, reply) => {
    const parsed = LoginSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(
        reply,
        400,
        "VALIDATION_ERROR",
        "Credenciales invalidas",
        parsed.error.flatten(),
      );
    }

    const creator = await prisma.creator.findUnique({
      where: { email: parsed.data.email },
    });
    if (!creator) {
      return sendError(reply, 401, "UNAUTHORIZED", "Correo o contrasena incorrectos");
    }

    const valid = await bcrypt.compare(parsed.data.password, creator.passwordHash);
    if (!valid) {
      return sendError(reply, 401, "UNAUTHORIZED", "Correo o contrasena incorrectos");
    }

    const accessToken = signCreatorToken({
      creatorId: creator.id,
      email: creator.email,
    });

    return sendOk(reply, { accessToken, creator: toProfile(creator) });
  });

  app.get(
    API_ROUTES.auth.me,
    { preHandler: requireAuth },
    async (request, reply) => {
      const creator = await prisma.creator.findUnique({
        where: { id: request.auth!.creatorId },
      });
      if (!creator) {
        return sendError(reply, 404, "NOT_FOUND", "Cuenta no encontrada");
      }
      return sendOk(reply, toProfile(creator));
    },
  );
}
