# Playwright Automation Framework Design

[![PR Checks](https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design/actions/workflows/pr-checks.yml/badge.svg)](https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design/actions/workflows/pr-checks.yml)
[![Regression](https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design/actions/workflows/regression.yml/badge.svg)](https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design/actions/workflows/regression.yml)

A test automation framework built from scratch with **Playwright** and **TypeScript**, designed around the **Page Object Model** and **SOLID** principles. It covers UI and API testing, data-driven testing from JSON, CSV and Excel, negative testing, and CI/CD integration.

The framework is built in phases, one feature branch and pull request per phase, so the commit history shows how it was designed and grown step by step.

**Application under test:** [Swag Labs (saucedemo.com)](https://www.saucedemo.com/), a public demo store built for practising test automation.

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
- [Conventions](#conventions)
- [Roadmap](#roadmap)
- [Git Workflow](#git-workflow)

---

## Tech Stack

| Tool | Purpose |
|---|---|
| [Playwright Test](https://playwright.dev/) | Test runner, browser automation and API testing |
| TypeScript (strict mode) | Type safety across pages, flows and test data |
| dotenv | Environment configuration from `.env` files |
| GitHub Actions | CI/CD: a fast check on every pull request and a scheduled full regression |

---

## Test Coverage

33 UI tests, all passing on Chromium.

| Area | Spec | Tests | What is covered |
|---|---|---|---|
| Login | `tests/auth/Login.spec.ts` | 9 | Page title, successful login, empty fields, wrong credentials, locked-out user, case sensitivity |
| Inventory | `tests/inventory/Inventory.spec.ts` | 15 | Page load, product count and details, sorting (one test per sort option), adding and removing cart items, cart after reload, navigation to cart and product details |
| Header | `tests/header/Header.spec.ts` | 5 | Burger menu open/close, All Items, About, Logout (with protected-page check), Reset App State |
| Footer | `tests/footer/Footer.spec.ts` | 4 | Footer and copyright text, social links (one test per link: URL and new-tab target) |

Expected values come from JSON files in `src/fixtures/`, not from the specs. Where a test runs once per data row (sort options, social links), the loop generates a separately named test for each row.

---

## Architecture

```mermaid
flowchart TD
    Spec["Test spec"] --> App["AppPage<br/>(page manager)"]
    App --> Pages["Page objects<br/>(extend BasePage)"]
    App --> Components["Components<br/>(HeaderPage, FooterPage)"]
    App -.-> Flows["API flows (planned)"]
    Flows -.-> Services["API services<br/>(HTTP calls only)"]
    Flows -.-> Assertions["API assertions<br/>(response validation)"]
    Spec --> Data["Test data in src/fixtures<br/>(JSON now; CSV / Excel planned)"]
```

- **Specs** describe behaviour. They never contain locators or raw HTTP calls.
- **`AppPage`** is the single entry point to every page object and component. Each spec creates it in `beforeEach` from Playwright's `page` and `request`.
- **Page objects** own locators and page actions, and extend `BasePage`.
- **Components** are parts shared by several pages, such as the header (burger menu, cart icon and badge) and the footer. They are written once and reached through `AppPage` (`appPage.headerPage`, `appPage.footerPage`).
- **Assertions live in page objects** as `verify…` methods. Action methods (`addToCart`, `openCart`, `logout`) only act, so each test shows what it checks.
- **API layer** *(planned)* is split into three responsibilities:
  - **Services** send HTTP requests and return `{ response, body }`, with no assertions.
  - **Assertions** validate responses, for both positive and negative cases.
  - **Flows** combine services and assertions into business processes.

---

## Design Patterns

| Pattern | Where | Purpose |
|---|---|---|
| **Page Object Model** | `src/pages/` | Each page is a class with its own locators and actions |
| **Inheritance (base class)** | `BasePage` | Shared navigation, interaction and wait helpers for all pages |
| **Page Manager / Facade** | `AppPage` | One entry point to all pages and components |
| **Lazy initialisation** | `AppPage` getters | A page object is only created when a test accesses it |
| **Page components** | `HeaderPage`, `FooterPage` | UI shared by many pages is modelled once and reused |
| **Layered API architecture** *(planned)* | `src/api/` | Services → assertions → flows |
| **Factory** *(planned)* | `src/fixtures/` | Generates synthetic test data |
| **Strategy** *(planned, phase 5)* | Unified data reader | One interface, one reader class per file format |
| **Data-driven testing** | Phases 2–5 | The same test logic runs against many data sets |

---

## SOLID Principles

| Principle | How it is applied |
|---|---|
| **S**ingle Responsibility | Services only call APIs, assertions only validate, flows only orchestrate. Each page object represents one page. |
| **O**pen/Closed | New pages extend `BasePage` without modifying it. New data formats are added as new reader classes, not by editing existing ones. |
| **L**iskov Substitution | Any page object can be used wherever a `BasePage` is expected. |
| **I**nterface Segregation | Small, focused interfaces, such as a `DataReader` with a single `read()` method. |
| **D**ependency Inversion | Page objects receive Playwright's `page` through their constructor instead of creating it themselves, so the same classes work with any browser context. |

---

## Project Structure

```
├── .github/
│   ├── workflows/
│   │   ├── pr-checks.yml  # Fast gate on every push and pull request (typecheck + smoke tests)
│   │   └── regression.yml # Full suite on all browsers, nightly and on demand
│   └── pull_request_template.md
├── src/
│   ├── api/
│   │   ├── services/      # Raw API calls (no assertions)
│   │   ├── assertions/    # Response validation (positive and negative)
│   │   └── flows/         # Business processes built from services + assertions
│   ├── fixtures/          # Test data (JSON): loginData, inventoryData, footerData
│   ├── pages/
│   │   ├── BasePage.ts    # Base class for all page objects
│   │   ├── AppPage.ts     # Page manager: access to all pages and components
│   │   ├── auth/          # LoginPage
│   │   ├── inventory/     # InventoryPage
│   │   ├── header/        # HeaderPage component (burger menu, cart icon, badge)
│   │   └── footer/        # FooterPage component (social links, copyright)
│   └── utils/             # Generic helpers
├── tests/                 # Test specs, grouped by feature (auth, inventory, header, footer)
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
TEST_WORKERS=        # Optional: number of parallel workers (default 1)
```

### Run the tests

```bash
npm test                     # Run all tests on all browsers
npm run test:smoke           # Run only the tests tagged @smoke
npm run test:chromium        # Run all tests in Chromium only
npx playwright test --ui     # Interactive UI mode
npm run report               # Open the last HTML report
```

Extra Playwright options can be passed after `--`, for example `npm run test:smoke -- --project=chromium`.

---

## Scripts

| Command | Description |
|---|---|
| `npm run typecheck` | Type-checks the whole project with `tsc --noEmit` |
| `npm test` | Runs the full suite on all configured browsers |
| `npm run test:smoke` | Runs only the critical-path tests tagged `@smoke` |
| `npm run test:chromium` | Runs the full suite in Chromium only |
| `npm run report` | Opens the last HTML report |

---

## CI/CD

Tests run in GitHub Actions through two workflows with different jobs:

| Workflow | Triggers | What runs | Report |
|---|---|---|---|
| **PR Checks** (`pr-checks.yml`) | Every push and pull request to `main` | Type check, then the `@smoke` tests in Chromium | HTML report uploaded as a build artifact |
| **Regression** (`regression.yml`) | Nightly schedule, plus a manual **Run workflow** button | The full suite in Chromium, Firefox and WebKit | HTML report uploaded as a build artifact |

- **PR Checks is the merge gate.** It is kept fast so it can run on every change, and branch protection on `main` requires it to pass before a pull request can be merged.
- **Regression is the full safety net.** It runs every test on every browser, where speed matters less than coverage.
- **Reports are uploaded even when tests fail**, since a failure is when the report is needed. In CI, Playwright also prints a live log and adds failure notes directly to the pull request.
- **Retries:** in CI a failed test is retried up to twice, and a test that passes on retry is reported as flaky rather than hiding the problem.

### Secrets and variables

CI has no `.env` file. The workflows read the same values from the repository settings (**Settings → Secrets and variables → Actions**):

| Name | Type | Why |
|---|---|---|
| `STANDARD_USER` | Secret | Test account username |
| `STANDARD_PASSWORD` | Secret | Test account password |
| `BASE_URL` | Variable | Not sensitive, and visible in the logs for easier debugging |

### Running after a deployment

In a real project, the application's own deploy pipeline would start the regression run once a new build is live, using GitHub's `repository_dispatch` event (or `workflow_call` when both pipelines live in the same organisation). The demo application here is deployed by Sauce Labs, so this repository runs the regression on a schedule instead.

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

Test data lives in `src/fixtures/` as JSON files, imported with the `@fixtures/*` alias. Here "fixtures" means static test data files, not Playwright's `test.extend()` fixtures.

---

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| **0. Foundation** | Project setup, TypeScript config, `BasePage`, `AppPage`, environment loading | ✅ Done |
| **1. POM in action** | Page objects for a demo application, lazy getters in `AppPage`, first feature specs | 🔄 In progress: Login, Inventory, Header and Footer done; product details, cart and checkout next |
| **2. Data-driven framework (JSON + POM)** | Test data in JSON, negative testing for invalid inputs and error messages | 🔄 In progress: built alongside phase 1 (login, inventory and footer data in JSON; login negative tests) |
| **3. Dynamic test generation** | Generate one test per data row with descriptive titles | 🔄 Started: sort options and social links already generate one test per row |
| **4. CSV data-driven testing** | CSV as a data source, extended negative testing | ⏳ Planned |
| **5. Unified data reader** | One utility for CSV, Excel and JSON (Strategy pattern), replacing the separate readers | ⏳ Planned |
| **6. CI/CD integration** | GitHub Actions: tests triggered on every deployment and on scheduled jobs, published reports | 🔄 In progress: npm scripts, smoke tags and CI reporters done; workflows next |
| **7. BDD layer** | Gherkin feature files on top of the existing page objects and flows, using `playwright-bdd` | 💡 Future |

---

## Git Workflow

- Each phase is developed on its own branch, for example `feature/data-driven-json`.
- Work is merged into `main` through a pull request.
- Branch prefixes: `feature/` for new work, `fix/` for bug fixes, `chore/` for tooling and configuration, `docs/` for documentation.
