import http from "node:http";
import { createCodi402Middleware, type MinimalResponse } from "../src/index.js";

const PORT = Number(process.env.DEMO_PORT ?? 4100);
const MOCK_MODE = !process.env.PEY_API_KEY;

// 1. Inicializar middleware BYOK conectando directo a api.pey.mx con tu propia llave
const codi = createCodi402Middleware({
  peyApiKey: process.env.PEY_API_KEY ?? "pey_demo_mock",
  proofSecret:
    process.env.PROOF_SIGNING_SECRET ?? "demo-secret-codi402-byok-32-chars!",
  mockMode: MOCK_MODE,
});

// 2. Definir la proteccion HTTP 402 de la ruta ($2.00 MXN por llamada)
const protectReport = codi.protect({
  resourceKey: "api-reporte-demo",
  title: "Reporte Instantaneo ($2 MXN)",
  priceCents: 200,
  accessMode: "ONE_TIME",
});

function adaptNodeResponse(res: http.ServerResponse): MinimalResponse {
  const wrapper: MinimalResponse = {
    status(code: number) {
      res.statusCode = code;
      return wrapper;
    },
    setHeader(name: string, value: string) {
      res.setHeader(name, value);
    },
    json(body: unknown) {
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify(body, null, 2));
    },
  };
  return wrapper;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

  // Ruta protegida con HTTP 402 + CoDi
  if (req.method === "GET" && url.pathname === "/api/reporte") {
    const allowed = await protectReport(req, adaptNodeResponse(res));
    if (!allowed) return;

    res.statusCode = 200;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify(
        {
          ok: true,
          message: "Acceso concedido via HTTP 402 + CoDi",
          report: {
            generatedAt: new Date().toISOString(),
            commissionPaidMxn: 0,
          },
        },
        null,
        2,
      ),
    );
    return;
  }

  // Endpoint auxiliar solo en modo mock para simular el webhook de pey y emitir X-Payment-Proof
  if (
    MOCK_MODE &&
    req.method === "POST" &&
    url.pathname.startsWith("/codi402/mock-confirm/")
  ) {
    const paymentId = url.pathname.replace("/codi402/mock-confirm/", "").trim();
    const proofToken = codi.issueProof({
      paymentId,
      resourceKey: "api-reporte-demo",
      amountCents: 200,
      accessMode: "ONE_TIME",
    });
    res.statusCode = 200;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ ok: true, paymentId, proofToken }, null, 2));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ ok: false, error: "Not found" }));
});

server.listen(PORT, () => {
  console.log(
    `Servidor demo @codi402/sdk corriendo en http://localhost:${PORT} (mockMode=${MOCK_MODE})`,
  );
  console.log(`  1) curl -i http://localhost:${PORT}/api/reporte`);
});
