import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import {
  API_ROUTES,
  LoginSchema,
  RegisterSchema,
  UpdateProfileSchema,
  type CreatorProfile,
} from "@codi402/shared";
import { prisma } from "../../lib/prisma.js";
import { Errors } from "../../lib/errors.js";
import { sendOk } from "../../lib/http.js";
import { createRateLimiter } from "../../lib/rate-limit.js";
import { requireAuth, signCreatorToken } from "./auth.guard.js";

export interface CreatorRecord {
  id: string;
  creatorName: string;
  email: string;
  passwordHash: string;
  clabe: string | null;
  createdAt: Date;
}

export interface CreatorRepository {
  findByEmail(email: string): Promise<CreatorRecord | null>;
  findById(id: string): Promise<CreatorRecord | null>;
  create(data: {
    creatorName: string;
    email: string;
    passwordHash: string;
    clabe: string | null;
  }): Promise<CreatorRecord>;
  updateById(
    id: string,
    data: { creatorName?: string; clabe?: string | null },
  ): Promise<CreatorRecord>;
}

export interface AuthRoutesDeps {
  creatorRepo?: CreatorRepository;
}

const defaultCreatorRepo: CreatorRepository = {
  findByEmail: (email) => prisma.creator.findUnique({ where: { email } }),
  findById: (id) => prisma.creator.findUnique({ where: { id } }),
  create: (data) => prisma.creator.create({ data }),
  updateById: (id, data) => prisma.creator.update({ where: { id }, data }),
};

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

export async function authRoutes(
  app: FastifyInstance,
  deps: AuthRoutesDeps = {},
) {
  const repo = deps.creatorRepo ?? defaultCreatorRepo;
  const registerRateLimit = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyPrefix: "auth-register",
  });

  app.post(
    API_ROUTES.auth.register,
    { preHandler: registerRateLimit },
    async (request, reply) => {
    const data = RegisterSchema.parse(request.body);

    const exists = await repo.findByEmail(data.email);
    if (exists) {
      throw Errors.conflict("El correo ya esta registrado");
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const creator = await repo.create({
      creatorName: data.creatorName,
      email: data.email,
      passwordHash,
      clabe: data.clabe ?? null,
    });

    const accessToken = signCreatorToken({
      creatorId: creator.id,
      email: creator.email,
    });

    return sendOk(reply, { accessToken, creator: toProfile(creator) }, 201);
  });

  app.post(API_ROUTES.auth.login, async (request, reply) => {
    const data = LoginSchema.parse(request.body);

    const creator = await repo.findByEmail(data.email);
    if (!creator) {
      throw Errors.unauthorized("Correo o contrasena incorrectos");
    }

    const valid = await bcrypt.compare(data.password, creator.passwordHash);
    if (!valid) {
      throw Errors.unauthorized("Correo o contrasena incorrectos");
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
      const creator = await repo.findById(request.auth!.creatorId);
      if (!creator) {
        throw Errors.notFound("Cuenta no encontrada");
      }
      return sendOk(reply, toProfile(creator));
    },
  );

  app.patch(
    API_ROUTES.auth.me,
    { preHandler: requireAuth },
    async (request, reply) => {
      const data = UpdateProfileSchema.parse(request.body);

      const existing = await repo.findById(request.auth!.creatorId);
      if (!existing) {
        throw Errors.notFound("Cuenta no encontrada");
      }

      const updated = await repo.updateById(existing.id, {
        ...(data.creatorName !== undefined
          ? { creatorName: data.creatorName }
          : {}),
        ...(data.clabe !== undefined ? { clabe: data.clabe } : {}),
      });

      return sendOk(reply, toProfile(updated));
    },
  );
}
