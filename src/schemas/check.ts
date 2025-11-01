export const createCheckBodySchema = {
  type: "object",
  properties: {
    urls: {
      type: "array",
      items: { type: "string", format: "uri" },
      minItems: 1,
    },
  },
  required: ["urls"],
} as const;

export const getCheckParamsSchema = {
  type: "object",
  properties: {
    jobId: { type: "string", format: "uuid" },
  },
  required: ["jobId"],
} as const;
