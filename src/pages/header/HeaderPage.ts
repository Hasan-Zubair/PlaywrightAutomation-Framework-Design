import { Locator, expect, Page } from "@playwright/test";
import { BasePage } from "../BasePage";

export class HeaderPage extends BasePage {
  private readonly burgerMenuButton: Locator;
  private readonly burgerMenuCloseButton: Locator;
  private readonly allItemsLink: Locator;
  private readonly aboutLink: Locator;
  private readonly logoutLink: Locator;
  private readonly resetAppStateLink: Locator;

  constructor(page: Page) {
    super(page);
    this.burgerMenuButton = page.locator(
      '//button[@id="react-burger-menu-btn"]',
    );
    this.burgerMenuCloseButton = page.locator(
      '//button[@id="react-burger-cross-btn"]',
    );
    this.allItemsLink = page.locator('//a[@data-test="inventory-sidebar-link"]');
    this.aboutLink = page.locator('//a[@data-test="about-sidebar-link"]');
    this.logoutLink = page.locator('//a[@data-test="logout-sidebar-link"]');
    this.resetAppStateLink = page.locator(
      '//a[@data-test="reset-sidebar-link"]',
    );
  }

  //Method to open the burger menu and verify the button state changes to "Close Menu"
  async openBurgerMenu(): Promise<void> {
    await this.burgerMenuButton.click();
    await expect(this.burgerMenuCloseButton).toBeVisible();
  }

  //Method to close the burger menu and verify it is no longer shown
  async closeBurgerMenu(): Promise<void> {
    await this.burgerMenuCloseButton.click();
    await expect(this.burgerMenuCloseButton).toBeHidden();
  }

  //TC 18: Method to open the menu and click "All Items"
  async goToAllItems(): Promise<void> {
    await this.openBurgerMenu();
    await this.allItemsLink.click();
  }

  //TC 19: Method to verify the "About" link points to the expected URL
  async verifyAboutLinkUrl(): Promise<void> {
    await this.openBurgerMenu();
    await this.aboutLink.click();
    await expect(this.page).toHaveURL(/saucelabs\.com/);
  }

  //TC 20: Method to open the menu and click "Logout"
  async logout(): Promise<void> {
    await this.openBurgerMenu();
    await this.logoutLink.click();
  }

  //TC 21: Method to open the menu and click "Reset App State"
  async resetAppState(): Promise<void> {
    await this.openBurgerMenu();
    await this.resetAppStateLink.click();
  }
}
