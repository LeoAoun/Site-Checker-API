import Fastify from "fastify";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";

import { appRoutes } from "./routes/index.js";

export const app = Fastify({
  logger: true,
});

app.register(swagger, {
  openapi: {
    info: {
      title: "Site Checker API",
      description: "API for checking website availability and performance",
      version: "1.0.0",
    },
    servers: [
      {
        url: "http://localhost:3333",
        description: "Local server",
      },
    ],
  },
});

app.register(swaggerUI, {
  routePrefix: "/docs",
  uiConfig: {
    docExpansion: "list",
    deepLinking: false,
  },
});

// Register our route plugin
app.register(appRoutes, { prefix: "/v1" });
