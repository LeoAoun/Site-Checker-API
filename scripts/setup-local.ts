import { SQSClient, CreateQueueCommand } from "@aws-sdk/client-sqs";
import { DynamoDBClient, CreateTableCommand } from "@aws-sdk/client-dynamodb";
import { S3Client, CreateBucketCommand } from "@aws-sdk/client-s3";

// Localstack configuration
const LOCALSTACK_ENDPOINT = process.env.LOCALSTACK_ENDPOINT || "http://localhost:4566";
const REGION = "us-east-1";

// AWS SDK client configuration
const clientConfig = {
  region: REGION,
  endpoint: LOCALSTACK_ENDPOINT,
  credentials: {
    accessKeyId: "test",
    secretAccessKey: "test",
  },
};

// Clients for SQS, DynamoDB, and S3
const sqsClient = new SQSClient(clientConfig);
const dynamoClient = new DynamoDBClient(clientConfig);
const s3Client = new S3Client({
  ...clientConfig,
  forcePathStyle: true,
});

async function setup() {
  console.log("Starting local AWS resources setup...\n");

  try {
    // Create the SQS queue
    await sqsClient.send(new CreateQueueCommand({ QueueName: "url-check-queue" }));
    console.log("Queue 'url-check-queue' created.");
  } catch (error: any) {
    if (error.name === "QueueAlreadyExists") {
      console.log("Queue 'url-check-queue' already exists.");
    } else {
      console.error("Error creating SQS queue:", error);
    }
  }

  try {
    // Create the DynamoDB table: CheckJobs
    await dynamoClient.send(
      new CreateTableCommand({
        TableName: "CheckJobs",
        AttributeDefinitions: [{ AttributeName: "jobId", AttributeType: "S" }],
        KeySchema: [{ AttributeName: "jobId", KeyType: "HASH" }],
        ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
      })
    );
    console.log("Table 'CheckJobs' created.");
  } catch (error: any) {
    if (error.name === "ResourceInUseException") {
      console.log("Table 'CheckJobs' already exists.");
    } else {
      console.error("Error creating table 'CheckJobs':", error);
    }
  }

  try {
    await dynamoClient.send(
      new CreateTableCommand({
        TableName: "CheckResults",
        AttributeDefinitions: [
          { AttributeName: "jobId", AttributeType: "S" },
          { AttributeName: "url", AttributeType: "S" },
        ],
        KeySchema: [
          { AttributeName: "jobId", KeyType: "HASH" },
          { AttributeName: "url", KeyType: "RANGE" },
        ],
        ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
      })
    );
    console.log("Table 'CheckResults' created.");
  } catch (error: any) {
    if (error.name === "ResourceInUseException") {
      console.log("Table 'CheckResults' already exists.");
    } else {
      console.error("Error creating table 'CheckResults':", error);
    }
  }

  try {
    // Create the S3 bucket (for bonus)
    await s3Client.send(new CreateBucketCommand({ Bucket: "site-checker-reports" }));
    console.log("Bucket S3 'site-checker-reports' created.");
  } catch (error: any) {
    if (error.name === "BucketAlreadyExists" || error.name === "BucketAlreadyOwnedByYou") {
      console.log("⚠️ Bucket S3 'site-checker-reports' already exists.");
    } else {
      console.error("Error creating S3 bucket:", error);
    }
  }

  console.log("\nSetup complete.");
}

// Execute the function
setup().catch(console.error);
