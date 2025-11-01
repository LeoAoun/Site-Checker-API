import { v4 as uuid } from "uuid";
import { PutItemCommand, GetItemCommand, QueryCommand } from "@aws-sdk/client-dynamodb";
import { SendMessageCommand } from "@aws-sdk/client-sqs";
import { marshall, unmarshall } from "@aws-sdk/util-dynamodb";

import { sqsClient, dynamoClient, getQueueUrl } from "../lib/aws.js";

const CHECK_JOBS_TABLE = "CheckJobs";
const CHECK_RESULTS_TABLE = "CheckResults";
const SQS_QUEUE_URL = getQueueUrl("url-check-queue");

export async function createCheckJob(urls: string[]) {
  const jobId = uuid();
  const requestedAt = new Date().toISOString();

  const jobItem = {
    jobId,
    status: "PENDING",
    requestedAt,
    totalUrls: urls.length,
  };

  const putJobCommand = new PutItemCommand({
    TableName: CHECK_JOBS_TABLE,
    Item: marshall(jobItem),
  });

  // Send messages to SQS for each URL
  const messageCommands = urls.map((url) => {
    const messageBody = {
      jobId,
      urlToCheck: url,
    };
    return sqsClient.send(
      new SendMessageCommand({
        QueueUrl: SQS_QUEUE_URL,
        MessageBody: JSON.stringify(messageBody),
      })
    );
  });

  await Promise.all([dynamoClient.send(putJobCommand), ...messageCommands]);

  return { jobId, status: "PENDING" };
}

export async function getCheckJobStatus(jobId: string) {
  // Query DynamoDB for the job
  const getJobCommand = new GetItemCommand({
    TableName: CHECK_JOBS_TABLE,
    Key: marshall({ jobId }),
  });

  // Query DynamoDB for results
  const queryResultsCommand = new QueryCommand({
    TableName: CHECK_RESULTS_TABLE,
    KeyConditionExpression: "jobId = :jobId",
    ExpressionAttributeValues: {
      ":jobId": { S: jobId },
    },
  });

  // Execute both commands in parallel
  const [jobResult, resultsResult] = await Promise.all([
    dynamoClient.send(getJobCommand),
    dynamoClient.send(queryResultsCommand),
  ]);

  if (!jobResult.Item) {
    return null;
  }

  // Unmarshall the results
  const job = unmarshall(jobResult.Item);
  const results = resultsResult.Items ? resultsResult.Items.map((item) => unmarshall(item)) : [];
  return { job, results };
}
