import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import loginData from "@fixtures/loginData.json";
import inventoryData from "@fixtures/inventoryData.json";

const { invalidLogins } = loginData;

test.describe("Login Page Tests", () => {
    let appPage: AppPage;

    test.beforeEach(async ({ page, request }) => {
        appPage = new AppPage(page, request);
        await appPage.loginPage.open();
    })

    test("Verify Login Page Title", async () => {
        await appPage.loginPage.verifyTitle();
    })

    test("Verify Empty username and password error message", async () => {
        const { username, password, expectedError } = invalidLogins.emptyUsernameAndPassword;
        await appPage.loginPage.login(username, password);
        await appPage.loginPage.verifyErrorMessage(expectedError);
    })

    test("Verify Empty password error message", async () => {
        const { username, password, expectedError } = invalidLogins.emptyPassword;
        await appPage.loginPage.login(username, password);
        await appPage.loginPage.verifyErrorMessage(expectedError);
    })

    test("Verify Empty username error message", async () => {
        const { username, password, expectedError } = invalidLogins.emptyUsername;
        await appPage.loginPage.login(username, password);
        await appPage.loginPage.verifyErrorMessage(expectedError);
    })

    test("Verify Wrong password error message", async () => {
        const { username, password, expectedError } = invalidLogins.wrongPassword;
        await appPage.loginPage.login(username, password);
        await appPage.loginPage.verifyErrorMessage(expectedError);
    })

    test("Verify Wrong username error message", async () => {
        const { username, password, expectedError } = invalidLogins.wrongUsername;
        await appPage.loginPage.login(username, password);
        await appPage.loginPage.verifyErrorMessage(expectedError);
    })

    test("Locked out user error message", async () => {
        const { username, password, expectedError } = invalidLogins.lockedOutUser;
        await appPage.loginPage.login(username, password);
        await appPage.loginPage.verifyErrorMessage(expectedError);
    })

    test("Correct Credentials in wrong case should not allow login", async () => {
        const { username, password, expectedError } = invalidLogins.wrongCaseCredentials;
        await appPage.loginPage.login(username, password);
        await appPage.loginPage.verifyErrorMessage(expectedError);
    })

    test("Verify Successful Login with correct credentials", { tag: "@smoke" }, async () => {
        await appPage.loginPage.login(process.env.STANDARD_USER!, process.env.STANDARD_PASSWORD!);
        await appPage.inventoryPage.verifyPageLoaded(inventoryData.pageTitle);
    })
})
