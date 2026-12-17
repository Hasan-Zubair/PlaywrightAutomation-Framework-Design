import { APIRequestContext } from "@playwright/test";
import { PingService } from "@api/services/PingService";
import { PingAssertions as Assertions } from "@api/assertions/PingAssertions";
import apiData from "@fixtures/factories/apiData.json";

export class PingFlow {
  private readonly api: PingService;

  constructor(request: APIRequestContext) {
    this.api = new PingService(request);
  }

  // PING-01, PING-02: unknown and misspelled paths return 404
  async healthCheckNegative(): Promise<void> {
    console.log(
      "-------------------------------Health Check (Negative Only)---------------------------",
    );

    for (const invalidPath of apiData.ping.invalidPaths) {
      console.log(
        `\x1b[1m${invalidPath.id} ${invalidPath.case}:\x1b[0m`,
        invalidPath.path,
      );
      const { response, body } = await this.api.healthCheckWithPath(
        invalidPath.path,
      );
      console.log("\x1b[1mHealth Check Response:\x1b[0m", body);
      Assertions.verifyNotFound(response, body, apiData.ping.notFound);
    }
  }

  // PING-03: the API is up
  async healthCheckPositive(): Promise<void> {
    console.log(
      "-------------------------------Health Check (Positive Only)---------------------------",
    );

    const { response, body } = await this.api.healthCheck();
    console.log("\x1b[1mHealth Check Response:\x1b[0m", body);
    Assertions.verifyHealthy(response, body, apiData.ping.healthy);
  }

  // PING-04 to PING-06: trailing slash, query string and uppercase path still return 201
  async healthCheckWithPathPositive(): Promise<void> {
    console.log(
      "-------------------------------Health Check Path Variations (Positive Only)---------------------------",
    );

    for (const validPath of apiData.ping.validPaths) {
      console.log(
        `\x1b[1m${validPath.id} ${validPath.case}:\x1b[0m`,
        validPath.path,
      );
      const { response, body } = await this.api.healthCheckWithPath(
        validPath.path,
      );
      console.log("\x1b[1mHealth Check Response:\x1b[0m", body);
      Assertions.verifyHealthy(response, body, apiData.ping.healthy);
    }
  }

  // PING-07: Accept: application/json still returns text/plain
  async healthCheckWithAcceptJsonPositive(): Promise<void> {
    console.log(
      "-------------------------------Health Check With Accept JSON (Positive Only)---------------------------",
    );

    const { response, body } = await this.api.healthCheck(
      apiData.ping.acceptJson.headers,
    );
    console.log("\x1b[1mHealth Check Response:\x1b[0m", body);
    Assertions.verifyHealthy(response, body, apiData.ping.healthy);
  }

  // Negatives first, then all positives
  async healthCheckAll(): Promise<void> {
    await this.healthCheckNegative();
    await this.healthCheckPositive();
    await this.healthCheckWithPathPositive();
    await this.healthCheckWithAcceptJsonPositive();
  }
}
