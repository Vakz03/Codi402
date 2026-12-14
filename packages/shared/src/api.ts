import { z } from "zod";
import { ErrorCodeSchema } from "./enums.js";

export const ApiErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: ErrorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
  }),
});
export type ApiErrorResponse = z.infer<typeof ApiErrorSchema>;

export type ApiSuccessResponse<T> = {
  ok: true;
  data: T;
};

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

// Rutas canonicas compartidas entre apps/api, apps/web y packages/sdk
export const API_ROUTES = {
  health: "/api/v1/health",
  auth: {
    register: "/api/v1/auth/register",
    login: "/api/v1/auth/login",
    me: "/api/v1/auth/me",
  },
  resources: {
    list: "/api/v1/resources",
    create: "/api/v1/resources",
    byId: (id: string) => `/api/v1/resources/${id}`,
    publicPreview: (slug: string) => `/api/v1/public/resources/${slug}`,
  },
  gate: {
    access: (slug: string) => `/api/v1/gate/${slug}`,
    download: (slug: string) => `/api/v1/gate/${slug}/download`,
    demoAiSummary: "/api/v1/demo/ai-summary",
  },
  payments: {
    byId: (paymentId: string) => `/api/v1/payments/${paymentId}`,
    mockConfirm: (paymentId: string) =>
      `/api/v1/payments/${paymentId}/mock-confirm`,
  },
  webhooks: {
    pey: "/api/v1/webhooks/pey",
  },
} as const;
