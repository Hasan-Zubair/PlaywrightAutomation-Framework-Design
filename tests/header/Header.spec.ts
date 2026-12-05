import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import inventoryData from "@data/inventoryData.json";
import loginData from "@data/loginData.json";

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
    await appPage.inventoryPage.header.openBurgerMenu();
    await appPage.inventoryPage.header.verifyMenuOpen();
    await appPage.inventoryPage.header.closeBurgerMenu();
    await appPage.inventoryPage.header.verifyMenuClosed();
  });

  test("Verify 'All Items' link navigates to Inventory Page", async () => {
    // Start from the cart page, so landing on the inventory page proves the link works
    await appPage.inventoryPage.header.openCart();
    await appPage.inventoryPage.verifyCartPageOpened();
    await appPage.inventoryPage.header.goToAllItems();
    await appPage.inventoryPage.verifyPageLoaded(inventoryData.pageTitle);
  });

  test("Verify 'About' link navigates to the Sauce Labs website", async () => {
    await appPage.inventoryPage.header.verifyAboutLinkUrl(inventoryData.aboutUrl);
  });

  test("Verify 'Logout' link logs the user out", async () => {
    await appPage.inventoryPage.header.logout();
    // Opening a protected page directly must be blocked once logged out
    await appPage.goToUrl("/inventory.html");
    await appPage.loginPage.verifyErrorMessage(
      loginData.errorMessages.inventoryAccessDenied,
    );
  });

  test("Verify 'Reset App State' link resets the application state", async () => {
    await appPage.inventoryPage.addToCart(inventoryData.products[0].name);
    await appPage.inventoryPage.header.verifyCartBadgeCount(1);
    await appPage.inventoryPage.header.resetAppState();
    await appPage.inventoryPage.header.verifyCartBadgeNotVisible();
  });
});
