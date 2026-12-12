import test from "node:test";
import assert from "node:assert/strict";
import { CODI402_HEADERS } from "@codi402/shared";

process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/codi402_test";
process.env.PEY_MODE = "mock";
process.env.JWT_SECRET ??= "test-jwt-secret-codi402-minimum-32-chars";
process.env.PROOF_SIGNING_SECRET ??= "test-proof-secret-codi402-minimum-32-chars";

const { buildApp } = await import("../../app.js");
const { prisma } = await import("../../lib/prisma.js");

interface MockResource {
  id: string;
  creatorId: string;
  slug: string;
  title: string;
  description: string | null;
  previewText: string | null;
  type: "ARTICLE" | "LINK" | "FILE" | "API_ENDPOINT";
  accessMode: "ONE_TIME" | "TIME_PASS";
  passDurationHours: number;
  priceCents: number;
  maxUnlocks: number | null;
  active: boolean;
  contentMarkdown: string | null;
  targetUrl: string | null;
  fileName: string | null;
  fileMimeType: string | null;
  fileSizeBytes: number | null;
  fileBytes: Uint8Array | null;
  unlockCount: number;
  totalRevenueCents: number;
}

interface MockPayment {
  id: string;
  creatorId: string | null;
  purpose: "RESOURCE_UNLOCK";
  resourceId: string | null;
  status: "PENDING" | "PAID" | "EXPIRED" | "FAILED";
  amountCents: number;
  currency: string;
  provider: string;
  peyTransactionId: string | null;
  qrPayload: string | null;
  paymentLinkUrl: string | null;
  claveRastreo: string | null;
  proofNonce: string | null;
  proofUsedAt: Date | null;
  proofExpiresAt: Date | null;
  rawPayload: unknown;
  expiresAt: Date | null;
  paidAt: Date | null;
  createdAt: Date;
}

const resources = new Map<string, MockResource>();
const payments = new Map<string, MockPayment>();
let paySeq = 1;

function seedMockResources() {
  resources.clear();
  payments.clear();
  paySeq = 1;

  resources.set("res_one_time", {
    id: "res_one_time",
    creatorId: "creator_1",
    slug: "api-demo",
    title: "API Demo $2 MXN",
    description: null,
    previewText: null,
    type: "API_ENDPOINT",
    accessMode: "ONE_TIME",
    passDurationHours: 1,
    priceCents: 200,
    maxUnlocks: null,
    active: true,
    contentMarkdown: null,
    targetUrl: null,
    fileName: null,
    fileMimeType: null,
    fileSizeBytes: null,
    fileBytes: null,
    unlockCount: 0,
    totalRevenueCents: 0,
  });

  resources.set("res_time_pass", {
    id: "res_time_pass",
    creatorId: "creator_1",
    slug: "guia-24h",
    title: "Guia 24h",
    description: null,
    previewText: null,
    type: "ARTICLE",
    accessMode: "TIME_PASS",
    passDurationHours: 24,
    priceCents: 500,
    maxUnlocks: null,
    active: true,
    contentMarkdown: "# Contenido desbloqueado",
    targetUrl: null,
    fileName: null,
    fileMimeType: null,
    fileSizeBytes: null,
    fileBytes: null,
    unlockCount: 0,
    totalRevenueCents: 0,
  });

  resources.set("res_capped", {
    id: "res_capped",
    creatorId: "creator_1",
    slug: "drop-1-lugar",
    title: "Drop 1 lugar",
    description: null,
    previewText: null,
    type: "LINK",
    accessMode: "ONE_TIME",
    passDurationHours: 24,
    priceCents: 2000,
    maxUnlocks: 1,
    active: true,
    contentMarkdown: null,
    targetUrl: "https://pey.build/",
    fileName: null,
    fileMimeType: null,
    fileSizeBytes: null,
    fileBytes: null,
    unlockCount: 0,
    totalRevenueCents: 0,
  });

  const fileBytes = Uint8Array.from(Buffer.from("PDF-CODI402-CONTENT", "utf8"));
  resources.set("res_file", {
    id: "res_file",
    creatorId: "creator_1",
    slug: "plantilla-pdf",
    title: "Plantilla PDF",
    description: null,
    previewText: null,
    type: "FILE",
    accessMode: "TIME_PASS",
    passDurationHours: 24,
    priceCents: 1000,
    maxUnlocks: null,
    active: true,
    contentMarkdown: null,
    targetUrl: null,
    fileName: "plantilla 2026.pdf",
    fileMimeType: "application/pdf",
    fileSizeBytes: fileBytes.byteLength,
    fileBytes,
    unlockCount: 0,
    totalRevenueCents: 0,
  });
}

