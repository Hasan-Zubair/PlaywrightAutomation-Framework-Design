import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import { InvalidLogin } from "@pages/auth/LoginPage";
import { CsvReader } from "@utils/CsvReader";
import inventoryData from "@fixtures/inventoryData.json";

// Negative login cases come from a CSV file: one row = one test
const invalidLogins = new CsvReader().read<InvalidLogin>("invalidLogins.csv");

test.describe("Login Page Tests", () => {
    let appPage: AppPage;

    test.beforeEach(async ({ page, request }) => {
        appPage = new AppPage(page, request);
        await appPage.loginPage.open();
    })

    test("Verify Login Page Title", async () => {
        await appPage.loginPage.verifyTitle();
    })

    for (const { testName, username, password, expectedError } of invalidLogins) {
        test(testName, async () => {
            await appPage.loginPage.login(username, password);
            await appPage.loginPage.verifyErrorMessage(expectedError);
        })
    }

    test("Verify Successful Login with correct credentials", async () => {
        await appPage.loginPage.login(process.env.STANDARD_USER!, process.env.STANDARD_PASSWORD!);
        await appPage.inventoryPage.verifyPageLoaded(inventoryData.pageTitle);
    })
})
