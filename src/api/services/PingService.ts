import { APIRequestContext } from "@playwright/test";
import { ApiResult, Helper } from "@utils/Helper";

export class PingService {
  private readonly request: APIRequestContext;
  private readonly baseUrl: string;
  private readonly endpoints: { ping: string };

  constructor(request: APIRequestContext) {
    this.request = request;

    this.baseUrl = process.env.API_BASE_URL!;
    this.endpoints = {
      ping: `${this.baseUrl}/ping`,
    };
  }

  async healthCheck(
    headers: Record<string, string> = {},
  ): Promise<ApiResult<string>> {
    const response = await this.request.get(this.endpoints.ping, { headers });
    const responseBody = await Helper.safeParseJson<string>(response);
    return { response, body: responseBody };
  }

  // PING-01, 02 (invalid paths) and PING-04 to 06 (valid variations), paths come from apiData.json
  async healthCheckWithPath(path: string): Promise<ApiResult<string>> {
    const response = await this.request.get(`${this.baseUrl}${path}`);
    const responseBody = await Helper.safeParseJson<string>(response);
    return { response, body: responseBody };
  }
}
