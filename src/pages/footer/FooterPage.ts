import { Locator, expect, Page } from "@playwright/test";
import { BasePage } from "../BasePage";

export interface SocialLink {
  name: string;
  testId: string;
  url: string;
}

export class FooterPage extends BasePage {
  private readonly footer: Locator;
  private readonly copyrightText: Locator;

  constructor(page: Page) {
    super(page);
    this.footer = page.locator('//footer[@data-test="footer"]');
    this.copyrightText = page.locator('//div[@data-test="footer-copy"]');
  }

  private getSocialLink(testId: string): Locator {
    return this.footer.locator(`//a[@data-test="${testId}"]`);
  }

  async verifyFooterIsVisible(): Promise<void> {
    await expect(this.footer).toBeVisible();
  }

  //The copyright line contains the year, so check only the part that doesn't change
  async verifyCopyrightText(expectedText: string): Promise<void> {
    await expect(this.copyrightText).toContainText(expectedText);
  }

  //Checks the link is shown, points to the expected URL and opens in a new tab
  async verifySocialLink(socialLink: SocialLink): Promise<void> {
    const socialLinkLocator = this.getSocialLink(socialLink.testId);
    await expect(socialLinkLocator).toBeVisible();
    await expect(socialLinkLocator).toHaveAttribute("href", socialLink.url);
    await expect(socialLinkLocator).toHaveAttribute("target", "_blank");
  }
}
