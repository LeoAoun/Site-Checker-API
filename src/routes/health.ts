import { FastifyInstance } from "fastify";

export async function healthRoutes(app: FastifyInstance) {
  app.get(
    "/health",
    {
      schema: {
        summary: "Check API Health",
        description: "Responds with 'status: ok' if the API is up.",
        tags: ["Health"],
      },
    },
    async (request, reply) => {
      return reply.status(200).send({ status: "ok" });
    }
  );
}
