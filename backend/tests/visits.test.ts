import type { APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { afterEach, describe, expect, it, vi } from "vitest";

// The handler reads its environment when the module loads, so set it before the import.
vi.hoisted(() => {
  process.env.AWS_REGION = "us-east-2";
  process.env.STATS_TABLE = "stats";
});

import { handler } from "../src/visits.js";

const dbSend = vi.spyOn(DynamoDBDocumentClient.prototype, "send");

afterEach(() => vi.clearAllMocks());

describe("visits handler", () => {
  it("increments the counter and returns the new total", async () => {
    dbSend.mockResolvedValue({ Attributes: { count: 42 } } as never);

    const res = (await handler()) as APIGatewayProxyStructuredResultV2;
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body!)).toEqual({ count: 42 });
    expect(dbSend.mock.calls[0][0].input).toMatchObject({ TableName: "stats", Key: { id: "visits" } });
  });

  it("returns 500 when the update fails", async () => {
    dbSend.mockRejectedValue(new Error("DynamoDB is down") as never);
    vi.spyOn(console, "error").mockImplementation(() => {});

    const res = (await handler()) as APIGatewayProxyStructuredResultV2;
    expect(res.statusCode).toBe(500);
  });
});
