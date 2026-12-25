# Triage: red or flaky runs

Goal: group failures by **root cause**, classify each one, and propose the smallest correct fix. Never "fix" by
adding waits, retries, skips or a looser expected value.

## 1. Collect the evidence

- **CI (GitHub Actions):** `gh run list --workflow=pr-checks.yml --limit 5` (or `regression.yml`), then
  `gh run view <id> --log-failed`. The HTML report is the `playwright-report` artifact:
  `gh run download <id> -n playwright-report`. Some runs name it per browser, so check `gh run view <id>` for the
  artifact names.
- **Local:** `npx playwright test <spec> --project=chromium --reporter=list`, then `npm run report`.
- **Traces:** retries record a trace (`trace: on-first-retry`). Open it with `npx playwright show-trace <zip>`.
- **Machine-readable:** add `--reporter=json` on the command line and redirect it to a file. This needs no
  config change.

## 2. Classify every failure

| Class | Signals | Action |
|---|---|---|
| **App defect / behaviour change** | Fails every run; the API or page returns something new (status, text, field) | Confirm with a direct request or screenshot. If the API really changed, update the data/assertion and the README "Known behaviour". If it's a regression, report it |
| **Shared-data flake** | GetBookingIds misses a just-created booking, ids drop sharply, a 404 on a fresh id; passes on rerun | Known Restful-Booker data reset (known-behaviour.md). CI retries cover it. Re-run once; if it repeats, investigate |
| **Order / shared state** | Passes alone, fails in the full run, or the opposite; `undefined` token or booking | Check `describe.serial` and that the setup test ran first; a destructive test must run last or use its own data |
| **Environment** | `undefined` URL, 401 on auth, all tests fail at once | Missing `.env` / CI secret or variable (`API_BASE_URL`, `API_USERNAME`, ...). Never print the values |
| **Locator / UI change** | Timeout waiting for a locator; strict-mode violation | Re-inspect the page; update the locator in the page object (stable attribute) |
| **Test bug** | TS error, wrong expected value, wrong placeholder, timezone date shift | Fix the test; for dates, keep UTC (`shiftDate` uses `T00:00:00Z`) |
| **Browser-specific** | Fails only on firefox/webkit in `regression.yml` | Compare the traces; check viewport or launch args (`--start-maximized` is Chromium-only) |

## 3. Flaky or broken?

- Passed on retry in CI (status "flaky" in the report) → flaky. Run locally with
  `--repeat-each=5 --retries=0` to reproduce it.
- Failed in all 3 attempts → broken, so treat it as deterministic.

## 4. Report

```
## Triage: <workflow> run <id>

| # | Test | Class | Root cause | Fix |
|---|---|---|---|---|
| 1 | Booking.spec.ts › Verify ... | Shared-data flake | data reset between create and search | none: covered by CI retries |

**Summary:** <n> failures → <n> root causes. <App defects to report, if any>
```

Group failures that share a root cause into one row and list every affected test.
