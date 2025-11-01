import { ReceiveMessageCommand, DeleteMessageCommand } from "@aws-sdk/client-sqs";
import { PutItemCommand } from "@aws-sdk/client-dynamodb";
import { marshall } from "@aws-sdk/util-dynamodb";

import { sqsClient, dynamoClient, getQueueUrl } from "./lib/aws.js";

const QUEUE_URL = getQueueUrl("url-check-queue");
const CHECK_RESULTS_TABLE = "CheckResults";

// Simulates a Lambda worker that processes messages from the SQS queue
async function processMessage(message: any) {
  console.log(`[Worker] Processing message: ${message.MessageId}`);

  const { jobId, urlToCheck } = JSON.parse(message.Body);

  if (!jobId || !urlToCheck) {
    throw new Error("Invalid SQS message: missing jobId or urlToCheck");
  }

  let statusCode: number;
  let status: "ONLINE" | "OFFLINE" | "ERROR";
  let responseTimeMs: number;

  try {
    const startTime = Date.now();
    const response = await fetch(urlToCheck, {
      signal: AbortSignal.timeout(5000), // 5 seconds timeout
    });

    responseTimeMs = Date.now() - startTime;
    statusCode = response.status;
    status = response.ok ? "ONLINE" : "OFFLINE";
  } catch (error: any) {
    console.warn(`[Worker] Error checking ${urlToCheck}: ${error.name}`);
    responseTimeMs = 0;
    statusCode = 0;
    status = "ERROR";
  }

  // Save the result to DynamoDB
  const resultItem = {
    jobId,
    url: urlToCheck,
    statusCode,
    status,
    responseTimeMs,
    checkedAt: new Date().toISOString(),
  };

  await dynamoClient.send(
    new PutItemCommand({
      TableName: CHECK_RESULTS_TABLE,
      Item: marshall(resultItem),
    })
  );

  console.log(`[Worker] Succeeded ${urlToCheck}: ${status}`);
}

// Main worker loop
async function startWorker() {
  console.log("[Worker] Worker started. Waiting for messages from SQS queue...");

  while (true) {
    try {
      // Receive messages from SQS
      const response = await sqsClient.send(
        new ReceiveMessageCommand({
          QueueUrl: QUEUE_URL,
          MaxNumberOfMessages: 5, // Get up to 5 messages at once
          WaitTimeSeconds: 20, // Long-polling
        })
      );

      if (!response.Messages || response.Messages.length === 0) {
        // No messages, go back to the start of the loop
        continue;
      }

      console.log(`[Worker] Received ${response.Messages.length} messages.`);

      // Process all received messages in parallel
      const processingPromises = response.Messages.map(async (message) => {
        try {
          await processMessage(message);

          // If successful, delete the message from the queue
          await sqsClient.send(
            new DeleteMessageCommand({
              QueueUrl: QUEUE_URL,
              ReceiptHandle: message.ReceiptHandle,
            })
          );
        } catch (err) {
          console.error("[Worker] Error processing message:", err);
        }
      });

      // Wait for all messages to be processed
      await Promise.allSettled(processingPromises);
    } catch (error) {
      // Wait 10s before trying again in case of critical failure
      console.error("[Worker] Critical error in loop:", error);
      await new Promise((res) => setTimeout(res, 10000));
    }
  }
}

startWorker();
