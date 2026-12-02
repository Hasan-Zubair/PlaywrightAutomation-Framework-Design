import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "../BasePage";

export interface Product {
  id: number;
  name: string;
  price: number;
}

export class InventoryPage extends BasePage {
  private readonly pageTitle: Locator;
  private readonly allProductCards: Locator;
  private readonly productNames: Locator;
  private readonly productPrices: Locator;
  private readonly productDescriptions: Locator;
  private readonly productImages: Locator;
  private readonly sortDropdown: Locator;
  private readonly cartIcon: Locator;
  private readonly cartBadge: Locator;

  constructor(page: Page) {
    super(page);
    this.pageTitle = page.locator('//span[@data-test="title"]');
    this.allProductCards = page.locator('//div[@data-test="inventory-item"]');
    this.productNames = page.locator('//div[@data-test="inventory-item-name"]');
    this.productPrices = page.locator(
      '//div[@data-test="inventory-item-price"]',
    );
    this.productDescriptions = page.locator(
      '//div[@data-test="inventory-item-desc"]',
    );
    this.productImages = page.locator('//div[@class="inventory_item_img"]//img');
    this.sortDropdown = page.locator(
      '//select[@data-test="product-sort-container"]',
    );
    this.cartIcon = page.locator('//a[@data-test="shopping-cart-link"]');
    this.cartBadge = page.locator('//span[@data-test="shopping-cart-badge"]');
  }

  //Method to verify the inventory page is loaded (URL and page heading)
  async verifyPageLoaded(expectedHeading: string): Promise<void> {
    await expect(this.page).toHaveURL(/inventory\.html/);
    await expect(this.pageTitle).toBeVisible();
    await expect(this.pageTitle).toHaveText(expectedHeading);
  }

  //Method to verify the number of products displayed on the page
  async verifyNumberOfProducts(expectedCount: number): Promise<void> {
    await expect(this.allProductCards).toHaveCount(expectedCount);
  }

  //Method to verify the product names, prices, and descriptions
  async verifyProductDetails(expectedProducts: Product[]): Promise<void> {
    await expect(this.allProductCards).toHaveCount(expectedProducts.length);

    for (const product of expectedProducts) {
      const card = this.getProductCard(product.name);

      await expect(card).toHaveCount(1);
      await expect(card.locator(this.productNames)).toHaveText(product.name);
      await expect(card.locator(this.productPrices)).toHaveText(
        `$${product.price.toFixed(2)}`,
      );
      await expect(card.locator(this.productDescriptions)).toHaveText(/\S/);
      await expect(card.locator(this.productImages)).toBeVisible();
    }
  }

  //Method to select a sort option from the dropdown
  async sortBy(sortOption: string): Promise<void> {
    // A to Z is already the default order, so switch away first to prove the dropdown re-sorts the list
    if (sortOption === "az") {
      await this.sortDropdown.selectOption("za");
    }
    await this.sortDropdown.selectOption(sortOption);
  }

  //Method to verify the products are shown in the expected order, built from the test data
  async verifySortedBy(
    sortOption: string,
    expectedProducts: Product[],
  ): Promise<void> {
    const names = expectedProducts.map((product) => product.name);
    const prices = expectedProducts.map((product) => product.price);

    switch (sortOption) {
      case "az": {
        const expected = [...names].sort((a, b) => a.localeCompare(b));
        await expect(this.productNames).toHaveText(expected);
        break;
      }
      case "za": {
        const expected = [...names].sort((a, b) => b.localeCompare(a));
        await expect(this.productNames).toHaveText(expected);
        break;
      }
      case "lohi": {
        const expected = [...prices].sort((a, b) => a - b);
        await expect(this.productPrices).toHaveText(
          expected.map((price) => `$${price.toFixed(2)}`),
        );
        break;
      }
      case "hilo": {
        const expected = [...prices].sort((a, b) => b - a);
        await expect(this.productPrices).toHaveText(
          expected.map((price) => `$${price.toFixed(2)}`),
        );
        break;
      }
      default:
        throw new Error(`Unknown sort option: ${sortOption}`);
    }
  }

  //Method to verify Selected Sort
  async verifySelectedSort(expectedSortOption: string): Promise<void> {
    await expect(this.sortDropdown).toHaveValue(expectedSortOption);
  }

  async getProductNames(): Promise<string[]> {
    await expect(this.allProductCards.first()).toBeVisible();
    return this.productNames.allTextContents();
  }

  async getProductPrices(): Promise<number[]> {
    await expect(this.allProductCards.first()).toBeVisible();
    const prices = await this.productPrices.allTextContents();
    return prices.map((price) => Number(price.replace("$", "")));
  }

  async getProductDescriptions(): Promise<string[]> {
    await expect(this.allProductCards.first()).toBeVisible();
    return this.productDescriptions.allTextContents();
  }

  //Returns the card whose product name matches exactly
  private getProductCard(name: string): Locator {
    return this.allProductCards.filter({
      has: this.page.getByText(name, { exact: true }),
    });
  }

  async addToCart(productName: string): Promise<void> {
    await this.getProductCard(productName)
      .getByRole("button", { name: "Add to cart" })
      .click();
  }

  async removeFromCart(productName: string): Promise<void> {
    await this.getProductCard(productName)
      .getByRole("button", { name: "Remove" })
      .click();
  }

  async verifyButtonState(
    productName: string,
    expectedState: "Add to cart" | "Remove",
  ): Promise<void> {
    // The card also has image/title links with role="button", so target the real <button> only
    const button = this.getProductCard(productName).locator("xpath=.//button");
    await expect(button).toHaveText(expectedState);
  }

  async verifyCartBadgeCount(expectedCount: number): Promise<void> {
    await expect(this.cartBadge).toHaveText(expectedCount.toString());
  }

  async verifyCartBadgeNotVisible(): Promise<void> {
    await expect(this.cartBadge).toBeHidden();
  }

  async openCart(): Promise<void> {
    await this.cartIcon.click();
  }

  //Method to verify the cart page is opened
  async verifyCartPageOpened(): Promise<void> {
    await expect(this.page).toHaveURL(/cart\.html$/);
  }

  //Method to verify a product's details page is opened (can move to ProductDetailsPage later)
  async verifyProductDetailsPageOpened(productId: number): Promise<void> {
    await expect(this.page).toHaveURL(
      new RegExp(`inventory-item\\.html\\?id=${productId}$`),
    );
  }

  //Method to open a product's details page by clicking its name
  async openProductByName(productName: string): Promise<void> {
    await this.getProductCard(productName).locator(this.productNames).click();
  }

  //Method to open a product's details page by clicking its image
  async openProductImageByName(productName: string): Promise<void> {
    await this.getProductCard(productName).locator(this.productImages).click();
  }
}
