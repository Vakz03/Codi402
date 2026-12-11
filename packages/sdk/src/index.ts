import crypto from "node:crypto";
import {
  CODI402_HEADERS,
  type AccessMode,
  type Http402Challenge,
} from "@codi402/shared";

export interface Codi402ByokConfig {
  /** API Key propia del desarrollador obtenida directamente en portal.pey.mx */
  peyApiKey: string;
  peyApiBaseUrl?: string;
  /** Secreto local del desarrollador para firmar tokens X-Payment-Proof (HS256) */
  proofSecret: string;
  /** Ruta local donde el desarrollador expone el estado de pago para polling */
  pollBasePath?: string;
  /** Solo para pruebas locales sin credenciales pey */
  mockMode?: boolean;
}

export interface ProtectRouteOptions {
  resourceKey: string;
  title: string;
  priceCents: number;
  accessMode?: AccessMode;
  passDurationHours?: number;
}

export interface ProofClaims {
  paymentId: string;
  resourceKey: string;
  amountCents: number;
  accessMode: AccessMode;
  exp: number;
}

export interface MinimalRequest {
  headers: Record<string, string | string[] | undefined>;
}

export interface MinimalResponse {
  status(code: number): MinimalResponse;
  setHeader?(name: string, value: string): unknown;
  header?(name: string, value: string): unknown;
  json?(body: unknown): unknown;
  send?(body: unknown): unknown;
}

