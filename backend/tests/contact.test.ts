import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { SESv2Client } from "@aws-sdk/client-sesv2";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The handler reads its environment when the module loads, so set it before the import.
vi.hoisted(() => {
  process.env.AWS_REGION = "us-east-2";
  process.env.MESSAGES_TABLE = "messages";
  process.env.SENDER_EMAIL = "sender@example.com";
  process.env.NOTIFY_EMAIL = "me@example.com";
});

import { handler } from "../src/contact.js";

const valid = { name: "Ada", email: "ada@example.com", message: "Hello" };

const dbSend = vi.spyOn(DynamoDBDocumentClient.prototype, "send");
const sesSend = vi.spyOn(SESv2Client.prototype, "send");
const logError = vi.spyOn(console, "error");

async function post(body: unknown, overrides: Partial<APIGatewayProxyEventV2> = {}) {
  const event = { body: JSON.stringify(body), isBase64Encoded: false, ...overrides } as APIGatewayProxyEventV2;
  const res = (await handler(event)) as APIGatewayProxyStructuredResultV2;
  return { status: res.statusCode, body: JSON.parse(res.body ?? "{}") };
}

beforeEach(() => {
  dbSend.mockResolvedValue({} as never);
  sesSend.mockResolvedValue({} as never);
  logError.mockImplementation(() => {});
});

afterEach(() => vi.clearAllMocks());

describe("contact handler", () => {
  it("saves the message and emails it", async () => {
    expect(await post(valid)).toEqual({ status: 200, body: { ok: true } });

    expect(dbSend.mock.calls[0][0].input).toMatchObject({ TableName: "messages", Item: valid });
    expect(sesSend.mock.calls[0][0].input).toMatchObject({
      FromEmailAddress: "sender@example.com",
      Destination: { ToAddresses: ["me@example.com"] },
      ReplyToAddresses: ["ada@example.com"],
    });
    expect(logError).not.toHaveBeenCalled();
  });

  it("still succeeds when the email fails, and logs the alarm marker", async () => {
    sesSend.mockRejectedValue(new Error("SES is down") as never);

    expect(await post(valid)).toEqual({ status: 200, body: { ok: true } });
    expect(dbSend).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith("CONTACT_EMAIL_FAILED", expect.objectContaining({ id: expect.any(String) }));
  });

  it("returns 500 and sends no email when the message can't be saved", async () => {
    dbSend.mockRejectedValue(new Error("DynamoDB is down") as never);

    expect((await post(valid)).status).toBe(500);
    expect(sesSend).not.toHaveBeenCalled();
    expect(logError).toHaveBeenCalledWith("CONTACT_SAVE_FAILED", expect.anything());
  });

  it("rejects invalid input without saving or emailing", async () => {
    expect((await post({ ...valid, email: "nope" })).status).toBe(400);
    expect(dbSend).not.toHaveBeenCalled();
    expect(sesSend).not.toHaveBeenCalled();
  });

  it("pretends to succeed for bots", async () => {
    expect((await post({ ...valid, company: "Spam Inc" })).status).toBe(200);
    expect(dbSend).not.toHaveBeenCalled();
    expect(sesSend).not.toHaveBeenCalled();
  });

  it("decodes base64 bodies", async () => {
    const body = Buffer.from(JSON.stringify(valid)).toString("base64");
    expect((await post(null, { body, isBase64Encoded: true })).status).toBe(200);
    expect(dbSend.mock.calls[0][0].input).toMatchObject({ Item: valid });
  });

  it("keeps the email subject on one line", async () => {
    await post({ ...valid, name: "Ada\r\nLovelace" });
    expect(sesSend.mock.calls[0][0].input).toMatchObject({
      Content: { Simple: { Subject: { Data: "Portfolio message from Ada Lovelace" } } },
    });
  });
});
