import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import inventoryData from "@fixtures/inventoryData.json";
import loginData from "@fixtures/loginData.json";

test.describe("Header Page Tests", () => {
  let appPage: AppPage;

  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
    await appPage.loginPage.open();
    await appPage.loginPage.login(
      process.env.STANDARD_USER!,
      process.env.STANDARD_PASSWORD!,
    );
  });

  test("Verify Burger Menu opens and closes", async () => {
    await appPage.headerPage.openBurgerMenu();
    await appPage.headerPage.verifyMenuOpen();
    await appPage.headerPage.closeBurgerMenu();
    await appPage.headerPage.verifyMenuClosed();
  });

  test("Verify 'All Items' link navigates to Inventory Page", async () => {
    // Start from the cart page, so landing on the inventory page proves the link works
    await appPage.headerPage.openCart();
    await appPage.inventoryPage.verifyCartPageOpened();
    await appPage.headerPage.goToAllItems();
    await appPage.inventoryPage.verifyPageLoaded(inventoryData.pageTitle);
  });

  test("Verify 'About' link navigates to the Sauce Labs website", async () => {
    await appPage.headerPage.verifyAboutLinkUrl(inventoryData.aboutUrl);
  });

  test("Verify 'Logout' link logs the user out", { tag: "@smoke" }, async () => {
    await appPage.headerPage.logout();
    // Opening a protected page directly must be blocked once logged out
    await appPage.goToUrl("/inventory.html");
    await appPage.loginPage.verifyErrorMessage(
      loginData.errorMessages.inventoryAccessDenied,
    );
  });

  test("Verify 'Reset App State' link resets the application state", async () => {
    await appPage.inventoryPage.addToCart(inventoryData.products[0].name);
    await appPage.headerPage.verifyCartBadgeCount(1);
    await appPage.headerPage.resetAppState();
    await appPage.headerPage.verifyCartBadgeNotVisible();
  });
});
