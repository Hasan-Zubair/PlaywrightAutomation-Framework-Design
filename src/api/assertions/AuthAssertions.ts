import { APIResponse, expect } from "@playwright/test";
import { AuthResponse } from "@api/services/AuthService";

// Expected values for the text-response cases, read from apiData.json
export interface ExpectedTextResponse {
  expectedStatus: number;
  expectedText: string;
}

export class AuthAssertions {
  static verifyBadCredentials(
    response: APIResponse,
    body: AuthResponse,
    expectedReason: string,
  ): void {
    expect(response.status()).toBe(200);
    expect(body.reason).toBe(expectedReason);
    expect(body).not.toHaveProperty("token");
    expect(Object.keys(body)).toHaveLength(1);
  }

  static verifyBadRequest(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }

  static verifyNotFound(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }

  static verifyTokenCreated(response: APIResponse, body: AuthResponse): void {
    expect(response.status()).toBe(200);
    expect(body.token).toMatch(/^[a-f0-9]+$/);
    expect(body).not.toHaveProperty("reason");
    expect(Object.keys(body)).toHaveLength(1);
  }

  static verifyTokensAreDifferent(
    firstToken: string,
    secondToken: string,
  ): void {
    expect(firstToken).not.toBe(secondToken);
  }
}
