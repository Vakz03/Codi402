import { config as loadEnv } from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

loadEnv();
loadEnv({ path: "../../.env" });

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password || password.length < 8) {
    console.error(
      "Define SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD (min. 8 caracteres) en .env antes de ejecutar db:seed.",
    );
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const creator = await prisma.creator.upsert({
    where: { email },
    update: {},
    create: {
      creatorName: "Codi402 Demo Studio",
      email,
      passwordHash,
      clabe: null,
    },
  });

  await prisma.resource.upsert({
    where: { slug: "guia-sat-freelancers-2026" },
    update: { priceCents: 1 },
    create: {
      creatorId: creator.id,
      slug: "guia-sat-freelancers-2026",
      title: "Guia Practica RESICO & Facturacion 2026 (MX)",
      description: "Checklist accionable para declarar sin contador en 15 minutos.",
      previewText:
        "En Mexico, el Regimen Simplificado de Confianza (RESICO) permite pagar entre 1% y 2.5% de ISR... Desbloquea la guia completa por $0.01 MXN (demo CoDi real) sin crear cuenta.",
      type: "ARTICLE",
      accessMode: "TIME_PASS",
      passDurationHours: 24,
      priceCents: 1,
      contentMarkdown: `# Guia Practica RESICO 2026

1. **Verifica tu constancia de situacion fiscal** con regimen 626 activo.
2. **Emite CFDI 4.0** antes del cierre de mes con metodo PUE cuando recibas pagos CoDi/SPEI.
3. **Deduce gastos indispensables** para acreditar IVA 16% antes del dia 17.

Gracias por desbloquear este contenido via **Codi402** con 0% de comision.`,
    },
  });

  await prisma.resource.upsert({
    where: { slug: "plantilla-pitch-deck-mx" },
    update: { priceCents: 1 },
    create: {
      creatorId: creator.id,
      slug: "plantilla-pitch-deck-mx",
      title: "Plantilla Notion + Figma: Pitch Deck FinTech MX",
      description: "Enlace privado a la carpeta editable con 14 slides probados.",
      previewText: "Acceso directo sin suscripciones ni registros. Pago unico de $0.01 MXN via CoDi (demo real).",
      type: "LINK",
      accessMode: "ONE_TIME",
      passDurationHours: 24,
      priceCents: 1,
      targetUrl: "https://pey.build/",
    },
  });

  await prisma.resource.upsert({
    where: { slug: "api-resumen-ejecutivo" },
    update: { priceCents: 1 },
    create: {
      creatorId: creator.id,
      slug: "api-resumen-ejecutivo",
      title: "Endpoint Protegido: Analizador de Texto ($0.01 MXN / llamada)",
      description: "Demo de API monetizada por peticion con protocolo HTTP 402 + CoDi.",
      previewText: "Ideal para probar micropagos de $0.01 MXN directo con CoDi sin comisiones.",
      type: "API_ENDPOINT",
      accessMode: "ONE_TIME",
      passDurationHours: 1,
      priceCents: 1,
    },
  });

  await prisma.resource.upsert({
    where: { slug: "acceso-drop-edicion-limitada" },
    update: { priceCents: 1 },
    create: {
      creatorId: creator.id,
      slug: "acceso-drop-edicion-limitada",
      title: "Acceso Anticipado: Drop Edicion Limitada (50 lugares)",
      description:
        "Pase anti-bots con cupo garantizado bonificable en tu compra final.",
      previewText:
        "Solo 50 accesos disponibles. Paga $0.01 MXN via CoDi (0% comision) para desbloquear el enlace privado del lanzamiento y tu codigo bonificable.",
      type: "LINK",
      accessMode: "ONE_TIME",
      passDurationHours: 24,
      priceCents: 1,
      maxUnlocks: 50,
      targetUrl: "https://pey.build/",
    },
  });

  await prisma.resource.upsert({
    where: { slug: "drop-agotado-demo" },
    update: { priceCents: 1, maxUnlocks: 1, unlockCount: 1 },
    create: {
      creatorId: creator.id,
      slug: "drop-agotado-demo",
      title: "Drop Edicion Limitada — Cupo Agotado (Demo 410 SOLD_OUT)",
      description:
        "Recurso de demostracion con cupo completo (1/1) para validar HTTP 410 SOLD_OUT.",
      previewText:
        "Este recurso alcanzo su limite de accesos y rechaza nuevos cobros con HTTP 410 SOLD_OUT.",
      type: "LINK",
      accessMode: "ONE_TIME",
      passDurationHours: 24,
      priceCents: 1,
      maxUnlocks: 1,
      unlockCount: 1,
      targetUrl: "https://pey.build/",
    },
  });

  console.log("Seed Codi402 listo:");
  console.log(`  Creator creado/verificado: ${email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
