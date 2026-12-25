---
paths:
  - "src/pages/**"
  - "tests/auth/**"
  - "tests/footer/**"
  - "tests/header/**"
  - "tests/inventory/**"
  - "tests/product/**"
---

# UI layer rules

Full guide: `.claude/skills/qa-automation-pro/references/ui-layer.md`.

- **Page objects** live in `src/pages/<area>/<Name>Page.ts`, extend `BasePage` and use its `click` / `type` /
  `goToUrl`. Locators are `private readonly`, assigned in the constructor.
- **Locators:** XPath anchored on stable attributes, `data-test` first, then `id`. Never positional XPath,
  `nth-child`, `.nth()`, generated classes, or changing text (prices, dates).
- **Methods** are intent-level (`login`, `addToCart`). UI checks are `verify*` methods inside the page object,
  using web-first assertions (`toHaveText`, `toHaveCount`, `toBeVisible`, `toHaveURL`). Never
  `expect(await x.isVisible())`.
- **Wire every new page object into `AppPage`** with a getter.
- **Specs:** `test.describe("<Feature> Tests")`, `AppPage` in `beforeEach`, test titles start with `Verify ...`,
  each test independent (log in again in `beforeEach`, never rely on another test's state).
- **Data-driven negatives:** CSV in `src/fixtures/`, read synchronously with `new CsvReader().read<Row>()` at the
  top of the spec, one test per row.
- No `waitForTimeout`, `force: true` or `networkidle` in new code. `slowMo` is for watching runs, not for syncing.
