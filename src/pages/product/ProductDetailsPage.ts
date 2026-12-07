import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "../BasePage";
import { Product } from "@pages/inventory/InventoryPage";

export interface ItemNotFound {
  name: string;
  price: string;
}

export class ProductDetailsPage extends BasePage {
  private readonly productName: Locator;
  private readonly productPrice: Locator;
  private readonly productDescription: Locator;
  private readonly productImage: Locator;
  private readonly cartButton: Locator;
  private readonly backToProductsButton: Locator;

  constructor(page: Page) {
    super(page);
    // Name, description and price use the same data-test values as the inventory list,
    // so scope them to the details panel, which only exists on this page
    this.productName = page.locator(
      '//div[@class="inventory_details_desc_container"]//div[@data-test="inventory-item-name"]',
    );
    this.productPrice = page.locator(
      '//div[@class="inventory_details_desc_container"]//div[@data-test="inventory-item-price"]',
    );
    this.productDescription = page.locator(
      '//div[@class="inventory_details_desc_container"]//div[@data-test="inventory-item-desc"]',
    );
    this.productImage = page.locator('//img[@class="inventory_details_img"]');
    this.cartButton = page.locator(
      '//div[@class="inventory_details_desc_container"]//button',
    );
    this.backToProductsButton = page.locator(
      '//button[@data-test="back-to-products"]',
    );
  }

  //Method to open a product's details page directly by its id
  async open(productId: number | string): Promise<void> {
    await this.goToUrl(`/inventory-item.html?id=${productId}`);
  }

  //Method to go back to the products (inventory) page
  async backToProducts(): Promise<void> {
    await this.click(this.backToProductsButton);
  }

  //Method to add the product to the cart
  async addToCart(): Promise<void> {
    await this.click(this.cartButton);
  }

  //Method to remove the product from the cart
  async removeFromCart(): Promise<void> {
    await this.click(this.cartButton);
  }

  //Method to verify the product detail page opens
  async verifyProductDetails(product: Product): Promise<void> {
    await expect(this.page).toHaveURL(
      new RegExp(`inventory-item\\.html\\?id=${product.id}$`),
    );
    await expect(this.productName).toHaveText(product.name);
    await expect(this.productDescription).toHaveText(product.description);
    await expect(this.productPrice).toHaveText(`$${product.price.toFixed(2)}`);
    await expect(this.productImage).toHaveAttribute("alt", product.name);
  }

  //Method to verify the cart button state (Add to cart or Remove)
  async verifyCartButtonState(
    expectedState: "Add to cart" | "Remove",
  ): Promise<void> {
    await expect(this.cartButton).toHaveText(expectedState);
  }

  //Method to verify the "Item Not Found" page shown for an invalid product id
  async verifyProductNotFound(expected: ItemNotFound): Promise<void> {
    await expect(this.page).toHaveURL(/inventory-item\.html/);
    await expect(this.productName).toHaveText(expected.name);
    await expect(this.productPrice).toHaveText(expected.price);
  }
}
