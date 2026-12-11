import { env } from "./config/env.js";
import { buildApp } from "./app.js";

async function start() {
  const app = await buildApp();
  try {
    await app.listen({ port: env.API_PORT, host: "0.0.0.0" });
    app.log.info(`Codi402 API corriendo en http://localhost:${env.API_PORT} (PEY_MODE=${env.PEY_MODE})`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