function installInMemoryPrismaStub() {
  const mockTx = {
    resource: {
      findUnique: async ({ where }: { where: { id?: string; slug?: string } }) => {
        if (where.id) return resources.get(where.id) ?? null;
        if (where.slug) {
          return [...resources.values()].find((r) => r.slug === where.slug) ?? null;
        }
        return null;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: {
          unlockCount?: { increment: number };
          totalRevenueCents?: { increment: number };
        };
      }) => {
        const row = resources.get(where.id);
        if (!row) throw new Error("Resource not found");
        if (data.unlockCount?.increment) row.unlockCount += data.unlockCount.increment;
        if (data.totalRevenueCents?.increment) {
          row.totalRevenueCents += data.totalRevenueCents.increment;
        }
        return row;
      },
    },
    codiPayment: {
      create: async ({ data }: { data: Partial<MockPayment> }) => {
        const id = `pay_test_${paySeq++}`;
        const row: MockPayment = {
          id,
          creatorId: data.creatorId ?? null,
          purpose: "RESOURCE_UNLOCK",
          resourceId: data.resourceId ?? null,
          status: data.status ?? "PENDING",
          amountCents: data.amountCents ?? 0,
          currency: "MXN",
          provider: data.provider ?? "pey_mock",
          peyTransactionId: data.peyTransactionId ?? null,
          qrPayload: data.qrPayload ?? null,
          paymentLinkUrl: data.paymentLinkUrl ?? null,
          claveRastreo: data.claveRastreo ?? null,
          proofNonce: data.proofNonce ?? null,
          proofUsedAt: data.proofUsedAt ?? null,
          proofExpiresAt: data.proofExpiresAt ?? null,
          rawPayload: data.rawPayload ?? null,
          expiresAt: data.expiresAt ?? null,
          paidAt: data.paidAt ?? null,
          createdAt: new Date(),
        };
        payments.set(id, row);
        return row;
      },
      findUnique: async ({
        where,
        include,
      }: {
        where: { id?: string; peyTransactionId?: string };
        include?: { resource?: boolean };
      }) => {
        let row: MockPayment | null = null;
        if (where.id) row = payments.get(where.id) ?? null;
        else if (where.peyTransactionId) {
          row =
            [...payments.values()].find(
              (p) => p.peyTransactionId === where.peyTransactionId,
            ) ?? null;
        }
        if (!row) return null;
        if (include?.resource) {
          return {
            ...row,
            resource: row.resourceId ? (resources.get(row.resourceId) ?? null) : null,
          };
        }
        return row;
      },
      count: async ({
        where,
      }: {
        where: {
          resourceId: string;
          status: string;
          OR?: Array<{ expiresAt: null | { gt: Date } }>;
        };
      }) => {
        const now = where.OR?.[1]?.expiresAt && "gt" in where.OR[1].expiresAt
          ? where.OR[1].expiresAt.gt
          : new Date();
        return [...payments.values()].filter(
          (p) =>
            p.resourceId === where.resourceId &&
            p.status === where.status &&
            (p.expiresAt === null || p.expiresAt > now),
        ).length;
      },
      update: async ({
        where,
        data,
        include,
      }: {
        where: { id: string };
        data: Partial<MockPayment>;
        include?: { resource?: boolean };
      }) => {
        const row = payments.get(where.id);
        if (!row) throw new Error("Payment not found");
        Object.assign(row, data);
        if (include?.resource) {
          return {
            ...row,
            resource: row.resourceId ? (resources.get(row.resourceId) ?? null) : null,
          };
        }
        return row;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; proofUsedAt: null };
        data: { proofUsedAt: Date };
      }) => {
        const row = payments.get(where.id);
        if (!row || row.proofUsedAt !== null) return { count: 0 };
        row.proofUsedAt = data.proofUsedAt;
        return { count: 1 };
      },
    },
  };

  Object.assign(prisma, {
    resource: mockTx.resource,
    codiPayment: mockTx.codiPayment,
    $transaction: async <T>(fn: (tx: typeof mockTx) => Promise<T>) => fn(mockTx),
  });
}

installInMemoryPrismaStub();

