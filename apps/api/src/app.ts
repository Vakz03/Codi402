import Fastify from "fastify";
import cors from "@fastify/cors";
import { API_ROUTES } from "@codi402/shared";
import { env } from "./config/env.js";
import { sendOk } from "./lib/http.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { resourcesRoutes } from "./modules/resources/resources.routes.js";
import { paymentsRoutes } from "./modules/pey/payments.routes.js";
import { gateRoutes } from "./modules/gate/gate.routes.js";

export async function buildApp(opts?: { logger?: boolean }) {
  const app = Fastify({
    logger: opts?.logger ?? true,
    bodyLimit: 8 * 1024 * 1024, // Soporta subida de archivos base64 hasta 5MB
  });

  await app.register(cors, {
    origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()),
    credentials: true,
    exposedHeaders: ["www-authenticate", "x-payment-challenge"],
  });

  app.get(API_ROUTES.health, async (_req, reply) => {
    return sendOk(reply, {
      service: "codi402-api",
      peyMode: env.PEY_MODE,
      timestamp: new Date().toISOString(),
    });
  });

  await app.register(authRoutes);
  await app.register(resourcesRoutes);
  await app.register(paymentsRoutes);
  await app.register(gateRoutes);

  return app;
}
