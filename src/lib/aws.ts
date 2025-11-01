import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { SQSClient } from "@aws-sdk/client-sqs";
import { S3Client } from "@aws-sdk/client-s3";

const LOCALSTACK_ENDPOINT = process.env.LOCALSTACK_ENDPOINT || "http://localhost:4566";

const clientConfig = {
  region: "us-east-1",
  endpoint: LOCALSTACK_ENDPOINT,
  credentials: {
    accessKeyId: "test",
    secretAccessKey: "test",
  },
};

export const sqsClient = new SQSClient(clientConfig);
export const dynamoClient = new DynamoDBClient(clientConfig);
export const s3Client = new S3Client({
  ...clientConfig,
  forcePathStyle: true,
});

export function getQueueUrl(queueName: string): string {
  return `${LOCALSTACK_ENDPOINT}/000000000000/${queueName}`;
}
