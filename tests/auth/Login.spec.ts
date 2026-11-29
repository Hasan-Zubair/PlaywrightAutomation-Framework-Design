import {test} from "@playwright/test";
import {AppPage} from "../../src/pages/AppPage";

test.describe("Login Page Tests", () => {


    let appPage: AppPage;

    test.beforeEach(async ({ page, request }) => {
        appPage = new AppPage(page, request);
        
    })

    test("Verify Login Page Title", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.verifyTitle();
    })

    test("Verify Empty username and password error message", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.login("", "");
        await appPage.loginPage.verifyErrorMessage("Epic sadface: Username is required");
    })

    test("Verify Empty password error message", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.login("standard_user", "");
        await appPage.loginPage.verifyErrorMessage("Epic sadface: Password is required");
    })

    test("Verify Empty username error message", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.login("", "secret_sauce");
        await appPage.loginPage.verifyErrorMessage("Epic sadface: Username is required");
    })

    test("Verify Wrong password error message", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.login("standard_user", "wrong_password");
        await appPage.loginPage.verifyErrorMessage("Epic sadface: Username and password do not match any user in this service");
    })

    test("Verify Wrong username error message", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.login("wrong_username", "secret_sauce");
        await appPage.loginPage.verifyErrorMessage("Epic sadface: Username and password do not match any user in this service");
    })

    test("Locked out user error message", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.login("locked_out_user", "secret_sauce");
        await appPage.loginPage.verifyErrorMessage("Epic sadface: Sorry, this user has been locked out.");
    })


    test("Correct Credentials in wrong case should not allow login", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.login("STANDARD_USER", "SECRET_SAUCE");
        await appPage.loginPage.verifyErrorMessage("Epic sadface: Username and password do not match any user in this service");
    })

    test("Verify Successful Login with correct credentials", async () => {
        await appPage.loginPage.open();
        await appPage.loginPage.login("standard_user", "secret_sauce");
        await appPage.loginPage.verifySuccessfulLogin();
    })
})