# Codi402

Gateway y middleware **HTTP 402 Payment Required** en pesos mexicanos (MXN) sobre **CoDi / pey** (`pey.build`).
Habilita micropagos web y de APIs ($1 a $8,000 MXN) con **0% de comision**, sin crear cuentas, sin suscripciones, cero custodia de dinero y con tokens criptograficos anti-compartir.

## Estructura del Monorepo

```text
packages/shared   -> Contratos Zod, headers HTTP 402 y rutas canonicas (fuente unica de verdad)
packages/sdk      -> Middleware open-source HTTP 402 BYOK (createCodi402Middleware) + snippet HTML
apps/api          -> Fastify + TypeScript + Prisma + PostgreSQL (Motor 402, recursos, auth y pey/CoDi)
apps/web          -> Next.js App Router + cliente tipado (Panel creador, paywall /p/[slug] y demo)
docs/             -> Contratos HTTP (api.md) y plan de ejecucion por fases (roadmap.md)
```

## Division de Responsabilidades

| Integrante | Track | Carpetas principales |
| --- | --- | --- |
| **ByOswaldo65** | Frontend | `apps/web/**` (consumiendo `@codi402/shared` y `apiClient`) |
| **SacoDePapas** | Backend pey/CoDi & Auth | `apps/api/src/modules/pey/**`, `apps/api/src/modules/auth/**` |
| **Vakz03** | Backend Core, Motor 402 & SDK | `packages/shared/**`, `packages/sdk/**`, `apps/api/src/modules/resources/**`, `apps/api/src/modules/gate/**` |

## Arranque Local Rapido

1. Copiar variables de entorno:
   ```bash
   cp .env.example .env
   ```
2. Levantar PostgreSQL local (o usar una `DATABASE_URL` de Neon/Supabase):
   ```bash
   docker compose up -d
   ```
3. Instalar dependencias, generar Prisma, crear tablas y cargar seed demo:
   ```bash
   npm install
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
4. Ejecutar API y Web en dos terminales:
   ```bash
   npm run dev:api   # http://localhost:4000
   npm run dev:web   # http://localhost:3000
   ```

## Datos Demo (Seed)

Define `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD` en tu `.env` local antes de correr `npm run db:seed` (no se guardan credenciales en el repositorio).

Recursos demo generados por el seed:
- `/p/guia-sat-freelancers-2026` (Articulo $5 MXN, pase 24h)
- `/p/plantilla-pitch-deck-mx` (Link privado $10 MXN, 1 uso)
- `/p/api-resumen-ejecutivo` (Endpoint API $2 MXN / llamada)
- `/p/acceso-drop-edicion-limitada` (Acceso anticipado $20 MXN, cupo `maxUnlocks: 50`)

## Regla de Contratos

Cualquier cambio en esquemas de entrada/salida, headers o rutas se hace primero en `packages/shared/src/` mediante PR corto para mantener sincronizados `apps/api`, `apps/web` y `packages/sdk`.
