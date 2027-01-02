import { randomUUID } from "node:crypto";
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { json } from "./http.js";
import { validateContact, type ContactMessage } from "./validate.js";

// Created once per Lambda container and reused across invocations.
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ses = new SESv2Client({});

const { MESSAGES_TABLE, SENDER_EMAIL, NOTIFY_EMAIL } = process.env;

// Give up on a slow email well before the Lambda timeout (see infra/main/api.tf),
// so the visitor still gets a response for a message that was saved.
const EMAIL_TIMEOUT_MS = 4000;

/**
 * POST /contact: saves the message to DynamoDB, then emails it to me through SES.
 *
 * The database is the source of truth. Once the message is saved the request has
 * succeeded, so a failed email is logged instead of being reported to the visitor,
 * who would otherwise resend it and create duplicates.
 *
 * The CONTACT_*_FAILED log markers trigger an alarm (see infra/main/alarms.tf).
 */
export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const body = event.isBase64Encoded && event.body ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
  const result = validateContact(body);
  if (!result.ok) return json(400, { error: result.error });

  // Pretend success for bots so they don't retry, but don't store or send anything.
  if (result.isBot) return json(200, { ok: true });

  const id = randomUUID();
  const createdAt = new Date().toISOString();

  try {
    await db.send(
      new PutCommand({
        TableName: MESSAGES_TABLE,
        Item: { id, createdAt, ...result.value, sourceIp: event.requestContext?.http?.sourceIp },
      }),
    );
  } catch (err) {
    console.error("CONTACT_SAVE_FAILED", { id, err });
    return json(500, { error: "Could not send your message. Please try again later." });
  }

  try {
    await sendNotification(result.value, createdAt);
  } catch (err) {
    console.error("CONTACT_EMAIL_FAILED", { id, err });
  }

  return json(200, { ok: true });
}

async function sendNotification({ name, email, message }: ContactMessage, createdAt: string): Promise<void> {
  await ses.send(
    new SendEmailCommand({
      FromEmailAddress: SENDER_EMAIL,
      Destination: { ToAddresses: [NOTIFY_EMAIL!] },
      ReplyToAddresses: [email],
      Content: {
        Simple: {
          // Subjects must be a single line.
          Subject: { Data: `Portfolio message from ${name.replace(/\s+/g, " ")}` },
          Body: { Text: { Data: `From: ${name} <${email}>\nReceived: ${createdAt}\n\n${message}` } },
        },
      },
    }),
    { abortSignal: AbortSignal.timeout(EMAIL_TIMEOUT_MS) },
  );
}
