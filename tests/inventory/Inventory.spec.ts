import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import inventoryData from "@data/inventoryData.json";

test.describe("Inventory Page Tests", () => {
  let appPage: AppPage;

  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
    await appPage.loginPage.open();
    await appPage.loginPage.login(
      process.env.STANDARD_USER!,
      process.env.STANDARD_PASSWORD!,
    );
  });

  test("Verify Inventory Page is loaded", async () => {
    await appPage.inventoryPage.verifyPageLoaded(inventoryData.pageTitle);
  });

  test("Verify number of products displayed on the inventory page", async () => {
    await appPage.inventoryPage.verifyNumberOfProducts(
      inventoryData.productCount,
    );
  });

  test("Verify product details on the inventory page", async () => {
    await appPage.inventoryPage.verifyProductDetails(inventoryData.products);
  });

  for (const option of inventoryData.sortOptions) {
    test(`Verify products are sorted by ${option.label}`, async () => {
      await appPage.inventoryPage.sortBy(option.value);
      await appPage.inventoryPage.verifySortedBy(
        option.value,
        inventoryData.products,
      );
      await appPage.inventoryPage.verifySelectedSort(option.value);
    });
  }

  test("Verify Adding One Product to Cart", async () => {
    await appPage.inventoryPage.addToCart(inventoryData.products[0].name);
    await appPage.inventoryPage.verifyButtonState(
      inventoryData.products[0].name,
      "Remove",
    );
    await appPage.inventoryPage.header.verifyCartBadgeCount(1);
  });

  //Add Several Products to Cart and Verify the Cart Badge Count
  test("Verify Adding Several Products to Cart", async () => {
    const productsToAdd = inventoryData.products.slice(0, 3);
    for (const product of productsToAdd) {
      await appPage.inventoryPage.addToCart(product.name);
      await appPage.inventoryPage.verifyButtonState(product.name, "Remove");
    }
    await appPage.inventoryPage.header.verifyCartBadgeCount(3);
  });

  //Remove one product from the cart and verify the cart badge count
  test("Verify Removing One Product from Cart", async () => {
    const [productToRemove, productToKeep] = inventoryData.products.slice(0, 2);
    await appPage.inventoryPage.addToCart(productToRemove.name);
    await appPage.inventoryPage.addToCart(productToKeep.name);
    await appPage.inventoryPage.header.verifyCartBadgeCount(2);

    await appPage.inventoryPage.removeFromCart(productToRemove.name);
    await appPage.inventoryPage.header.verifyCartBadgeCount(1);
    await appPage.inventoryPage.verifyButtonState(
      productToRemove.name,
      "Add to cart",
    );
    await appPage.inventoryPage.verifyButtonState(productToKeep.name, "Remove");
  });

  //Remove all products from the cart and verify the cart badge is not visible
  test("Verify Removing All Products from Cart", async () => {
    const productsToAdd = inventoryData.products.slice(0, 3);
    for (const product of productsToAdd) {
      await appPage.inventoryPage.addToCart(product.name);
      await appPage.inventoryPage.verifyButtonState(product.name, "Remove");
    }
    await appPage.inventoryPage.header.verifyCartBadgeCount(3);
    await appPage.inventoryPage.removeFromCart(productsToAdd[0].name);
    await appPage.inventoryPage.removeFromCart(productsToAdd[1].name);
    await appPage.inventoryPage.removeFromCart(productsToAdd[2].name);
    await appPage.inventoryPage.header.verifyCartBadgeNotVisible();
  });

  //verify cart survives page reload
  test("Verify Cart Survives Page Reload", async () => {
    const productsToAdd = inventoryData.products.slice(0, 2);
    for (const product of productsToAdd) {
      await appPage.inventoryPage.addToCart(product.name);
    }
    await appPage.inventoryPage.header.verifyCartBadgeCount(2);
    await appPage.inventoryPage.reload();
    await appPage.inventoryPage.header.verifyCartBadgeCount(2);
  });

  //Open the Cart Page and then Check the URL
  test("Verify Cart Page URL", async () => {
    await appPage.inventoryPage.addToCart(inventoryData.products[0].name);
    await appPage.inventoryPage.header.openCart();
    await appPage.inventoryPage.verifyCartPageOpened();
  });

  //Open a Product's Details Page by Clicking its Name and Verify the URL
  test("Verify Product Details Page URL", async () => {
    const productToOpen = inventoryData.products[0];
    await appPage.inventoryPage.openProductByName(productToOpen.name);
    await appPage.inventoryPage.verifyProductDetailsPageOpened(
      productToOpen.id,
    );
  });

  //Open a Product's Details Page by Clicking its Image and Verify the URL
  test("Verify Product Details Page URL by Clicking Image", async () => {
    const productToOpen = inventoryData.products[0];
    await appPage.inventoryPage.openProductImageByName(productToOpen.name);
    await appPage.inventoryPage.verifyProductDetailsPageOpened(
      productToOpen.id,
    );
  });
});
