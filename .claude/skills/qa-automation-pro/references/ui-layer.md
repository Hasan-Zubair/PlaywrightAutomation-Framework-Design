# Adding a page object and UI spec

Worked examples: `LoginPage` + `Login.spec.ts` (CSV-driven negatives), `InventoryPage`, `ProductDetailsPage`,
`HeaderPage`, `FooterPage`.

## Page object: `src/pages/<area>/<Name>Page.ts`

```ts
import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "../BasePage";

export class CartPage extends BasePage {
  private readonly checkoutButton: Locator;
  private readonly cartItems: Locator;

  constructor(page: Page) {
    super(page);
    this.checkoutButton = page.locator('//button[@data-test="checkout"]');
    this.cartItems = page.locator('//div[@data-test="inventory-item"]');
  }

  //open the cart
  async open(): Promise<void> {
    await this.goToUrl("/cart.html");
  }

  //verify the number of items in the cart
  async verifyItemCount(expected: number): Promise<void> {
    await expect(this.cartItems).toHaveCount(expected);
  }

  //go to checkout
  async checkout(): Promise<void> {
    await this.click(this.checkoutButton);
  }
}
```

Rules:
- Extend `BasePage`, and use its `click` / `type` / `goToUrl` instead of calling the raw Playwright methods.
- Locators are `private readonly`, assigned in the constructor.
- **Locator style:** the project uses XPath anchored on **stable attributes**: `data-test` first, then `id`.
  Never use positional XPath (`(//div)[3]`), generated class names, `nth-child`, or text that changes (prices, dates).
- Methods are intent-level (`login`, `addToCart`, `checkout`), not one method per click.
- UI assertions live in the page object as `verify*` methods that use **web-first** assertions
  (`toHaveText`, `toHaveCount`, `toBeVisible`, `toHaveURL`). Never do `expect(await x.isVisible())`.
- A component shared across pages (header, footer) is its own page object.
- Row interfaces for data files (e.g. `InvalidLogin`) are exported from the page object that uses them.

## Data

- Expected texts and titles: `src/fixtures/<area>Data.json`.
- Data-driven negatives: CSV in `src/fixtures/`, read with `new CsvReader().read<RowType>("file.csv")` at the top of
  the spec (synchronous on purpose, because tests are generated while the file loads).
- Credentials: `process.env.STANDARD_USER!` / `process.env.STANDARD_PASSWORD!`.

## Spec: `tests/<area>/<Name>.spec.ts`

```ts
test.describe("Cart Page Tests", () => {
  let appPage: AppPage;

  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
    await appPage.loginPage.open();
    await appPage.loginPage.login(process.env.STANDARD_USER!, process.env.STANDARD_PASSWORD!);
  });

  test("Verify the cart is empty for a new session", async () => {
    await appPage.cartPage.open();
    await appPage.cartPage.verifyItemCount(0);
  });
});
```

- Each test is independent: log in during `beforeEach`; never rely on another test's cart or state.
- Watch for the default-state trap. Before asserting "removed", make sure the item was there first.
- Data-driven loop: `for (const row of rows) { test(row.testName, async () => { ... }) }`.

## Waiting

Auto-waiting and web-first assertions only. Never use `waitForTimeout`, `force: true` or `networkidle` in a new
page. `slowMo` in the config is for watching local runs and is not a synchronisation tool.
