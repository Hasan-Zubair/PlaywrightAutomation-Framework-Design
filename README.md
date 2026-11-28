# Playwright Automation Framework Design

A test automation framework built from scratch with **Playwright** and **TypeScript**, designed around the **Page Object Model** and **SOLID** principles. It covers UI and API testing, data-driven testing from JSON, CSV and Excel, negative testing, and CI/CD integration.

The framework is built in phases, one feature branch and pull request per phase, so the commit history shows how it was designed and grown step by step.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Design Patterns](#design-patterns)
- [SOLID Principles](#solid-principles)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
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
| GitHub Actions *(planned)* | CI/CD: tests on every deployment and on a schedule |

---

## Architecture

```mermaid
flowchart TD
    Spec["Test spec"] --> Fixture["Fixtures<br/>(dependency injection)"]
    Fixture --> App["AppPage<br/>(page manager, lazy getters)"]
    App --> Pages["Page objects<br/>(extend BasePage)"]
    App --> Flows["API flows"]
    Flows --> Services["API services<br/>(HTTP calls only)"]
    Flows --> Assertions["API assertions<br/>(response validation)"]
    Spec --> Data["Test data<br/>(JSON / CSV / Excel, factories)"]
```

- **Specs** describe behaviour. They never contain locators or raw HTTP calls.
- **Fixtures** create `AppPage` and inject it into each test.
- **`AppPage`** is the single entry point to every page object and API flow.
- **Page objects** own locators and page actions, and extend `BasePage`.
- **API layer** is split into three responsibilities:
  - **Services** send HTTP requests and return `{ response, body }`, with no assertions.
  - **Assertions** validate responses, for both positive and negative cases.
  - **Flows** combine services and assertions into business processes.

---

## Design Patterns

| Pattern | Where | Purpose |
|---|---|---|
| **Page Object Model** | `src/pages/` | Each page is a class with its own locators and actions |
| **Inheritance (base class)** | `BasePage` | Shared navigation, interaction and wait helpers for all pages |
| **Page Manager / Facade** | `AppPage` | One entry point to all pages and flows |
| **Lazy initialisation** | `AppPage` getters | Pages and flows are created on first access, then reused |
| **Layered API architecture** | `src/api/` | Services → assertions → flows |
| **Dependency injection** | `src/fixtures/` | Playwright fixtures provide ready-made objects to tests |
| **Factory** | `src/data/` | Generates synthetic test data |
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
| **D**ependency Inversion | Tests depend on abstractions injected through fixtures, not on concrete classes they create themselves. |

---

## Project Structure

```
├── src/
│   ├── api/
│   │   ├── services/      # Raw API calls (no assertions)
│   │   ├── assertions/    # Response validation (positive and negative)
│   │   └── flows/         # Business processes built from services + assertions
│   ├── data/              # Test data and data factories
│   ├── fixtures/          # Playwright fixtures (dependency injection)
│   ├── pages/
│   │   ├── BasePage.ts    # Base class for all page objects
│   │   └── AppPage.ts     # Page manager: access to all pages and flows
│   └── utils/             # Generic helpers
├── tests/                 # Test specs, grouped by feature
├── global-setup.ts        # Runs once before the suite
├── playwright.config.ts   # Playwright configuration
├── tsconfig.json          # TypeScript configuration (strict, path aliases)
└── .env                   # Local environment variables (not committed)
```

### Path aliases

Imports use aliases instead of long relative paths:

| Alias | Points to |
|---|---|
| `@pages/*` | `src/pages/*` |
| `@api/*` | `src/api/*` |
| `@fixtures/*` | `src/fixtures/*` |
| `@data/*` | `src/data/*` |
| `@utils/*` | `src/utils/*` |

---

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm

### Installation

```bash
git clone https://github.com/Hasan-Zubair/PlaywrightAutomation-Framework-Design.git
cd PlaywrightAutomation-Framework-Design
npm install
npx playwright install
```

### Environment variables

Create a `.env` file in the project root. It is git-ignored and never committed.

```bash
BASE_URL=        # Application under test
TEST_WORKERS=    # Optional: number of parallel workers (default 1)
```

### Run the tests

```bash
npx playwright test                    # Run all tests
npx playwright test --project=chromium # Run in one browser
npx playwright test --ui               # Interactive UI mode
npx playwright show-report             # Open the HTML report
```

---

## Scripts

| Command | Description |
|---|---|
| `npm run typecheck` | Type-checks the whole project with `tsc --noEmit` |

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

---

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| **0. Foundation** | Project setup, TypeScript config, `BasePage`, `AppPage`, environment loading | ✅ Done |
| **1. POM in action** | Page objects for a demo application, lazy getters in `AppPage`, fixtures, first feature specs | 🔄 In progress |
| **2. Data-driven framework (JSON + POM)** | Test data in JSON, negative testing for invalid inputs and error messages | ⏳ Planned |
| **3. Dynamic test generation** | Generate one test per data row with descriptive titles | ⏳ Planned |
| **4. CSV data-driven testing** | CSV as a data source, extended negative testing | ⏳ Planned |
| **5. Unified data reader** | One utility for CSV, Excel and JSON (Strategy pattern), replacing the separate readers | ⏳ Planned |
| **6. CI/CD integration** | GitHub Actions: tests triggered on every deployment and on scheduled jobs, published reports | ⏳ Planned |
| **7. BDD layer** | Gherkin feature files on top of the existing page objects and flows, using `playwright-bdd` | 💡 Future |

---

## Git Workflow

- Each phase is developed on its own branch, for example `feature/data-driven-json`.
- Work is merged into `main` through a pull request.
- Branch prefixes: `feature/` for new work, `fix/` for bug fixes, `chore/` for tooling and configuration, `docs/` for documentation.
