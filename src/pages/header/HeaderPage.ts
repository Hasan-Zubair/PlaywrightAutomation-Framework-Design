import { Locator, expect, Page } from "@playwright/test";
import { BasePage } from "../BasePage";

export class HeaderPage extends BasePage {
  private readonly burgerMenuButton: Locator;
  private readonly burgerMenuCloseButton: Locator;
  private readonly allItemsLink: Locator;
  private readonly aboutLink: Locator;
  private readonly logoutLink: Locator;
  private readonly resetAppStateLink: Locator;
  private readonly cartIcon: Locator;
  private readonly cartBadge: Locator;
  private readonly menuWrapper: Locator;

  constructor(page: Page) {
    super(page);
    this.burgerMenuButton = page.locator(
      '//button[@id="react-burger-menu-btn"]',
    );
    this.burgerMenuCloseButton = page.locator(
      '//button[@id="react-burger-cross-btn"]',
    );
    this.allItemsLink = page.locator(
      '//a[@data-test="inventory-sidebar-link"]',
    );
    this.aboutLink = page.locator('//a[@data-test="about-sidebar-link"]');
    this.logoutLink = page.locator('//a[@data-test="logout-sidebar-link"]');
    this.resetAppStateLink = page.locator(
      '//a[@data-test="reset-sidebar-link"]',
    );
    this.cartIcon = page.locator('//a[@data-test="shopping-cart-link"]');
    this.cartBadge = page.locator('//span[@data-test="shopping-cart-badge"]');
    this.menuWrapper = page.locator('//div[@class="bm-menu-wrap"]');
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

  //Method to verify the burger menu is open
  async verifyMenuOpen(): Promise<void> {
    await expect(this.menuWrapper).toHaveAttribute("aria-hidden", "false");
  }

  //Method to verify the burger menu is closed
  async verifyMenuClosed(): Promise<void> {
    await expect(this.menuWrapper).toHaveAttribute("aria-hidden", "true");
  }

  //TC 18: Method to open the menu and click "All Items"
  async goToAllItems(): Promise<void> {
    await this.openBurgerMenu();
    await this.allItemsLink.click();
  }

  //TC 19: Method to verify the "About" link points to the expected URL
  async verifyAboutLinkUrl(expectedUrl: string): Promise<void> {
    await this.openBurgerMenu();
    await expect(this.aboutLink).toHaveAttribute("href", expectedUrl);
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

  //Method to open the cart page by clicking the cart icon
  async openCart(): Promise<void> {
    await this.cartIcon.click();
  }

  //Method to verify the cart badge shows the expected number of items
  async verifyCartBadgeCount(expectedCount: number): Promise<void> {
    await expect(this.cartBadge).toHaveText(expectedCount.toString());
  }

  //Method to verify the cart badge is gone (the site removes it when the cart is empty)
  async verifyCartBadgeNotVisible(): Promise<void> {
    await expect(this.cartBadge).toBeHidden();
  }
}
