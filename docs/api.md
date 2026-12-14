# Contratos API y Protocolo HTTP 402 (`@codi402/shared`)

Todas las rutas y esquemas viven en `packages/shared/src/`.

## Headers del Protocolo Codi402

- `X-Payment-Proof`: JWT firmado (HS256) emitido al confirmarse un pago CoDi.
- `WWW-Authenticate`: `CoDi402 realm="<slug>", amount="<cents>", currency="MXN"` (enviado en respuestas `402`).
- `X-Payment-Challenge`: ID del pago CoDi pendiente (`paymentId`).

## Endpoints

### Auth (`SacoDePapas`)
- `POST /api/v1/auth/register` -> `RegisterSchema` => `AuthResponse` (`clabe` opcional/informativa; acepta omision, `""` o `null`, valida 18 digitos + digito verificador Banxico cuando se envia)
- `POST /api/v1/auth/login` -> `LoginSchema` => `AuthResponse`
- `GET /api/v1/auth/me` (Bearer) => `CreatorProfile`
- `PATCH /api/v1/auth/me` (Bearer) -> `UpdateProfileSchema` => `CreatorProfile` (permite actualizar `creatorName` y configurar/limpiar `clabe`)

### Recursos Protegidos (`Vakz03`)
- `GET /api/v1/resources` (Bearer) => `Resource[]`
- `POST /api/v1/resources` (Bearer) -> `CreateResourceSchema` => `Resource` (valida payload segun `type`: `ARTICLE` -> `contentMarkdown`, `LINK` -> `targetUrl`, `FILE` -> `fileBase64` + `fileName`)
- `PATCH /api/v1/resources/:id` (Bearer) -> `UpdateResourceSchema` => `Resource`
- `DELETE /api/v1/resources/:id` (Bearer) => `{ deleted: true, id }`
- `GET /api/v1/public/resources/:slug` (Publico) => `PublicResourcePreview`

### Motor HTTP 402 (`Vakz03`)
- `GET|POST /api/v1/gate/:slug` (Publico, acepta `X-Payment-Proof`):
  - **Sin pago valido:** `402 Payment Required` => `Http402Challenge` (con `qrPayload`, `paymentLinkUrl`, `pollUrl`).
  - **Cupo agotado (`maxUnlocks`):** `410 Gone` => `SOLD_OUT` (cierra antes de emitir QR CoDi considerando `unlockCount + PENDING vigentes`).
  - **Con pago valido:** `200 OK` => `UnlockedResourcePayload` (contenido, link, archivo base64 o resultado API + `claveRastreo`).
- `GET /api/v1/gate/:slug/download` (Publico, requiere `X-Payment-Proof`):
  - **Sin comprobante:** `402 Payment Required`.
  - **Con comprobante valido:** `200 OK` entrega el archivo binario directo (`Content-Type`, `Content-Disposition: attachment`, `Cache-Control: private, no-store`).

### SDK Open-Source BYOK (`packages/sdk` — `Vakz03`)
- `createCodi402Middleware({ peyApiKey, proofSecret })`: conecta directamente con `api.pey.mx` usando la `PEY_API_KEY` propia del desarrollador (sin intermediacion ni reventa del API de pey).

### Pagos CoDi & Webhooks pey (`SacoDePapas`)
- `GET /api/v1/payments/:paymentId` (Publico) => `CodiPayment` (incluye `proofToken` cuando `status === "PAID"`; marca `EXPIRED` automaticamente si vencio `expiresAt`)
- `POST /api/v1/payments/:paymentId/mock-confirm` (Solo `PEY_MODE=mock`) -> `MockConfirmPaymentSchema` => `CodiPayment` (devuelve `409 PAYMENT_EXPIRED` si el cobro vencio)
- `POST /api/v1/webhooks/pey` (Firmado con Standard Webhooks) => `{ received: true, paymentId }`
