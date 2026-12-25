# Playwright Automation Framework Design

[![PR Checks](https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design/actions/workflows/pr-checks.yml/badge.svg)](https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design/actions/workflows/pr-checks.yml)
[![Regression](https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design/actions/workflows/regression.yml/badge.svg)](https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design/actions/workflows/regression.yml)

A test automation framework built from scratch with **Playwright** and **TypeScript**, designed around the **Page Object Model** and **SOLID** principles. It covers UI and API testing, data-driven testing from JSON and CSV, negative testing, CI/CD integration, and an **agentic QA workflow**: AI agents and skills that plan, generate and review tests in the framework's own pattern.

The framework is built in phases, one feature branch and pull request per phase, so the commit history shows how it was designed and grown step by step.

**Applications under test:**

- **UI:** [Swag Labs (saucedemo.com)](https://www.saucedemo.com/), a public demo store built for practising test automation.
- **API:** [Restful-Booker](https://restful-booker.herokuapp.com/), a public REST API built for practising API testing.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Test Coverage](#test-coverage)
- [Architecture](#architecture)
- [Design Patterns](#design-patterns)
- [SOLID Principles](#solid-principles)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
- [CI/CD](#cicd)
  - [GitHub Actions setup checklist](#github-actions-setup-checklist)
- [Agentic QA Workflow](#agentic-qa-workflow)
- [Conventions](#conventions)
- [Roadmap](#roadmap)
- [Git Workflow](#git-workflow)
- [License](#license)

---

## Tech Stack

| Tool | Purpose |
|---|---|
| [Playwright Test](https://playwright.dev/) | Test runner, browser automation and API testing |
| TypeScript (strict mode) | Type safety across pages, flows and test data |
| dotenv | Environment configuration from `.env` files |
| csv-parse | Reads CSV test data into typed objects |
| @faker-js/faker | Generates synthetic API request data (booking names, prices, dates) |
| GitHub Actions | CI/CD: a fast check on every pull request and a scheduled full regression |
| [Claude Code](https://claude.com/claude-code) | Agentic QA workflow: project rules, skills and agents for planning, generating and reviewing tests |
| [Playwright Test Agents](https://playwright.dev/docs/test-agents) + Playwright MCP | Planner and generator agents; the generator drives a live browser to observe real locators and texts |

---

## Test Coverage

92 tests: 46 UI tests and 46 API tests, run in Chromium on every pull request and in Chromium, Firefox and WebKit twice a day.

| Area | Spec | Tests | What is covered |
|---|---|---|---|
| Auth API | `tests/api/Auth.spec.ts` | 6 | `POST /auth`: 15 invalid-credential cases (wrong, empty, missing, null, wrongly typed values, SQL injection), malformed JSON (400), wrong HTTP method (404), valid login returns a token, every login issues a new token, unknown body fields are ignored |
| Ping API | `tests/api/Ping.spec.ts` | 4 | `GET /ping`: health check returns 201, unknown and misspelled paths return 404, trailing slash, query string and uppercase path are accepted, `Accept: application/json` still returns plain text |
| Booking API | `tests/api/Booking.spec.ts` | 36 | `POST /booking` (28 cases): missing fields, invalid bodies, malformed JSON, invalid values the API accepts, valid create, unique ids, accepted variations. `GET /booking` (23 cases): name and date filters, case sensitivity, invalid dates, unique-name exact match, unfiltered list. `GET /booking/{id}` (17 cases): unknown and invalid ids, loosely parsed ids, booking returned exactly as created, as JSON and as XML, unsupported `Accept` headers. `PUT /booking/{id}` (22 cases): token, Basic auth and wrongly sent credentials, unknown ids, invalid bodies, invalid values the API accepts, a token reused for several updates, and a check after every rejected request that the booking did not change. `DELETE /booking/{id}` (11 cases): missing and wrong credentials, unknown ids, deleting twice, token and Basic auth deletes followed by a `404` on read |
| Login | `tests/auth/Login.spec.ts` | 9 | Page title, successful login, and negative cases from CSV (one test per row): empty fields, wrong credentials, locked-out user, case sensitivity |
| Inventory | `tests/inventory/Inventory.spec.ts` | 15 | Page load, product count and details, sorting (one test per sort option), adding and removing cart items, cart after reload, navigation to cart and product details |
| Product details | `tests/product/ProductDetails.spec.ts` | 13 | Details of every product (one test per product), add and remove from the details page, Back to products keeps the cart, invalid product ids (one negative test per id) |
| Header | `tests/header/Header.spec.ts` | 5 | Burger menu open/close, All Items, About, Logout (with protected-page check), Reset App State |
| Footer | `tests/footer/Footer.spec.ts` | 4 | Footer and copyright text, social links (one test per link: URL and new-tab target) |

Expected values come from JSON and CSV files in `src/fixtures/`, not from the specs. Where a test runs once per data row (invalid logins, sort options, products, invalid ids, social links), the loop generates a separately named test for each row.

The goal of this repository is to show how an enterprise test framework is structured, not to cover every screen of the demo store, so coverage stops at the pages needed to demonstrate each pattern.

**Known behaviour of the demo API.** Restful-Booker returns `200` with `{"reason":"Bad credentials"}` for a failed login, where a strict REST API would return `401`, and it answers a missing or empty field the same way instead of with a `400` validation error. The tests assert the API's actual behaviour and say so in a comment, and the key check on every failed login is that **no token** comes back.

Other behaviour the tests pin down, each marked in its test as a known defect:

- `GET /ping` returns `201 Created` instead of `200`.
- `POST /booking` returns `500` (not `400`) for a missing field, and accepts invalid values with `200`: a text price is stored as `null`, an impossible date as `0NaN-aN-aN`, and a checkout before the checkin is accepted.
- `GET /booking` date filters differ from the documentation: `checkin` excludes the exact date, and `checkout` returns bookings that end **on or before** the date instead of after it. An invalid date returns `500`.
- `GET /booking/{id}` reads `1.5` or `1 OR 1=1` as id `1` instead of rejecting them.
- `GET /booking/{id}` with `Accept: application/xml` returns XML labelled `text/html`. `text/xml`, an uppercase media type or a list of types returns `418 I'm a Teapot`.
- `PUT` and `DELETE` on an unknown id return `405 Method Not Allowed` instead of `404`.
- **`PUT` with a `bookingid` field in the body returns `405` and deletes the booking.** This is the most serious defect found: a malformed update destroys data.
- `PUT` is not a full replace: a left-out optional field (`additionalneeds`) keeps its old value instead of being cleared.
- A successful `DELETE` returns `201 Created` instead of `200` or `204`.

Because Restful-Booker is shared with other users, tests never rely on data they did not create: each search uses a booking with a unique generated name, and the unfiltered list is checked for its shape, never its size. Write tests use their own bookings, and a test that destroys a booking (`PUT-15`, `DEL-11`) creates a separate one first. Restful-Booker also resets its data periodically; a reset during a run can remove a booking between creating and reading it, which the CI retry covers.

`PATCH /booking/{id}` is deliberately not covered: it uses the same auth, service, assertion and flow patterns as `PUT`, so it would add test count without showing anything new.

---

## Architecture

```mermaid
flowchart TD
    Spec["Test spec"] --> App["AppPage<br/>(page manager)"]
    App --> Pages["Page objects<br/>(extend BasePage)"]
    App --> Components["Components<br/>(HeaderPage, FooterPage)"]
    App --> Flows["API flows<br/>(AuthFlow, PingFlow, BookingFlow)"]
    Flows --> Services["API services<br/>(HTTP calls only)"]
    Flows --> Assertions["API assertions<br/>(response validation)"]
    Spec --> Data["Test data in src/fixtures<br/>(JSON, CSV via CsvReader)"]
```

- **Specs** describe behaviour. They never contain locators or raw HTTP calls.
- **`AppPage`** is the single entry point to every page object and component. Each spec creates it in `beforeEach` from Playwright's `page` and `request`.
- **Page objects** own locators and page actions, and extend `BasePage`.
- **Components** are parts shared by several pages, such as the header (burger menu, cart icon and badge) and the footer. They are written once and reached through `AppPage` (`appPage.headerPage`, `appPage.footerPage`).
- **Assertions live in page objects** as `verify…` methods. Action methods (`addToCart`, `openCart`, `logout`) only act, so each test shows what it checks.
- **API layer** is split into three responsibilities, and specs reach it through `AppPage` (`appPage.authFlow`):
  - **Services** (`AuthService`, `PingService`, `BookingService`) send HTTP requests and return `{ response, body }`, with no assertions. Endpoints and headers are defined once per service, and the base URL comes from `API_BASE_URL`.
  - **Assertions** (`AuthAssertions`, `PingAssertions`, `BookingAssertions`) are static `verify…` methods that check the status code, body values and the exact set of keys, for both positive and negative cases.
  - **Flows** (`AuthFlow`, `PingFlow`, `BookingFlow`) call a service, pass the result to an assertion and return what the next step needs (for example the auth token). Each operation comes in `Positive`, `Negative` and `All` variants.
  - `Helper.safeParseJson` parses JSON responses and returns plain-text responses (such as `Bad Request` or `Not Found`) as text, and fails with a readable message when a JSON response does not parse.

---

## Design Patterns

| Pattern | Where | Purpose |
|---|---|---|
| **Page Object Model** | `src/pages/` | Each page is a class with its own locators and actions |
| **Inheritance (base class)** | `BasePage` | Shared navigation, interaction and wait helpers for all pages |
| **Page Manager / Facade** | `AppPage` | One entry point to all pages and components |
| **Lazy initialisation** | `AppPage` getters | A page object is only created when a test accesses it |
| **Page components** | `HeaderPage`, `FooterPage` | UI shared by many pages is modelled once and reused |
| **Layered API architecture** | `src/api/` | Services → assertions → flows |
| **Factory** | `BookingFactory` | Builds a valid booking with random synthetic values; a test overrides only the field it is about, e.g. `BookingFactory.create({ totalprice: -1 })` |
| **Data-driven testing** | Phases 2–4 | The same test logic runs against many data sets, from JSON and CSV |

---

## SOLID Principles

| Principle | How it is applied |
|---|---|
| **S**ingle Responsibility | Services only call APIs, assertions only validate, flows only orchestrate. Each page object represents one page. |
| **O**pen/Closed | New pages extend `BasePage` without modifying it. New test cases are added as data rows in JSON or CSV, without changing the spec logic. |
| **L**iskov Substitution | Any page object can be used wherever a `BasePage` is expected. |
| **I**nterface Segregation | Small, focused types, such as `InvalidLogin`, which describes exactly one CSV row and nothing more. |
| **D**ependency Inversion | Page objects receive Playwright's `page`, and API flows receive Playwright's `request`, through their constructors instead of creating them, so the same classes work with any browser or request context. |

---

## Project Structure

```
├── .claude/               # Agentic QA workflow (see "Agentic QA Workflow")
│   ├── agents/            # playwright-test-planner, playwright-test-generator, qa-automation-reviewer
│   ├── skills/            # qa-automation-pro (references + audit script), qa-test-reviewer
│   └── rules/             # Folder-scoped rules: api-layer, ui-layer, test-data
├── specs/                 # Test plans written by the planner agent
├── CLAUDE.md              # Project rules loaded in every AI session
├── .mcp.json              # Playwright MCP server used by the planner and generator agents
├── .github/
│   ├── workflows/
│   │   ├── pr-checks.yml  # Gate on every push and pull request (typecheck + tests in Chromium)
│   │   └── regression.yml # Full suite on all browsers, twice a day and on demand
│   └── pull_request_template.md  # Checklist pre-filled into every pull request
├── src/
│   ├── api/               # API layer (Restful-Booker)
│   │   ├── services/      # Raw API calls, no assertions (AuthService, PingService, BookingService)
│   │   ├── assertions/    # Response validation, positive and negative (Auth, Ping, Booking)
│   │   └── flows/         # Services + assertions combined into steps (Auth, Ping, Booking)
│   ├── fixtures/          # Test data: JSON (loginData, inventoryData, productDetailsData, footerData) and CSV (invalidLogins)
│   │   └── factories/     # apiData.json (API test cases) and BookingFactory (synthetic request bodies)
│   ├── pages/
│   │   ├── BasePage.ts    # Base class for all page objects
│   │   ├── AppPage.ts     # Page manager: access to all pages and components
│   │   ├── auth/          # LoginPage
│   │   ├── inventory/     # InventoryPage
│   │   ├── product/       # ProductDetailsPage
│   │   ├── header/        # HeaderPage component (burger menu, cart icon, badge)
│   │   └── footer/        # FooterPage component (social links, copyright)
│   └── utils/             # Generic helpers: CsvReader (CSV file → typed objects), Helper (API response parsing)
├── tests/                 # Test specs, grouped by feature (auth, inventory, product, header, footer) and api/
├── global-setup.ts        # Runs once before the suite
├── playwright.config.ts   # Playwright configuration
├── tsconfig.json          # TypeScript configuration (strict, path aliases)
├── .nvmrc                 # Node.js version, shared by local runs and CI
├── .env.example           # Template listing the required environment variables
└── .env                   # Local environment variables (not committed)
```

### Path aliases

Imports use aliases instead of long relative paths:

| Alias | Points to |
|---|---|
| `@pages/*` | `src/pages/*` |
| `@api/*` | `src/api/*` |
| `@fixtures/*` | `src/fixtures/*` |
| `@utils/*` | `src/utils/*` |

---

## Getting Started

### Prerequisites

- Node.js 24 or later (the exact version is in `.nvmrc`)
- npm

### Installation

```bash
git clone https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design.git
cd PlaywrightAutomation-Framework-Design
npm install
npx playwright install
```

### Environment variables

Copy `.env.example` to `.env` in the project root and fill in the values. `.env` is git-ignored and never committed.

```bash
BASE_URL=            # Application under test, e.g. https://www.saucedemo.com
STANDARD_USER=       # Username for the standard test account
STANDARD_PASSWORD=   # Password for the standard test account
API_BASE_URL=        # API under test, e.g. https://restful-booker.herokuapp.com
API_USERNAME=        # API account username (Restful-Booker's public demo account)
API_PASSWORD=        # API account password
TEST_WORKERS=        # Optional: number of parallel workers (default 1)
```

To run only the API tests: `npx playwright test tests/api --project=chromium`.

### Run the tests

```bash
npm test                     # Run all tests on all browsers
npm run test:chromium        # Run all tests in Chromium only
npx playwright test --ui     # Interactive UI mode
npm run report               # Open the last HTML report
```

Extra Playwright options can be passed after `--`, for example `npm test -- --project=firefox`.

---

## Scripts

| Command | Description |
|---|---|
| `npm run typecheck` | Type-checks the whole project with `tsc --noEmit` |
| `npm test` | Runs the full suite on all configured browsers |
| `npm run test:chromium` | Runs the full suite in Chromium only |
| `npm run report` | Opens the last HTML report |

---

## CI/CD

Tests run in GitHub Actions through two workflows with different jobs:

| Workflow | Triggers | What runs | Report artifact |
|---|---|---|---|
| **PR Checks** (`pr-checks.yml`) | Every pull request into `main`, every push to `main`, and a manual **Run workflow** button | Type check, then the full suite in Chromium | `playwright-report-chromium` |
| **Regression** (`regression.yml`) | Twice a day, at 09:00 and 00:00 PKT (04:00 and 19:00 UTC), and a manual **Run workflow** button | The full suite in Chromium, Firefox and WebKit, as three parallel jobs | `playwright-report-<browser>`, one per browser |

- **PR Checks is the merge gate.** It runs on every change, and a pull request is merged only once it passes. A new push to the same pull request cancels the run that is still in progress.
- **Regression is the full safety net.** It runs every test on every browser, where coverage matters more than speed. A failure in one browser does not stop the other two (`fail-fast: false`).
- **Reports are uploaded even when tests fail**, since a failure is when the report is needed. They are kept for 14 days. In CI, Playwright also prints a live log and adds failure notes directly to the pull request.
- **Retries:** in CI a failed test is retried up to twice, and a test that passes on retry is reported as flaky rather than hiding the problem.
- **Node.js version** comes from `.nvmrc`, so CI uses the same version as local runs, and npm packages are cached between runs.

### Opening a report from CI

1. In the **Actions** tab, open the workflow run.
2. Under **Artifacts**, download the report (for example `playwright-report-chromium`) and unzip it.
3. Open it with `npx playwright show-report <unzipped-folder>`. Screenshots, videos and traces of failed tests are included.

### Secrets and variables

CI has no `.env` file. The workflows read the same values from the repository settings (**Settings → Secrets and variables → Actions**):

| Name | Type | Why |
|---|---|---|
| `STANDARD_USER` | Secret | Test account username |
| `STANDARD_PASSWORD` | Secret | Test account password |
| `BASE_URL` | Variable | Not sensitive, and visible in the logs for easier debugging |
| `API_USERNAME` | Secret | API account username |
| `API_PASSWORD` | Secret | API account password |
| `API_BASE_URL` | Variable | API under test. Without it, API requests fall back to `BASE_URL` and fail with the demo store's HTML pages. |
| `TEST_WORKERS` | Variable (optional) | Number of parallel workers in CI. If it is not set, the config falls back to 1. |

### Running after a deployment

In a real project, the application's own deploy pipeline would start the regression run once a new build is live, using GitHub's `repository_dispatch` event (or `workflow_call` when both pipelines live in the same organisation). The demo application here is deployed by Sauce Labs, so this repository runs the regression on a schedule instead.

### GitHub Actions setup checklist

The steps to get CI running for this repository, for example on a fork. Steps 1–6 are already in place in the code; steps 7–12 are done in GitHub.

| # | Step | How it is done in this repository |
|---|---|---|
| 1 | **Install dotenv** | Already a dev dependency (`npm i -D dotenv`). |
| 2 | **Create `.env` locally** | Copy `.env.example` to `.env` and fill in `BASE_URL`, `STANDARD_USER`, `STANDARD_PASSWORD`, `API_BASE_URL`, `API_USERNAME` and `API_PASSWORD`. |
| 3 | **Keep local secrets out of git** | `.env` is listed in `.gitignore`. Only `.env.example`, with empty values, is committed. |
| 4 | **Read credentials from the environment** | Specs read `process.env.STANDARD_USER` and `process.env.STANDARD_PASSWORD` directly, so the same code works with `.env` locally and with secrets in CI. The JSON files in `src/fixtures/` hold only expected values and public demo data, never real credentials, so they stay JSON. There are no fallback values: if a secret is missing, the test fails at login instead of silently using a placeholder account. |
| 5 | **Page objects need no CI changes** | Each spec creates `AppPage` in `beforeEach` from Playwright's `page` and `request`. Nothing in the page objects reads credentials or depends on the environment. |
| 6 | **Load environment variables in `playwright.config.ts`** | `dotenv.config()` loads `.env` when it exists. In CI there is no `.env`, so the values come from the workflow instead. GitHub sets `CI=true`, which switches the config to headless mode, retries, no slow motion and the CI reporters. |
| 7 | **Add the workflows** | `.github/workflows/pr-checks.yml` and `.github/workflows/regression.yml`. |
| 8 | **Add repository secrets and variables** | In **Settings → Secrets and variables → Actions**: secrets `STANDARD_USER`, `STANDARD_PASSWORD`, `API_USERNAME` and `API_PASSWORD`; variables `BASE_URL` and `API_BASE_URL` (and optionally `TEST_WORKERS`). Do this before the first run, or the tests fail at login. |
| 9 | **Add the CI badges to the README** | The two badges at the top of this file link to each workflow. They show a real status once each workflow has run on `main`. |
| 10 | **Commit, push and open a pull request** | PR Checks starts when the pull request into `main` is opened. A push to a feature branch alone does not start it. |
| 11 | **Protect `main`** *(optional)* | Not enabled in this single-maintainer repository. On a team project, in **Settings → Branches**, add a rule for `main` that requires the **Typecheck and tests (Chromium)** check to pass before merging. GitHub lists the check once it has run at least once. |
| 12 | **Verify in GitHub → Actions** | PR Checks shows a run on the pull request, with the `playwright-report-chromium` artifact. After merging, start **Regression** once with **Run workflow** instead of waiting for the next scheduled run. GitHub only shows that button, and only runs scheduled workflows, for workflows on the default branch. |

---

## Agentic QA Workflow

The repository includes an AI layer for [Claude Code](https://claude.com/claude-code) that works the way a QA engineer
does: plan from requirements, check what is already covered, generate tests in the framework's own pattern,
prove them with quality gates, and get an independent review. The agents follow this framework's conventions
(AppPage, services, assertions and flows, case IDs, `apiData.json`) instead of writing generic Playwright code.

```mermaid
flowchart LR
    R[Request /<br/>requirements] --> P[Planner agent<br/>specs/&lt;feature&gt;.md]
    P --> H{Human review<br/>of the plan}
    H --> G[Generator agent<br/>+ qa-automation-pro skill]
    G --> Q[Quality gates<br/>typecheck · audit · run · x3]
    Q --> V[Reviewer agent<br/>read-only report]
    V --> M[Pull request<br/>+ PR Checks]
```

### Building blocks

| Layer | File(s) | What it does |
|---|---|---|
| **Rules** (always loaded) | `CLAUDE.md` | Commands, architecture and the rules that always apply: house pattern, case IDs, synthetic data, never weaken a test, no config or git changes without approval |
| **Rules** (per folder) | `.claude/rules/` | `api-layer`, `ui-layer` and `test-data` rules, loaded only when working in the matching folders |
| **Skill** | `.claude/skills/qa-automation-pro/` | The framework's playbook: modes for adding API endpoints and pages, designing cases, triaging failures and auditing. References for the architecture, the API and UI layers, test design, quality gates, CI triage and the confirmed behaviour of the systems under test |
| **Skill** | `.claude/skills/qa-test-reviewer/` | A senior review checklist tailored to this repo (assertions, flakiness, locators, layering, shared state, case IDs, coverage, secrets), with severities and a scorecard |
| **Agent** | `playwright-test-planner` | Turns requirements into a test plan in `specs/`: requirement list, questions for the business, existing coverage, new scenarios with case IDs and priorities, and traceability. Writes no code |
| **Agent** | `playwright-test-generator` | Replays each planned scenario in a live browser to observe the real locators and texts, then writes data files, page objects, `AppPage` getters and specs with the `qa-automation-pro` skill, and runs the quality gates. Reports any difference between the requirements and the app instead of hiding it |
| **Agent** | `qa-automation-reviewer` | Independent, read-only review of a branch or the whole suite, with every finding checked against the code |
| **Script** | `qa-automation-pro/scripts/audit.mjs` | Checks the house rules automatically: no `expect` in services or flows, the `Assertions` alias, `.only`, hard waits, positional locators, data rows without `id`/`case`, duplicate case IDs, a tracked `.env` |

### Built-in safeguards

- **Proof over claims:** a change is done only when typecheck, the audit, the spec and a 3x stability run
  (no retries) pass, and a mutation check shows a key assertion fails when the expected value is wrong.
- **Tests are never weakened to pass:** no added waits, retries, skips or looser assertions. Application defects
  are asserted explicitly and listed under "Known behaviour".
- **Independent review:** the reviewer agent is read-only and did not write the code it reviews.
- **No secrets or personal data:** credentials stay in `.env` / CI secrets, and all test data is synthetic.

### Try it

With Claude Code open in the repository:

```text
> Run the house-rules audit
> Design the test cases for PATCH /booking/{id}
> Use the playwright-test-planner agent to plan the cart checkout
> Use the playwright-test-generator agent to automate specs/<feature>.md
> Review my branch with the qa-automation-reviewer agent
> The last regression run failed: what broke?
```

Deliberate choices: Playwright's healer agent is not used (failing tests are triaged by root cause instead of
patched automatically), and there is no Azure DevOps or Jira integration yet.

---

## Conventions

| Item | Convention | Example |
|---|---|---|
| Class files | PascalCase, matching the class name | `LoginPage.ts` → `class LoginPage` |
| Folders | lowercase | `pages/`, `api/`, `fixtures/` |
| Test specs | PascalCase + `.spec.ts` | `Login.spec.ts` |
| Methods and variables | camelCase | `loginAs()`, `submitButton` |
| Constants | UPPER_SNAKE_CASE | `DEFAULT_TIMEOUT` |
| Commits | [Conventional Commits](https://www.conventionalcommits.org/) | `feat: add LoginPage` |

### Test data

All test data is **synthetic**. No real personal data, credentials or production data is used anywhere in this repository.

Test data lives in `src/fixtures/`. JSON files are imported with the `@fixtures/*` alias. CSV files are read with `CsvReader`, which turns each row into an object keyed by the header row, typed by an interface that matches those headers (for example `InvalidLogin` for `invalidLogins.csv`). Adding a CSV row adds a test without any code change. Here "fixtures" means static test data files, not Playwright's `test.extend()` fixtures.

---

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| **0. Foundation** | Project setup, TypeScript config, `BasePage`, `AppPage`, environment loading | ✅ Done |
| **1. POM in action** | Page objects for a demo application, lazy getters in `AppPage`, first feature specs | ✅ Done: Login, Inventory and Product details pages, Header and Footer components |
| **2. Data-driven framework (JSON + POM)** | Test data in JSON, negative testing for invalid inputs and error messages | ✅ Done: built alongside phase 1 (all expected values in JSON; negative tests for invalid logins and invalid product ids) |
| **3. Dynamic test generation** | Generate one test per data row with descriptive titles | ✅ Done: invalid logins, sort options, products, invalid product ids and social links each generate one named test per row |
| **4. CSV data-driven testing** | CSV as a data source, extended negative testing | ✅ Done: invalid-login negative tests come from `invalidLogins.csv` through `CsvReader` |
| **5. Unified data reader** | One utility for CSV, Excel and JSON (Strategy pattern) | ⏭️ Skipped: JSON and CSV already cover the data-driven goal; a third format would add code without adding new value |
| **6. CI/CD integration** | GitHub Actions: tests triggered on every deployment and on scheduled jobs, published reports | ✅ Done: PR Checks on every pull request, scheduled 3-browser Regression twice a day, reports uploaded as artifacts |
| **7. API testing** | Layered API architecture (services → assertions → flows) against a public REST API, positive and negative cases, synthetic request data | ✅ Done: auth, ping, create, search, get, update and delete (46 tests covering 128 cases), with a faker-based data factory |
| **8. BDD layer** | Gherkin feature files on top of the existing page objects and flows, using `playwright-bdd` | 💡 Future |
| **9. Agentic QA workflow** | AI agents and skills that plan, generate and review tests following the framework's conventions | ✅ Done: project rules, `qa-automation-pro` and `qa-test-reviewer` skills, planner, generator and reviewer agents, house-rules audit script |

---

## Git Workflow

- Each phase is developed on its own branch, for example `feature/data-driven-json`.
- Work is merged into `main` through a pull request. Each pull request starts from the template in `.github/pull_request_template.md` and is merged only after the PR Checks workflow passes.
- Branch prefixes: `feature/` for new work, `fix/` for bug fixes, `chore/` for tooling and configuration, `docs/` for documentation.

---

## License

© 2026 Hasan Zubair. All rights reserved.

This repository is shared as a portfolio, for viewing only. No part of it may be copied, modified or redistributed without written permission. See [LICENSE](LICENSE) for the full terms.
