import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { createCheckBodySchema, getCheckParamsSchema } from "../schemas/check.js";

import { createCheckJob, getCheckJobStatus } from "../services/check.js";

type CreateCheckRequest = FastifyRequest<{
  Body: { urls: string[] };
}>;

type GetCheckRequest = FastifyRequest<{
  Params: { jobId: string };
}>;

export async function checkRoutes(app: FastifyInstance) {
  app.post(
    "/",
    {
      schema: {
        body: createCheckBodySchema,
        summary: "Create URL Check Job",
        description:
          "Submits a list of URLs for asynchronous checking. Immediately returns a job ID for querying.",
        tags: ["Checks"],
      },
    },
    async (request: CreateCheckRequest, reply: FastifyReply) => {
      const { urls } = request.body;

      try {
        const job = await createCheckJob(urls);
        return reply.status(202).send(job);
      } catch (error) {
        request.log.error(error, "Error creating check job");
        return reply.status(500).send({ error: "Internal server error" });
      }
    }
  );

  app.get(
    "/:jobId",
    {
      schema: {
        params: getCheckParamsSchema,
        summary: "Get URL Check Job Status",
        description:
          "Retrieves the status and results of a previously submitted URL check job using its job ID.",
        tags: ["Checks"],
      },
    },
    async (request: GetCheckRequest, reply: FastifyReply) => {
      const { jobId } = request.params;

      try {
        const status = await getCheckJobStatus(jobId);

        if (!status) {
          return reply.status(404).send({ error: "Job not found" });
        }

        return reply.status(200).send(status);
      } catch (error) {
        request.log.error(error, "Error fetching check job");
        return reply.status(500).send({ error: "Internal server error" });
      }
    }
  );
}
