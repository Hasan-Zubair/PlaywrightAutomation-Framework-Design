import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";

test.describe("Ping API Tests", () => {
  let appPage: AppPage;

  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
  });

  // ==================== NEGATIVE ====================

  //PING-01, PING-02: unknown and misspelled paths return 404
  test("Verify unknown ping paths return Not Found", async () => {
    await appPage.pingFlow.healthCheckNegative();
  });

  // ==================== POSITIVE ====================

  //PING-03: the API is up
  test("Verify health check returns Created", async () => {
    await appPage.pingFlow.healthCheckPositive();
  });

  //PING-04 to PING-06: trailing slash, query string and uppercase path are accepted
  test("Verify health check path variations return Created", async () => {
    await appPage.pingFlow.healthCheckWithPathPositive();
  });

  //PING-07: Accept application/json still returns text/plain
  test("Verify health check ignores the Accept JSON header", async () => {
    await appPage.pingFlow.healthCheckWithAcceptJsonPositive();
  });
});
