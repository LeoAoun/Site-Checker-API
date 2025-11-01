import { app } from "./app.js";

const PORT = 3333;

const start = async () => {
  try {
    await app.listen({ port: PORT, host: "0.0.0.0" });
    app.log.info(`Server running at http://localhost:${PORT}`);
    app.log.info(`Documentation (Swagger) at http://localhost:${PORT}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