test("flujo HTTP 402 ONE_TIME: 402 -> mock-confirm -> 200 -> 403 en 2do uso", async () => {
  seedMockResources();
  const app = await buildApp({ logger: false });

  try {
    // 1. Peticion sin comprobante devuelve 402 Payment Required + headers
    const res402 = await app.inject({
      method: "POST",
      url: "/api/v1/gate/api-demo",
      payload: { text: "Hola Codi402" },
    });
    assert.equal(res402.statusCode, 402);
    assert.match(String(res402.headers[CODI402_HEADERS.wwwAuthenticate]), /^CoDi402 /);
    const challengeId = String(res402.headers[CODI402_HEADERS.challengeId]);
    assert.ok(challengeId);

    const body402 = res402.json() as {
      protocol: string;
      challenge: { paymentId: string; amountCents: number; qrPayload: string };
    };
    assert.equal(body402.protocol, "codi402/v1");
    assert.equal(body402.challenge.paymentId, challengeId);
    assert.equal(body402.challenge.amountCents, 200);
    assert.ok(body402.challenge.qrPayload);

    // 2. Confirmar cobro en modo mock
    const resConfirm = await app.inject({
      method: "POST",
      url: `/api/v1/payments/${challengeId}/mock-confirm`,
      payload: { claveRastreo: "TESTRASTREO001" },
    });
    assert.equal(resConfirm.statusCode, 200);
    const confirmBody = resConfirm.json() as {
      ok: true;
      data: { status: string; proofToken: string; claveRastreo: string };
    };
    assert.equal(confirmBody.data.status, "PAID");
    assert.equal(confirmBody.data.claveRastreo, "TESTRASTREO001");
    assert.ok(confirmBody.data.proofToken);

    // 3. Reintentar con X-Payment-Proof -> 200 OK
    const res200 = await app.inject({
      method: "POST",
      url: "/api/v1/gate/api-demo",
      headers: { [CODI402_HEADERS.paymentProof]: confirmBody.data.proofToken },
      payload: { text: "Hola Codi402" },
    });
    assert.equal(res200.statusCode, 200);
    const body200 = res200.json() as {
      ok: true;
      data: { claveRastreo: string; apiResult: { wordCount: number } };
    };
    assert.equal(body200.data.claveRastreo, "TESTRASTREO001");
    assert.equal(body200.data.apiResult.wordCount, 2);

    // 4. Reutilizar mismo token ONE_TIME -> 403 PROOF_ALREADY_USED
    const res403 = await app.inject({
      method: "POST",
      url: "/api/v1/gate/api-demo",
      headers: { [CODI402_HEADERS.paymentProof]: confirmBody.data.proofToken },
    });
    assert.equal(res403.statusCode, 403);
    assert.equal(res403.json().error.code, "PROOF_ALREADY_USED");
  } finally {
    await app.close();
  }
});

test("flujo TIME_PASS permite multiples accesos con el mismo X-Payment-Proof", async () => {
  seedMockResources();
  const app = await buildApp({ logger: false });

  try {
    const res402 = await app.inject({ method: "GET", url: "/api/v1/gate/guia-24h" });
    assert.equal(res402.statusCode, 402);
    const paymentId = res402.json().challenge.paymentId as string;

    const confirm = await app.inject({
      method: "POST",
      url: `/api/v1/payments/${paymentId}/mock-confirm`,
      payload: {},
    });
    const proofToken = confirm.json().data.proofToken as string;

    const first = await app.inject({
      method: "GET",
      url: "/api/v1/gate/guia-24h",
      headers: { [CODI402_HEADERS.paymentProof]: proofToken },
    });
    const second = await app.inject({
      method: "GET",
      url: "/api/v1/gate/guia-24h",
      headers: { [CODI402_HEADERS.paymentProof]: proofToken },
    });

    assert.equal(first.statusCode, 200);
    assert.equal(second.statusCode, 200);
    assert.equal(second.json().data.contentMarkdown, "# Contenido desbloqueado");
  } finally {
    await app.close();
  }
});

test("maxUnlocks reserva cupo con PENDING vigente y devuelve 410 SOLD_OUT al agotarse", async () => {
  seedMockResources();
  const app = await buildApp({ logger: false });

  try {
    const first = await app.inject({ method: "GET", url: "/api/v1/gate/drop-1-lugar" });
    assert.equal(first.statusCode, 402);

    const second = await app.inject({ method: "GET", url: "/api/v1/gate/drop-1-lugar" });
    assert.equal(second.statusCode, 410);
    assert.equal(second.json().error.code, "SOLD_OUT");
  } finally {
    await app.close();
  }
});

test("GET /api/v1/gate/:slug/download exige X-Payment-Proof y entrega binario sanitizado", async () => {
  seedMockResources();
  const app = await buildApp({ logger: false });

  try {
    const blocked = await app.inject({
      method: "GET",
      url: "/api/v1/gate/plantilla-pdf/download",
    });
    assert.equal(blocked.statusCode, 402);

    const res402 = await app.inject({ method: "GET", url: "/api/v1/gate/plantilla-pdf" });
    const paymentId = res402.json().challenge.paymentId as string;
    const confirm = await app.inject({
      method: "POST",
      url: `/api/v1/payments/${paymentId}/mock-confirm`,
      payload: {},
    });
    const proofToken = confirm.json().data.proofToken as string;

    const dl = await app.inject({
      method: "GET",
      url: "/api/v1/gate/plantilla-pdf/download",
      headers: { [CODI402_HEADERS.paymentProof]: proofToken },
    });
    assert.equal(dl.statusCode, 200);
    assert.equal(dl.headers["content-type"], "application/pdf");
    assert.equal(
      dl.headers["content-disposition"],
      'attachment; filename="plantilla_2026.pdf"',
    );
    assert.equal(dl.body, "PDF-CODI402-CONTENT");
  } finally {
    await app.close();
  }
});
