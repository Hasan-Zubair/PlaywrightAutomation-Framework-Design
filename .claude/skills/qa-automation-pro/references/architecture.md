# Architecture and house conventions

These are the rules of THIS repository. When they differ from generic Playwright advice, these win.

## Layout

```
src/
  pages/
    BasePage.ts                 shared actions: goToUrl, click, type, reload, waitForPageLoad
    AppPage.ts                  single entry point: one getter per page object and per API flow
    <area>/<Name>Page.ts        page objects (auth/LoginPage, inventory/InventoryPage, ...)
  api/
    services/<Name>Service.ts   HTTP only: returns { response, body }, never asserts
    assertions/<Name>Assertions.ts  static expect methods: (response, body, expected...)
    flows/<Name>Flow.ts         orchestration: service call → log → assertion, per case row
  fixtures/
    factories/BookingFactory.ts valid synthetic bodies (faker), shallow overrides
    factories/apiData.json      every API case row, grouped by endpoint
    *.json / *.csv              UI test data
  utils/
    Helper.ts                   ApiResult<T>, Helper.safeParseJson
    CsvReader.ts                sync CSV → typed rows (one row = one test)
tests/
  <area>/<Name>.spec.ts         UI specs
  api/<Name>.spec.ts            API specs
```

Path aliases: `@pages/*`, `@api/*`, `@fixtures/*`, `@utils/*`. Always import through them.

## Naming

- File names are PascalCase and match the class name: `BookingService.ts`, `Login.spec.ts`.
- No role suffixes beyond the existing ones (`Page`, `Service`, `Assertions`, `Flow`, `Factory`).
- Test titles start with `Verify ...` and describe behaviour.
- `describe` titles: `"<Feature> Tests"` (UI) and `"<Endpoint> API Tests"` (API).

## Entry point: AppPage

Every spec creates one `AppPage` in `beforeEach` and reaches everything through it:

```ts
test.beforeEach(async ({ page, request }) => {
  appPage = new AppPage(page, request);
});
// appPage.loginPage.login(...)   appPage.bookingFlow.createBookingPositive()
```

A new page or flow gets a getter that returns `new XPage(this.page)` or `new XFlow(this.request)`.
Do not introduce `test.extend` fixtures: the project deliberately uses `AppPage` + `beforeEach`.

## Layer responsibilities

| Layer | Does | Never does |
|---|---|---|
| Page object | locators (private readonly, set in constructor), intent-level actions, `verify*` methods with `expect` | decide test data, contain loops over cases |
| Service | build URL + headers, send request, `Helper.safeParseJson`, return `ApiResult<T>` | `expect`, logging, test data decisions |
| Assertions | static `verify*` methods taking `(response, body, expected...)` | HTTP calls, state |
| Flow | loop over data rows, log, call service, call `Assertions.verify*`, return what later tests need | `expect` directly, hard-coded case data |
| Spec | create `AppPage`, call one flow/page method per test, keep shared state in `let` variables | assertions or HTTP calls of its own |

Note: in this repo, page objects **do** own their UI assertions (`verifyTitle`, `verifyErrorMessage`). That is the
house style; do not move them into specs.

## Shared state

- Independent specs use a plain `test.describe`.
- When tests depend on a token or a created booking, use `test.describe.serial`. The first test is the setup
  (authenticate / create), and later tests reuse the values held in `let` variables in the describe scope.
- Destructive tests (DELETE) go last in their block.

## Logging (API flows)

Flows log on purpose, so a run reads like a report:
- A banner per method: `console.log("-------------------------------<Title> (Negative Only)---------------------------")`
- Per case: `console.log(\`\x1b[1m${row.id} ${row.case}:\x1b[0m\`, input)`
- Response: `console.log("\x1b[1m<Name> Response:\x1b[0m", body)`
- Never log tokens, passwords or Authorization headers. For large lists, log the count only.

## Config facts (do not change without the user's approval)

- `playwright.config.ts`: `fullyParallel: false`, workers from `TEST_WORKERS` (default 1), `retries` 2 in CI only,
  `forbidOnly` in CI, `slowMo` 500 locally, HTML reporter (plus list + github in CI).
- TypeScript is strict with `noUnusedLocals` / `noUnusedParameters`: an unused import fails the build.
- CI: `.github/workflows/pr-checks.yml` (typecheck + Chromium on every PR) and `regression.yml` (3 browsers, twice a day).
