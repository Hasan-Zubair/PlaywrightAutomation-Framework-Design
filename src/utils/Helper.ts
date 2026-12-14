import { APIResponse } from "@playwright/test";

export interface ApiResult<T> {
  response: APIResponse;
  body: T;
}

export class Helper {
  static async safeParseJson<T>(response: APIResponse): Promise<T> {
    const responseText = await response.text();
    const contentType = response.headers()["content-type"] ?? "";

    if (!contentType.includes("application/json")) {
      return responseText as T;
    }
    try {
      return JSON.parse(responseText) as T;
    } catch {
      throw new Error(
        `Expected JSON response but got HTTP ${response.status()} with body:\n${responseText.substring(0, 500)}`,
      );
    }
  }
}
