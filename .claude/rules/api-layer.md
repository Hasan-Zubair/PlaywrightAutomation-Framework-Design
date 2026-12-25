---
paths:
  - "src/api/**"
  - "tests/api/**"
  - "src/fixtures/factories/**"
---

# API layer rules

Full guide: `.claude/skills/qa-automation-pro/references/api-layer.md`. Confirmed API quirks:
`.claude/skills/qa-automation-pro/references/known-behaviour.md`. Check it before calling a response "wrong".

- **Order of work:** data block in `apiData.json` → service method → assertion methods → flow methods →
  `AppPage` getter (new flow only) → spec block.
- **Services:** constructor holds `request`, `baseUrl` (`process.env.API_BASE_URL!`) and `endpoints`. Every method
  returns `ApiResult<T>` via `Helper.safeParseJson`. No `expect`, no logging. Add a generic `T` when negative
  cases return text. Use `...WithBody` / `...WithRawBody` variants for invalid bodies. Auth headers only from
  `getHeadersWithToken` / `getHeadersWithBasicAuth`.
- **Assertions:** `static verify*(response, body, ...expected): void`. Always the exact status, then the body
  (`toEqual` for objects, exact text for text). A case-ID comment above each method.
- **Flows:** `import { XAssertions as Assertions }`. Methods end in `Negative` / `Positive` / `All`; `xAll` runs
  negatives first. Negative loops live inside the flow. Shared inputs (`created`, `token`) are parameters.
  Destructive cases create their own booking. Log the banner, `${row.id} ${row.case}` and the response, never a
  token or an Authorization header.
- **Writes are read back** with a GET; rejected requests are followed by an "unchanged" check.
- **Specs:** `test.describe.serial` with a setup test when tests share state, otherwise a plain `describe`.
  `//<IDs>: <what>` above each test. Credentials from `process.env.API_USERNAME!` / `API_PASSWORD!`.
- **`BookingFactory.create(overrides)`** is shallow: always override `bookingdates` as a complete object.
