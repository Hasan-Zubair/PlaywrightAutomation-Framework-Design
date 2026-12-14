import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";

test.describe("Auth API Tests", () => {
  let appPage: AppPage;
  const username = process.env.API_USERNAME!;
  const password = process.env.API_PASSWORD!;

  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
  });

  //AUTH-01 to AUTH-15: wrong, empty, missing, null and wrongly typed credentials
  test("Verify authentication fails with invalid credentials", async () => {
    await appPage.authFlow.authenticateNegative();
  });

  //AUTH-16: malformed JSON body returns 400
  test("Verify malformed JSON body returns Bad Request", async () => {
    await appPage.authFlow.authenticateWithRawBodyNegative();
  });

  //AUTH-17: GET instead of POST returns 404
  test("Verify GET on the auth endpoint returns Not Found", async () => {
    await appPage.authFlow.getAuthNegative();
  });

  // ==================== POSITIVE ====================

  //AUTH-18: valid credentials return a token
  test("Verify authentication with valid credentials returns a token", async () => {
    await appPage.authFlow.authenticatePositive(username, password);
  });

  //AUTH-19: every login issues a new token
  test("Verify each authentication returns a new token", async () => {
    await appPage.authFlow.authenticateTwicePositive(username, password);
  });

  //AUTH-20: an unknown extra field in the body is ignored
  test("Verify an extra field in the body is ignored", async () => {
    await appPage.authFlow.authenticateWithExtraFieldPositive(
      username,
      password,
    );
  });
});
