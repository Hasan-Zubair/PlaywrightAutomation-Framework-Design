---
name: qa-automation-pro
description: Senior-level test automation for THIS repository (Playwright + TypeScript, POM UI suite on saucedemo, layered API suite on Restful-Booker). Adds API endpoints the house way (service → assertions → flow → apiData.json → spec), adds page objects and UI specs, designs case tables with IDs, triages red or flaky runs, and proves every change with quality gates. Use when asked to add or extend tests, automate a new endpoint or page, design test cases, explain a failing CI run, or check the suite against the project's conventions.
---

# QA Automation Pro: Automation Framework Design

Extends this framework the way its author would: same layers, same naming, same data style. Every result is
proven by running the gates, not just claimed.

## How files from this skill are used

`<skill-dir>` is the folder containing this file (`.claude/skills/qa-automation-pro`).
- **References** in `references/` are read when the workflow below points to them. Read only what the mode needs.
- **Scripts** in `scripts/` are standalone Node.js, with no dependencies and no network access. Run them from the
  repo root: `node <skill-dir>/scripts/<name>`.
- Before running anything that installs packages (`npm install`, `npx playwright install`), say so first.

## Pick the mode

| The user wants to... | Mode | Read |
|---|---|---|
| automate a new API endpoint or add API cases | **API endpoint** | architecture.md, api-layer.md, test-design.md |
| add a page, component or UI spec | **UI page** | architecture.md, ui-layer.md, test-design.md |
| turn an API doc, story or page into a case table | **Design** | test-design.md |
| automate a test plan from `specs/` (written by the `playwright-test-planner` agent) | **From plan**: the plan replaces Phase 2; start at Phase 1 for the observed locators, then Phases 3–6 | architecture.md, ui-layer.md, test-design.md |
| understand a red CI run or a flaky test | **Triage** | ci-triage.md, known-behaviour.md |
| check code against the house rules | **Audit** | quality-gates.md, then run `scripts/audit.mjs` |
| a full review of a branch, PR or the suite | **Review** | use the `qa-automation-reviewer` agent (or the `qa-test-reviewer` skill) |

## Workflow: API endpoint and UI page modes

Go through the phases in order, with one short status line per phase.

### Phase 1: Discover
- Read `README.md` and the references for the mode. Then read the **closest existing example** end to end:
  `PingFlow` for a small endpoint, `BookingFlow` for auth/CRUD, `LoginPage` + `Login.spec.ts` for UI.
- **API:** probe the real endpoint before writing assertions. Record status codes, content type, body shape and
  error texts. Restful-Booker often differs from its docs, so check references/known-behaviour.md first.
- **UI:** open the real page and record the stable attributes (`id`, `data-test`) and the exact texts.
- Never guess a status code, message or locator. If something cannot be observed, say so.

### Phase 2: Design
Read references/test-design.md. Write the case table (ID, case, input, expected), negatives first. Show it
to the user and get agreement before writing code. A recorded defect is a case too: assert today's behaviour
and document it.

### Phase 3: Implement in vertical slices
One endpoint or page at a time, in this order:
- **API:** data block in `apiData.json` → service method → assertion methods → flow methods (`xNegative`,
  `xPositive`, `xAll`) → `AppPage` getter (new flow only) → spec block. Details: references/api-layer.md.
- **UI:** data JSON/CSV → page object (locators + actions + `verify*`) → `AppPage` getter → spec.
  Details: references/ui-layer.md.

Run `npm run typecheck` after each slice, not only at the end.

### Phase 4: Verify (mandatory)
Read references/quality-gates.md and run every gate. A change is done only when all of these pass:
1. `npm run typecheck`
2. `node <skill-dir>/scripts/audit.mjs`: no Blocker or Major
3. The new spec on Chromium, then `--repeat-each=3 --retries=0` on it
4. Mutation check: show that at least one key assertion fails when the expected value is wrong

### Phase 5: Independent review
Delegate a review of the change to the `qa-automation-reviewer` agent (read-only). If agents are not available,
run the `qa-test-reviewer` skill as a separate, sceptical pass. Fix every Blocker and Major, re-run Phase 4
step 3, and list what was fixed and what was consciously left.

### Phase 6: Report
Use the report format in references/quality-gates.md: what changed, gate evidence, defects found in the app
(add them to the README "Known behaviour" list), what is not covered and why.

## Non-negotiable rules

1. **Follow the house pattern**, even where a generic guide would do it differently. The conventions in
   references/architecture.md override general Playwright advice.
2. **Services never assert.** They return `{ response, body }`. Assertions are static methods. Flows orchestrate.
3. **Data lives in data files.** Case rows go in `apiData.json` (or the UI fixtures) with an `id` and a `case`.
   Valid bodies come from `BookingFactory`. No literal test data inside flows or specs.
4. **Every case has an ID** (`PUT-07`) that appears in the data row, the flow comment and the spec comment.
5. **Never weaken a test to make it pass.** No added waits, retries, `.skip`, looser matchers, or a changed
   expected value without a confirmed reason. An app defect is reported, not hidden.
6. **Secrets only in `.env` / CI secrets.** Never print credentials, tokens or `.env` values. Use synthetic data only.
7. **No test tags** (`@smoke`, `@REQ-1`). CI runs the whole suite.
8. **Evidence over claims.** Report only what the gates showed, and say exactly what could not be run and why.

## Scripts

| Script | Purpose |
|---|---|
| `scripts/audit.mjs` | Checks the house rules: services/flows importing `expect`, the flow `Assertions` alias, `.only`, hard waits, `force`, positional locators, data rows without `id`/`case`, duplicate case IDs, tracked `.env`. `--json` for machine output. Exit code 1 on Blocker or Major. |

## Troubleshooting

| Symptom | Fix |
|---|---|
| `API_BASE_URL` / `BASE_URL` undefined | Fill `.env` from `.env.example`; in CI they are repository variables |
| Test passes alone, fails in the full run | Shared state: is the block `describe.serial` and does setup run first? See ci-triage.md |
| GetBookingIds suddenly misses a booking | Restful-Booker resets its data periodically. See known-behaviour.md |
| PUT/DELETE returns 403 with a valid token | The token must go in the `Cookie: token=` header. Bearer is ignored |
| TS2345 on a data row passed to a helper | JSON rows infer unions with optional keys; type the parameter as `Record<string, string \| undefined>` |
