import { APIRequestContext, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import {LoginPage} from "./auth/LoginPage";
import {InventoryPage} from "./inventory/InventoryPage";
import {HeaderPage} from "./header/HeaderPage";

export class AppPage extends BasePage {
  protected readonly request: APIRequestContext;

  constructor(page: Page, request: APIRequestContext) {
    super(page);
    this.request = request;
  }


  get loginPage(): LoginPage {
    return new LoginPage(this.page);
  }

  get inventoryPage(): InventoryPage {
    return new InventoryPage(this.page);
  }

  get headerPage(): HeaderPage {
    return new HeaderPage(this.page);
  }

}
