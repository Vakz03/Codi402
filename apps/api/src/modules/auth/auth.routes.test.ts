import test, { describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { isValidClabe } from "@codi402/shared";
import type { CreatorRecord, CreatorRepository } from "./auth.routes.js";

// Garantiza que env.ts no falle si el entorno local aun no tiene .env
process.env.DATABASE_URL ??= "postgresql://codi402:test@localhost:5432/codi402_test";
process.env.JWT_SECRET ??= "test-jwt-secret-codi402-minimum-32-chars";
process.env.PROOF_SIGNING_SECRET ??= "test-proof-secret-codi402-minimum-32-chars";

const VALID_CLABE = "032180000118359719";
const INVALID_CHECKSUM_CLABE = "032180000118359710";

function createInMemoryRepo(): CreatorRepository & {
  records: Map<string, CreatorRecord>;
  simulateP2002OnCreate: boolean;
} {
  const records = new Map<string, CreatorRecord>();
  let seq = 1;

  const repo = {
    records,
    simulateP2002OnCreate: false,
    async findByEmail(email: string) {
      for (const r of records.values()) {
        if (r.email === email) return r;
      }
      return null;
    },
    async findById(id: string) {
      return records.get(id) ?? null;
    },
    async create(data: {
      creatorName: string;
      email: string;
      passwordHash: string;
      clabe: string | null;
    }) {
      if (repo.simulateP2002OnCreate) {
        const err = Object.assign(new Error("Unique constraint failed"), {
          name: "PrismaClientKnownRequestError",
          code: "P2002",
          meta: { target: ["email"] },
        });
        throw err;
      }
      const record: CreatorRecord = {
        id: `crt_${seq++}`,
        creatorName: data.creatorName,
        email: data.email,
        passwordHash: data.passwordHash,
        clabe: data.clabe,
        createdAt: new Date(),
      };
      records.set(record.id, record);
      return record;
    },
    async updateById(
      id: string,
      data: { creatorName?: string; clabe?: string | null },
    ) {
      const current = records.get(id);
      if (!current) {
        throw Object.assign(new Error("Record not found"), {
          name: "PrismaClientKnownRequestError",
          code: "P2025",
        });
      }
      const updated: CreatorRecord = {
        ...current,
        ...(data.creatorName !== undefined
          ? { creatorName: data.creatorName }
          : {}),
        ...(data.clabe !== undefined ? { clabe: data.clabe } : {}),
      };
      records.set(id, updated);
      return updated;
    },
  };

  return repo;
}

describe("CLABE Banxico validator", () => {
  test("acepta una CLABE valida de 18 digitos con digito verificador correcto", () => {
    assert.equal(isValidClabe(VALID_CLABE), true);
  });

  test("rechaza CLABE con digito verificador incorrecto o longitud invalida", () => {
    assert.equal(isValidClabe(INVALID_CHECKSUM_CLABE), false);
    assert.equal(isValidClabe("12345"), false);
    assert.equal(isValidClabe("03218000011835971A"), false);
  });
});

describe("Auth endpoints (/register, /login, /me) + Error Handler", () => {
  let repo: ReturnType<typeof createInMemoryRepo>;

  beforeEach(() => {
    repo = createInMemoryRepo();
  });

  async function makeTestApp() {
    const { buildApp } = await import("../../app.js");
    return buildApp({ logger: false, authDeps: { creatorRepo: repo } });
  }

  test("POST /api/v1/auth/register permite omitir CLABE y enviar '' o null", async () => {
    const app = await makeTestApp();
    try {
      const payloads = [
        { creatorName: "Ana Uno", email: "ana1@example.com", password: "Password123!" },
        { creatorName: "Ana Dos", email: "ana2@example.com", password: "Password123!", clabe: "" },
        { creatorName: "Ana Tres", email: "ana3@example.com", password: "Password123!", clabe: "   " },
        { creatorName: "Ana Cuatro", email: "ana4@example.com", password: "Password123!", clabe: null },
      ];

      for (const payload of payloads) {
        const res = await app.inject({
          method: "POST",
          url: "/api/v1/auth/register",
          payload,
        });
        assert.equal(res.statusCode, 201);
        const body = res.json();
        assert.equal(body.ok, true);
        assert.equal(body.data.creator.clabe, null);
        assert.ok(typeof body.data.accessToken === "string");
      }
    } finally {
      await app.close();
    }
  });

  test("POST /api/v1/auth/register acepta CLABE valida y rechaza digito verificador invalido", async () => {
    const app = await makeTestApp();
    try {
      const okRes = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        payload: {
          creatorName: "Studio MX",
          email: "studio@example.com",
          password: "Password123!",
          clabe: VALID_CLABE,
        },
      });
      assert.equal(okRes.statusCode, 201);
      assert.equal(okRes.json().data.creator.clabe, VALID_CLABE);

      const badRes = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        payload: {
          creatorName: "Studio Bad",
          email: "badclabe@example.com",
          password: "Password123!",
          clabe: INVALID_CHECKSUM_CLABE,
        },
      });
      assert.equal(badRes.statusCode, 400);
      const badBody = badRes.json();
      assert.equal(badBody.ok, false);
      assert.equal(badBody.error.code, "VALIDATION_ERROR");
      assert.ok(badBody.error.requestId);
    } finally {
      await app.close();
    }
  });

  test("POST /api/v1/auth/register devuelve 409 CONFLICT en correo duplicado y en carrera P2002", async () => {
    const app = await makeTestApp();
    try {
      const first = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        payload: {
          creatorName: "Creator One",
          email: "dup@example.com",
          password: "Password123!",
        },
      });
      assert.equal(first.statusCode, 201);

      const dup = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        payload: {
          creatorName: "Creator Two",
          email: "DUP@example.com",
          password: "Password123!",
        },
      });
      assert.equal(dup.statusCode, 409);
      assert.equal(dup.json().error.code, "CONFLICT");

      // Simula condicion de carrera Prisma P2002
      repo.simulateP2002OnCreate = true;
      const race = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        payload: {
          creatorName: "Race User",
          email: "race@example.com",
          password: "Password123!",
        },
      });
      assert.equal(race.statusCode, 409);
      assert.equal(race.json().error.code, "CONFLICT");
    } finally {
      await app.close();
    }
  });

  test("POST /api/v1/auth/login valida credenciales y rechaza password incorrecto", async () => {
    const app = await makeTestApp();
    try {
      await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        payload: {
          creatorName: "Login User",
          email: "login@example.com",
          password: "Password123!",
        },
      });

      const ok = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { email: "LOGIN@example.com", password: "Password123!" },
      });
      assert.equal(ok.statusCode, 200);
      assert.equal(ok.json().ok, true);
      assert.ok(ok.json().data.accessToken);

      const badPass = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { email: "login@example.com", password: "WrongPassword" },
      });
      assert.equal(badPass.statusCode, 401);
      assert.equal(badPass.json().error.code, "UNAUTHORIZED");
    } finally {
      await app.close();
    }
  });

  test("GET & PATCH /api/v1/auth/me requieren Bearer y permiten configurar/limpiar CLABE opcional", async () => {
    const app = await makeTestApp();
    try {
      const unauth = await app.inject({ method: "GET", url: "/api/v1/auth/me" });
      assert.equal(unauth.statusCode, 401);
      assert.equal(unauth.json().error.code, "UNAUTHORIZED");

      const badToken = await app.inject({
        method: "GET",
        url: "/api/v1/auth/me",
        headers: { authorization: "Bearer invalid.jwt.token" },
      });
      assert.equal(badToken.statusCode, 401);

      const reg = await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        payload: {
          creatorName: "Perfil Test",
          email: "me@example.com",
          password: "Password123!",
        },
      });
      const token = reg.json().data.accessToken as string;

      const me = await app.inject({
        method: "GET",
        url: "/api/v1/auth/me",
        headers: { authorization: `Bearer ${token}` },
      });
      assert.equal(me.statusCode, 200);
      assert.equal(me.json().data.email, "me@example.com");
      assert.equal(me.json().data.clabe, null);

      // Configurar CLABE despues del registro
      const setClabe = await app.inject({
        method: "PATCH",
        url: "/api/v1/auth/me",
        headers: { authorization: `Bearer ${token}` },
        payload: { clabe: VALID_CLABE },
      });
      assert.equal(setClabe.statusCode, 200);
      assert.equal(setClabe.json().data.clabe, VALID_CLABE);

      // Limpiar CLABE enviando null
      const clearClabe = await app.inject({
        method: "PATCH",
        url: "/api/v1/auth/me",
        headers: { authorization: `Bearer ${token}` },
        payload: { clabe: null },
      });
      assert.equal(clearClabe.statusCode, 200);
      assert.equal(clearClabe.json().data.clabe, null);

      // Rechaza body vacio
      const emptyPatch = await app.inject({
        method: "PATCH",
        url: "/api/v1/auth/me",
        headers: { authorization: `Bearer ${token}` },
        payload: {},
      });
      assert.equal(emptyPatch.statusCode, 400);
      assert.equal(emptyPatch.json().error.code, "VALIDATION_ERROR");
    } finally {
      await app.close();
    }
  });

  test("Error handler global formatea JSON malformado y rutas 404 con ApiErrorResponse", async () => {
    const app = await makeTestApp();
    try {
      const badJson = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        headers: { "content-type": "application/json" },
        payload: "{invalid json",
      });
      assert.equal(badJson.statusCode, 400);
      assert.equal(badJson.json().ok, false);
      assert.equal(badJson.json().error.code, "VALIDATION_ERROR");
      assert.ok(badJson.json().error.requestId);

      const badMedia = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        headers: { "content-type": "application/xml" },
        payload: "<login/>",
      });
      assert.equal(badMedia.statusCode, 415);
      assert.equal(badMedia.json().ok, false);
      assert.equal(badMedia.json().error.code, "VALIDATION_ERROR");

      const notFound = await app.inject({
        method: "GET",
        url: "/api/v1/ruta-inexistente",
      });
      assert.equal(notFound.statusCode, 404);
      assert.equal(notFound.json().ok, false);
      assert.equal(notFound.json().error.code, "NOT_FOUND");
      assert.ok(notFound.json().error.requestId);
    } finally {
      await app.close();
    }
  });
});
