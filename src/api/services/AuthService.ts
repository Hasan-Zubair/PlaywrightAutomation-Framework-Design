import { APIRequestContext } from "@playwright/test";
import { ApiResult, Helper } from "../../utils/Helper";

/**
 *  Layer 1: API service for Restful-Booker authentication.
 * No assertions, no expect(). Just HTTP calls returning { response, body }.
 */

export interface AuthResponse {
  token?: string;
  reason?: string;
}

export class AuthService {
  private readonly request: APIRequestContext;
  private readonly baseUrl: string;
  private readonly endpoints: { auth: string };
  private readonly headers: Record<string, string>;

  constructor(request: APIRequestContext) {
    this.request = request;

    this.baseUrl = process.env.API_BASE_URL!;
    this.endpoints = {
      auth: `${this.baseUrl}/auth`,
    };
    this.headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }

  // AUTH-01 to AUTH-15, AUTH-18 to AUTH-20: body is sent exactly as given
  async authenticateWithBody(
    requestBody: Record<string, unknown>,
  ): Promise<ApiResult<AuthResponse>> {
    const response = await this.request.post(this.endpoints.auth, {
      data: requestBody,
      headers: this.headers,
    });
    const responseBody = await Helper.safeParseJson<AuthResponse>(response);
    return { response, body: responseBody };
  }

  // AUTH-16: a raw string is sent as-is, so a broken JSON body reaches the server
  async authenticateWithRawBody(rawBody: string): Promise<ApiResult<string>> {
    const response = await this.request.post(this.endpoints.auth, {
      data: rawBody,
      headers: this.headers,
    });
    const responseBody = await Helper.safeParseJson<string>(response);
    return { response, body: responseBody };
  }

  // AUTH-17: wrong HTTP method
  async getAuth(): Promise<ApiResult<string>> {
    const response = await this.request.get(this.endpoints.auth, {
      headers: this.headers,
    });
    const responseBody = await Helper.safeParseJson<string>(response);
    return { response, body: responseBody };
  }
}
