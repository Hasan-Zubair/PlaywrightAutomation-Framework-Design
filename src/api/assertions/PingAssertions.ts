import { APIResponse, expect } from "@playwright/test";
import { ExpectedTextResponse } from "@api/assertions/AuthAssertions";

export class PingAssertions {
  // PING-03 to PING-07: the API returns 201 instead of 200 for a health check, a known quirk of this API
  static verifyHealthy(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
    expect(response.headers()["content-type"]).toContain("text/plain");
  }

  // PING-01, PING-02: unknown or misspelled path
  static verifyNotFound(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }
}