function getHeader(req: MinimalRequest, key: string): string | undefined {
  const raw = req.headers[key] ?? req.headers[key.toLowerCase()];
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

function setResponseHeader(res: MinimalResponse, name: string, value: string): void {
  if (typeof res.setHeader === "function") {
    res.setHeader(name, value);
  } else if (typeof res.header === "function") {
    res.header(name, value);
  }
}

function sendJson(res: MinimalResponse, statusCode: number, body: unknown): void {
  res.status(statusCode);
  if (typeof res.json === "function") {
    res.json(body);
  } else if (typeof res.send === "function") {
    res.send(body);
  }
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function signProofToken(claims: ProofClaims, secret: string): string {
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = toBase64Url(JSON.stringify(claims));
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return `${header}.${payload}.${sig}`;
}

function verifyProofToken(token: string, secret: string): ProofClaims | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  if (!header || !payload || !sig) return null;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${header}.${payload}`)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const claims = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Partial<ProofClaims>;
    if (
      !claims.paymentId ||
      !claims.resourceKey ||
      !claims.amountCents ||
      !claims.accessMode ||
      !claims.exp
    ) {
      return null;
    }
    if (claims.exp < Math.floor(Date.now() / 1000)) return null;
    return claims as ProofClaims;
  } catch {
    return null;
  }
}

/**
 * Middleware open-source HTTP 402 en modo BYOK (Bring Your Own PEY_API_KEY).
 * Conecta directamente con api.pey.mx usando las credenciales propias del
 * desarrollador, sin intermediarios ni reventa del API de pey.
 */
export function createCodi402Middleware(config: Codi402ByokConfig) {
  const peyBaseUrl = (config.peyApiBaseUrl ?? "https://api.pey.mx").replace(
    /\/+$/,
    "",
  );
  const pollBasePath = (config.pollBasePath ?? "/codi402/payments").replace(
    /\/+$/,
    "",
  );
  const consumedOneTimeIds = new Set<string>();

  async function createPeyCharge(opts: ProtectRouteOptions): Promise<{
    paymentId: string;
    qrPayload: string;
    paymentLinkUrl: string | null;
    expiresAt: string;
    provider: "pey_live" | "pey_mock";
  }> {
    if (config.mockMode) {
      const paymentId = `pey_mock_${crypto.randomBytes(6).toString("hex")}`;
      return {
        paymentId,
        qrPayload: JSON.stringify({
          typ: "CODI_MOCK",
          key: opts.resourceKey,
          amt: (opts.priceCents / 100).toFixed(2),
          ccy: "MXN",
        }),
        paymentLinkUrl: `https://pey.mx/mock/${paymentId}`,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        provider: "pey_mock",
      };
    }

    const res = await fetch(`${peyBaseUrl}/v1/codi/charges`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.peyApiKey}`,
      },
      body: JSON.stringify({
        amount: Number((opts.priceCents / 100).toFixed(2)),
        concept: opts.title.slice(0, 40),
        reference: `${opts.resourceKey}_${Date.now()}`,
      }),
    });

    if (!res.ok) {
      throw new Error(`Error al crear cobro CoDi en pey (${res.status})`);
    }

    const data = (await res.json()) as {
      id?: string;
      transaction_id?: string;
      qr_payload?: string;
      qr_code?: string;
      payment_link?: string;
      expires_at?: string;
    };

    return {
      paymentId: data.id ?? data.transaction_id ?? `pey_${Date.now()}`,
      qrPayload: data.qr_payload ?? data.qr_code ?? "",
      paymentLinkUrl: data.payment_link ?? null,
      expiresAt:
        data.expires_at ?? new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      provider: "pey_live",
    };
  }

  /** Emite un comprobante firmado X-Payment-Proof tras confirmar el webhook de pey */
  function issueProof(params: {
    paymentId: string;
    resourceKey: string;
    amountCents: number;
    accessMode?: AccessMode;
    ttlSeconds?: number;
  }): string {
    const exp = Math.floor(Date.now() / 1000) + (params.ttlSeconds ?? 3600);
    return signProofToken(
      {
        paymentId: params.paymentId,
        resourceKey: params.resourceKey,
        amountCents: params.amountCents,
        accessMode: params.accessMode ?? "ONE_TIME",
        exp,
      },
      config.proofSecret,
    );
  }

  function protect(opts: ProtectRouteOptions) {
    return async (
      req: MinimalRequest,
      res: MinimalResponse,
      next?: () => void,
    ): Promise<boolean> => {
      const proofToken = getHeader(req, CODI402_HEADERS.paymentProof);

      if (proofToken) {
        const claims = verifyProofToken(proofToken, config.proofSecret);
        const validMatch =
          claims &&
          claims.resourceKey === opts.resourceKey &&
          claims.amountCents >= opts.priceCents;

        if (validMatch) {
          if (claims.accessMode === "ONE_TIME") {
            if (consumedOneTimeIds.has(claims.paymentId)) {
              sendJson(res, 403, {
                ok: false,
                error: {
                  code: "PROOF_ALREADY_USED",
                  message: "Este comprobante de un solo uso ya fue utilizado",
                },
              });
              return false;
            }
            consumedOneTimeIds.add(claims.paymentId);
          }

          if (next) next();
          return true;
        }
      }

      const charge = await createPeyCharge(opts);
      const challenge: Http402Challenge = {
        ok: false,
        protocol: "codi402/v1",
        error: {
          code: "PAYMENT_REQUIRED",
          message: `Pago requerido ($${(opts.priceCents / 100).toFixed(2)} MXN via CoDi)`,
        },
        challenge: {
          paymentId: charge.paymentId,
          resourceSlug: opts.resourceKey,
          title: opts.title,
          amountCents: opts.priceCents,
          currency: "MXN",
          accessMode: opts.accessMode ?? "ONE_TIME",
          passDurationHours:
            opts.accessMode === "TIME_PASS"
              ? (opts.passDurationHours ?? 24)
              : null,
          provider: charge.provider,
          qrPayload: charge.qrPayload,
          paymentLinkUrl: charge.paymentLinkUrl,
          pollUrl: `${pollBasePath}/${charge.paymentId}`,
          expiresAt: charge.expiresAt,
        },
      };

      setResponseHeader(
        res,
        CODI402_HEADERS.wwwAuthenticate,
        `CoDi402 realm="${opts.resourceKey}", amount="${opts.priceCents}", currency="MXN"`,
      );
      setResponseHeader(res, CODI402_HEADERS.challengeId, charge.paymentId);
      sendJson(res, 402, challenge);
      return false;
    };
  }

  return {
    issueProof,
    protect,
  };
}

/**
 * Genera un enlace HTML para incrustar un boton de desbloqueo hacia un recurso
 * publicado en el Portal No-Code de Codi402.
 */
export function buildEmbedSnippet(appUrl: string, slug: string): string {
  const cleanUrl = appUrl.replace(/\/+$/, "");
  return `<a href="${cleanUrl}/p/${slug}" data-codi402-slug="${slug}" target="_blank" rel="noopener noreferrer">Desbloquear con CoDi (0% comision)</a>`;
}
