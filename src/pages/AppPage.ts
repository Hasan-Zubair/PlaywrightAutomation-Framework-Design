import { APIRequestContext, Page } from "@playwright/test";
import { BasePage } from "./BasePage";
import { LoginPage } from "./auth/LoginPage";
import { InventoryPage } from "./inventory/InventoryPage";
import { HeaderPage } from "./header/HeaderPage";
import { FooterPage } from "./footer/FooterPage";
import { ProductDetailsPage } from "./product/ProductDetailsPage";
import { AuthFlow } from "@api/flows/AuthFlow";
import { PingFlow } from "@api/flows/PingFlow";
import { BookingFlow } from "@api/flows/BookingFlow";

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

  get footerPage(): FooterPage {
    return new FooterPage(this.page);
  }

  get productDetailsPage(): ProductDetailsPage {
    return new ProductDetailsPage(this.page);
  }

  get authFlow(): AuthFlow {
    return new AuthFlow(this.request);
  }

  get pingFlow(): PingFlow {
    return new PingFlow(this.request);
  }

  get bookingFlow(): BookingFlow {
    return new BookingFlow(this.request);
  }
}
