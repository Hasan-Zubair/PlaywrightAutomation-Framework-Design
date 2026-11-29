import { APIRequestContext, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import {LoginPage} from "./auth/LoginPage";

export class AppPage extends BasePage {
  protected readonly request: APIRequestContext;

  constructor(page: Page, request: APIRequestContext) {
    super(page);
    this.request = request;
  }


  get loginPage(): LoginPage {
    return new LoginPage(this.page);
  }

}
