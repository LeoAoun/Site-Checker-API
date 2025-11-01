import { FastifyInstance } from "fastify";

import { healthRoutes } from "./health.js";
import { checkRoutes } from "./check.js";

export async function appRoutes(app: FastifyInstance) {
  app.register(healthRoutes);
  app.register(checkRoutes, { prefix: "/checks" });
}
