import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "../BasePage";

export class LoginPage extends BasePage {
  private readonly userNameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;
  private readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.userNameInput = page.locator('//input[@id="user-name"]');
    this.passwordInput = page.locator('//input[@id="password"]');
    this.loginButton = page.locator('//input[@data-test="login-button"]');
    this.errorMessage = page.locator('//h3[@data-test="error"]');
  }


  
  //open the login page
  async open(): Promise<void> {
    await this.goToUrl("/");
  }


  //verify the title of the page
  async verifyTitle(): Promise<void> {
    await expect(this.page).toHaveTitle("Swag Labs");
  }

  //Error message verification method
  async verifyErrorMessage(expectedMessage: string): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toHaveText(expectedMessage);
  }



  //Login method to perform login action
  async login(username: string, password: string): Promise<void> {
    await this.type(this.userNameInput, username);
    await this.type(this.passwordInput, password);
    await this.click(this.loginButton);
  }


  //Method to verify if the user is logged in successfully by checking the URL
  async verifySuccessfulLogin(): Promise<void> {
    await expect(this.page).toHaveURL(/inventory\.html/);
  }


}
