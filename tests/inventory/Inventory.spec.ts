import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import inventoryData from "@data/inventoryData.json";



test.describe("Inventory Page Tests", () => {
    let appPage: AppPage;

    test.beforeEach(async ({ page, request }) => {
        appPage = new AppPage(page, request);
        await appPage.loginPage.open();
        await appPage.loginPage.login("standard_user", "secret_sauce");
    })

})