import { env } from "./config/env.js";
import { buildApp } from "./app.js";

async function start() {
  const app = await buildApp();
  const port = env.PORT ?? env.API_PORT;

  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.on(signal, async () => {
      await app.close();
      process.exit(0);
    });
  }

  try {
    await app.listen({ port, host: "0.0.0.0" });
    app.log.info(`Codi402 API corriendo en http://0.0.0.0:${port} (PEY_MODE=${env.PEY_MODE})`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
