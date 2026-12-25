# Automation Framework Design

Playwright + TypeScript test automation framework: a Page Object Model UI suite against saucedemo and a layered
API suite against Restful-Booker. Read `README.md` for the full picture, coverage and known defects.

## Commands

| Task | Command |
|---|---|
| Typecheck (strict, unused code fails) | `npm run typecheck` |
| House-rules audit | `node .claude/skills/qa-automation-pro/scripts/audit.mjs` |
| All tests / Chromium only | `npm test` / `npm run test:chromium` |
| One spec | `npx playwright test tests/<area>/<Name>.spec.ts --project=chromium` |
| Stability check | add `--repeat-each=3 --retries=0` |
| HTML report | `npm run report` |

Tests call live public services and need a `.env` (copy `.env.example`).

## Architecture (one line per layer)

- `src/pages/`: page objects extending `BasePage`; `AppPage` is the single entry point (one getter per page and flow)
- `src/api/services/`: HTTP only, returning `{ response, body }`
- `src/api/assertions/`: static `verify*(response, body, ...expected)` methods
- `src/api/flows/`: orchestration (`xNegative`, `xPositive`, `xAll`), importing assertions `as Assertions`
- `src/fixtures/`: test data (`apiData.json` case rows, UI JSON/CSV, `BookingFactory`)
- `tests/`: specs, one flow or page method per test, `AppPage` created in `beforeEach`

## Rules that always apply

1. **Follow the house pattern.** Copy the closest existing example. These conventions override generic Playwright
   advice: no `test.extend` fixtures, page objects own `verify*` methods, XPath anchored on `data-test`/`id`,
   `describe.serial` when tests share a token or booking, flows log on purpose.
2. **Services never assert. Specs never call HTTP or `expect` directly.**
3. **Every case has an ID** (`PUT-07`) in its data row, the flow comment and the spec comment. Never renumber.
4. **Test data lives in data files**, never as literals in flows or specs. Synthetic data only (faker).
5. **Never weaken a test to make it pass**: no waits, retries, `.skip`, `force` or looser assertions. App defects
   are asserted explicitly and added to the README "Known behaviour" list.
6. **No test tags.** CI runs the whole suite.
7. **Secrets only in `.env` / CI secrets.** Never print or log credentials, tokens or `.env` values.
8. **Don't change** `playwright.config.ts`, `tsconfig.json`, `package.json` or `.github/workflows/` without the
   user's approval.
9. **Git:** never commit, push, or create or switch branches unless the user asks.
10. **Done means proven:** typecheck, audit, the spec, then the stability run, all passing. Keep README test
    counts in sync with `npx playwright test --list`.

Folder-specific rules load automatically from `.claude/rules/`.

## AI tooling in this repo

| Kind | Name | Use it to |
|---|---|---|
| Skill | `qa-automation-pro` | add endpoints or pages the house way, design cases, triage failures, audit |
| Skill | `qa-test-reviewer` | run a read-only review as a skill |
| Agent | `playwright-test-planner` | turn requirements into a test plan in `specs/` (no code) |
| Agent | `playwright-test-generator` | turn a plan into tests, observing the live app, using `qa-automation-pro` |
| Agent | `qa-automation-reviewer` | independent read-only review of a branch or the suite |
