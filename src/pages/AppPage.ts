import { APIRequestContext, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class AppPage extends BasePage {
  protected readonly request: APIRequestContext;

  constructor(page: Page, request: APIRequestContext) {
    super(page);
    this.request = request;
  }
}
