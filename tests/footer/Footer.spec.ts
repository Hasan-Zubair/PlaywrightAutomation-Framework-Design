import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import footerData from "@fixtures/footerData.json";

test.describe("Footer Page Tests", () => {
  let appPage: AppPage;
  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
    await appPage.loginPage.open();
    await appPage.loginPage.login(
      process.env.STANDARD_USER!,
      process.env.STANDARD_PASSWORD!,
    );
  });

  //TC 23: Verify the footer and its copyright text are shown
  test("Verify footer is visible with the copyright text", async () => {
    await appPage.footerPage.verifyFooterIsVisible();
    await appPage.footerPage.verifyCopyrightText(footerData.copyrightText);
  });

  //TC 22: One test per social link from footerData.json
  for (const socialLink of footerData.socialLinks) {
    test(`Verify ${socialLink.name} social link`, async () => {
      await appPage.footerPage.verifySocialLink(socialLink);
    });
  }
});
