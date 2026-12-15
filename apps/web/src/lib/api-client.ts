import {
  API_ROUTES,
  CODI402_HEADERS,
  type ApiResponse,
  type AuthResponse,
  type CodiPayment,
  type CreateResourceInput,
  type CreatorProfile,
  type Http402Challenge,
  type LoginInput,
  type MockConfirmPaymentInput,
  type PublicResourcePreview,
  type RegisterInput,
  type Resource,
  type UnlockedResourcePayload,
  type UpdateResourceInput,
} from "@codi402/shared";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:4000";

export function getPublicCoverUrl(slug: string): string {
  return `${API_BASE}/api/v1/public/resources/${encodeURIComponent(slug)}/cover`;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<ApiResponse<T>> {
  const headers = new Headers(init.headers);
  if (!headers.has("content-type") && init.body) {
    headers.set("content-type", "application/json");
  }
  if (token) {
    headers.set("authorization", `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "No fue posible conectar con el servidor",
      },
    };
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: `Respuesta invalida del servidor (${res.status})`,
      },
    };
  }

  if (typeof json === "object" && json !== null && "ok" in json) {
    const rec = json as { ok: unknown; error?: unknown };
    if (rec.ok === true) {
      return json as ApiResponse<T>;
    }
    if (
      rec.ok === false &&
      typeof rec.error === "object" &&
      rec.error !== null &&
      typeof (rec.error as { code?: unknown }).code === "string" &&
      typeof (rec.error as { message?: unknown }).message === "string"
    ) {
      return json as ApiResponse<T>;
    }
  }

  return {
    ok: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "Error inesperado del servidor",
    },
  };
}

export type GateAccessResult =
  | { status: 200; data: UnlockedResourcePayload }
  | { status: 402; challenge: Http402Challenge }
  | { status: number; error: { code: string; message: string } };

export const apiClient = {
  auth: {
    register: (body: RegisterInput) =>
      request<AuthResponse>(API_ROUTES.auth.register, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    login: (body: LoginInput) =>
      request<AuthResponse>(API_ROUTES.auth.login, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    me: (token: string) => request<CreatorProfile>(API_ROUTES.auth.me, {}, token),
  },

  resources: {
    list: (token: string) =>
      request<Resource[]>(API_ROUTES.resources.list, {}, token),
    create: (token: string, body: CreateResourceInput) =>
      request<Resource>(
        API_ROUTES.resources.create,
        { method: "POST", body: JSON.stringify(body) },
        token,
      ),
    update: (token: string, id: string, body: UpdateResourceInput) =>
      request<Resource>(
        API_ROUTES.resources.byId(id),
        { method: "PATCH", body: JSON.stringify(body) },
        token,
      ),
    remove: (token: string, id: string) =>
      request<{ deleted: true; id: string }>(
        API_ROUTES.resources.byId(id),
        { method: "DELETE" },
        token,
      ),
    getPublicPreview: (slug: string) =>
      request<PublicResourcePreview>(API_ROUTES.resources.publicPreview(slug)),
  },

  gate: {
    /**
     * Solicita el recurso protegido:
     * - Si no trae pago valido devuelve status 402 + QR CoDi.
     * - Si trae proofToken valido devuelve status 200 + contenido desbloqueado.
     */
    access: async (
      slug: string,
      opts?: {
        proofToken?: string;
        payerPhone?: string;
        text?: string;
      },
    ): Promise<GateAccessResult> => {
      const headers = new Headers({ "content-type": "application/json" });
      if (opts?.proofToken) {
        headers.set(CODI402_HEADERS.paymentProof, opts.proofToken);
      }

      let res: Response;
      try {
        res = await fetch(`${API_BASE}${API_ROUTES.gate.access(slug)}`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            ...(opts?.payerPhone ? { payerPhone: opts.payerPhone } : {}),
            ...(opts?.text ? { text: opts.text } : {}),
          }),
          cache: "no-store",
        });
      } catch {
        return {
          status: 0,
          error: {
            code: "INTERNAL_ERROR",
            message: "No fue posible conectar con el servidor",
          },
        };
      }

      let json: Record<string, unknown>;
      try {
        json = (await res.json()) as Record<string, unknown>;
      } catch {
        return {
          status: res.status,
          error: {
            code: "INTERNAL_ERROR",
            message: `Respuesta invalida del servidor (${res.status})`,
          },
        };
      }
      if (res.status === 200 && json.ok === true) {
        return {
          status: 200,
          data: json.data as UnlockedResourcePayload,
        };
      }
      if (res.status === 402 && json.protocol === "codi402/v1") {
        return {
          status: 402,
          challenge: json as unknown as Http402Challenge,
        };
      }
      return {
        status: res.status,
        error: (json.error as { code: string; message: string }) ?? {
          code: "INTERNAL_ERROR",
          message: "Error inesperado",
        },
      };
    },
    downloadFile: async (slug: string, proofToken: string): Promise<Response> => {
      return fetch(`${API_BASE}${API_ROUTES.gate.download(slug)}`, {
        method: "GET",
        headers: {
          [CODI402_HEADERS.paymentProof]: proofToken,
        },
        cache: "no-store",
      });
    },
  },

  payments: {
    getById: (paymentId: string) =>
      request<CodiPayment>(API_ROUTES.payments.byId(paymentId)),
    mockConfirm: (paymentId: string, body: MockConfirmPaymentInput = {}) =>
      request<CodiPayment>(API_ROUTES.payments.mockConfirm(paymentId), {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },
};
