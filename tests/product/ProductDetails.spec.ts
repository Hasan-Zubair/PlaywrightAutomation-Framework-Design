import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import inventoryData from "@fixtures/inventoryData.json";
import productDetailsData from "@fixtures/productDetailsData.json";

test.describe("Product Details Page Tests", () => {
  let appPage: AppPage;
  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
    await appPage.loginPage.open();
    await appPage.loginPage.login(
      process.env.STANDARD_USER!,
      process.env.STANDARD_PASSWORD!,
    );
  });

  //One test per product: the details page shows its name, description, price and image
  for (const product of inventoryData.products) {
    test(`Verify details page for ${product.name}`, async () => {
      await appPage.productDetailsPage.open(product.id);
      await appPage.productDetailsPage.verifyProductDetails(product);
    });
  }

  //Add the product to the cart from its details page
  test("Verify adding a product to the cart from its details page", { tag: "@smoke" }, async () => {
    const product = inventoryData.products[0];
    await appPage.productDetailsPage.open(product.id);
    await appPage.productDetailsPage.addToCart();
    await appPage.productDetailsPage.verifyCartButtonState("Remove");
    await appPage.headerPage.verifyCartBadgeCount(1);
  });

  //Remove the product from the cart on its details page
  test("Verify removing a product from the cart on its details page", async () => {
    const product = inventoryData.products[0];
    await appPage.productDetailsPage.open(product.id);
    await appPage.productDetailsPage.addToCart();
    await appPage.headerPage.verifyCartBadgeCount(1);
    await appPage.productDetailsPage.removeFromCart();
    await appPage.productDetailsPage.verifyCartButtonState("Add to cart");
    await appPage.headerPage.verifyCartBadgeNotVisible();
  });

  //TC 16: Back to products returns to the inventory page and keeps the cart state
  test("Verify Back to products returns to the inventory page", async () => {
    const product = inventoryData.products[0];
    await appPage.productDetailsPage.open(product.id);
    await appPage.productDetailsPage.addToCart();
    await appPage.productDetailsPage.backToProducts();
    await appPage.inventoryPage.verifyPageLoaded(inventoryData.pageTitle);
    await appPage.inventoryPage.verifyButtonState(product.name, "Remove");
    await appPage.headerPage.verifyCartBadgeCount(1);
  });

  //Negative: one test per invalid id, each shows the "Item Not Found" page
  for (const invalidProduct of productDetailsData.invalidProducts) {
    test(`Verify ${invalidProduct.case} (id=${invalidProduct.id}) shows Item Not Found`, async () => {
      await appPage.productDetailsPage.open(invalidProduct.id);
      await appPage.productDetailsPage.verifyProductNotFound(
        productDetailsData.itemNotFound,
      );
    });
  }
});
