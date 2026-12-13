# `@codi402/sdk` (MIT · Modo BYOK)

Middleware open-source ligero para proteger cualquier ruta HTTP en Node.js (Express, Fastify, Next.js o `node:http`) con **HTTP 402 Payment Required** sobre **CoDi / pey**.

Opera 100% en modo **BYOK (*Bring Your Own Key*)**: cada desarrollador conecta directamente su propia `PEY_API_KEY` de `portal.pey.mx` contra `api.pey.mx`, sin intermediarios ni custodia de fondos.

## Uso en 5 lineas

```ts
import { createCodi402Middleware } from "@codi402/sdk";

const codi = createCodi402Middleware({
  peyApiKey: process.env.PEY_API_KEY!,
  proofSecret: process.env.PROOF_SIGNING_SECRET!,
});

app.get(
  "/api/reporte",
  codi.protect({ resourceKey: "api-reporte", title: "Reporte $2 MXN", priceCents: 200 }),
  (_req, res) => res.json({ ok: true, data: "Contenido desbloqueado" }),
);
```

## Probar el ejemplo ejecutable con `curl`

1. Levantar el servidor demo (sin `PEY_API_KEY` arranca en `mockMode=true`):
   ```bash
   npm run demo --workspace=@codi402/sdk
   ```
2. Solicitar la ruta sin pago -> devuelve **`HTTP/1.1 402 Payment Required`** con `WWW-Authenticate: CoDi402` y `X-Payment-Challenge`:
   ```bash
   curl -i http://localhost:4100/api/reporte
   ```
3. Simular la confirmacion del webhook de pey usando el `paymentId` recibido para obtener `proofToken`:
   ```bash
   curl -X POST http://localhost:4100/codi402/mock-confirm/<paymentId>
   ```
4. Reintentar con `X-Payment-Proof` -> **`200 OK`** (un segundo intento con el mismo token `ONE_TIME` devolvera **`403 PROOF_ALREADY_USED`**):
   ```bash
   curl -i -H "X-Payment-Proof: <proofToken>" http://localhost:4100/api/reporte
   ```
