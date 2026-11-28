import { Page, Locator } from "@playwright/test";

export class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goToUrl(url: string) : Promise<void> {
    await this.page.goto(url);
  }

  async click(locator: string | Locator): Promise<void> {
    if (typeof locator === "string") locator = this.page.locator(locator);
    await locator.click();
  }

  async type(locator: string | Locator, text: string): Promise<void> {
    if (typeof locator === "string") locator = this.page.locator(locator);
    await locator.fill(text);
  }

  async getPageTitle(): Promise<string> {
    return this.page.title();
  }

  async waitForPageLoad(
    waitUntil: "load" | "domcontentloaded" | "networkidle" = "load",
  ): Promise<void> {
    await this.page.waitForLoadState(waitUntil);
  }

  async reload(): Promise<void> {
    await this.page.reload();
    await this.waitForPageLoad();
  }

  currentUrl(): string {
    return this.page.url();
  }
}
