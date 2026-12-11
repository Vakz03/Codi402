# Plan de Ejecucion por Fases

## Fase 1 — Base, BD y Flujo End-to-End en Mock
- **Todos:** Clonar repo, levantar PostgreSQL (`docker compose up -d` o Neon), correr `db:push` y `db:seed`.
- **SacoDePapas:** Validar registro/login y flujo de cobro en `PEY_MODE=mock` (`payments/:id` + `mock-confirm`).
- **Vakz03:** Validar ciclo completo `GET/POST /api/v1/gate/:slug` (402 -> pago -> `X-Payment-Proof` -> 200 -> rechazo en 2do uso `ONE_TIME`), expiracion de `TIME_PASS` y cierre `410 SOLD_OUT` por `maxUnlocks`.
- **ByOswaldo65:** Armar layout base, login/registro y vista publica `/p/[slug]` consumiendo `apiClient`.

## Fase 2 — Portal No-Code + Integracion Real con pey.mx
- **SacoDePapas:** Conectar `PeyLiveAdapter` contra `https://docs.pey.mx` (generacion real de QR/link CoDi + validacion de `Standard Webhooks` en `/api/v1/webhooks/pey`).
- **Vakz03:** Completar soporte de subida/descarga segura de archivos (<= 5 MB), metricas en dashboard y pruebas automatizadas de `gate` y `sdk`.
- **ByOswaldo65:** Implementar `/dashboard` (lista de recursos, formulario crear/editar articulo, link, archivo, acceso con cupo `maxUnlocks` o API endpoint, y copiar enlace `/p/[slug]`).

## Fase 3 — SDK/Middleware HTTP 402 + Experiencia Anti-Compartir
- **SacoDePapas:** Manejo de expiracion de cobros CoDi, reintentos y pruebas de webhook firmado en entorno real.
- **Vakz03:** Pulir `@codi402/sdk` en modo BYOK (`createCodi402Middleware({ peyApiKey, proofSecret })`) + crear ejemplo ejecutable de servidor externo protegido en 5 lineas + snippet HTML embebible.
- **ByOswaldo65:** Agregar boton de "Copiar codigo de recuperacion / recibo" tras el desbloqueo + seccion `/dashboard` de **Snippet HTML y guia SDK BYOK**.

## Fase 4 — Demo Interactiva, Pruebas Reales con Banco y Deploy
- **Todos:** Deploy publico (API en Railway/Render + Postgres en Neon/Supabase + Web en Vercel) para que `pey.mx` alcance el webhook por HTTPS.
- **SacoDePapas:** Prueba con cobro CoDi real desde app bancaria ($1-$5 MXN) verificando `claveRastreo` en vivo.
- **ByOswaldo65:** Pulir pagina de inicio con demo en vivo (Articulo $5 MXN + Drop con cupo limitado + Playground API $2 MXN mostrando el JSON `HTTP 402` y el desbloqueo en tiempo real).
- **Vakz03:** Hardening (rate limits basicos, manejo de errores, limpieza de logs y verificacion de anti-reuso).

## Fase 5 — Pitch, Video Demo y Entrega en pey.build
- **Todos:** Ensayar demo:
  1. Mostrar `HTTP 402 Payment Required` en vivo (navegador y `curl`).
  2. Pagar $5 MXN con CoDi real -> desbloqueo instantaneo en 2s con `claveRastreo`.
  3. Demostrar anti-compartir (copiar URL en incognito -> vuelve a salir `402`).
  4. Demostrar el SDK `@codi402/sdk` protegiendo un endpoint externo en 5 lineas (`curl` -> `402` -> pago -> `200 OK`).
