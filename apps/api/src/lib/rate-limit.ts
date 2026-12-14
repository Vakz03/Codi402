import type { FastifyReply, FastifyRequest } from "fastify";
import { sendError } from "./http.js";

interface RateBucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(opts: {
  windowMs: number;
  max: number;
  keyPrefix: string;
}) {
  const buckets = new Map<string, RateBucket>();

  return async function rateLimitPreHandler(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    const now = Date.now();
    if (buckets.size > 2000) {
      for (const [k, v] of buckets) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }

    const key = `${opts.keyPrefix}:${request.ip}`;
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
      return;
    }

    existing.count += 1;
    if (existing.count > opts.max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      reply.header("retry-after", String(retryAfterSec));
      return sendError(
        reply,
        429,
        "RATE_LIMITED",
        "Demasiadas solicitudes. Intenta de nuevo en unos momentos.",
      );
    }
  };
}
