# Quality gates and report

Run every gate from the repo root. A change is **done** only when all of them pass. Never skip a gate silently:
if one cannot run (no `.env`, no network), say which one and why.

| # | Gate | Command | Pass when |
|---|---|---|---|
| 1 | Types | `npm run typecheck` | 0 errors |
| 2 | House rules | `node .claude/skills/qa-automation-pro/scripts/audit.mjs` | no Blocker / Major |
| 3 | Behaviour | `npx playwright test tests/<path>.spec.ts --project=chromium` | all green |
| 4 | Stability | `npx playwright test tests/<path>.spec.ts --project=chromium --repeat-each=3 --retries=0` | all green |
| 5 | Mutation | temporarily change one expected value in the data block, run, see it fail, revert | the test fails for the right reason |
| 6 | Regression | `npm run test:chromium` (before opening a PR) | all green, or every failure explained |

Notes:
- Gates 3–6 call live services (saucedemo, Restful-Booker). They need `.env` (see `.env.example`).
- For `describe.serial` blocks, gate 4 repeats the whole block, so the setup test runs again each time. That is expected.
- Run gate 5 with the edit reverted afterwards, and confirm `git diff` shows no leftover change.
- Restful-Booker is shared and resets its data, so a single GetBookingIds miss is a known flake (see
  known-behaviour.md). Re-run it once. If it fails twice, investigate.

## Review checklist (self-check before reporting)

- Assertions check exact status AND body. Would the test fail if the feature broke in the most likely way?
- No `expect` in services/flows; the flow uses the `Assertions` alias; spec tests call exactly one flow/page method.
- Every data row has `id` + `case`; IDs are unique and also appear in the flow and spec comments.
- No literal credentials, no logged secrets, no real personal data (faker only).
- No `.only`, `waitForTimeout`, `force: true`, positional locators, or unused imports.
- README updated: test counts, case counts, new known behaviour.

## Final report format

```
## Done: <what was added>

**Files:** <list>
**Cases:** <n> cases in <n> tests (<ID range>)

| Gate | Result |
|---|---|
| Typecheck | pass |
| Audit | 0 blocker, 0 major, <n> minor |
| Spec (chromium) | <n> passed |
| Stability (x3, no retries) | <n> passed |
| Mutation | <which value>, failed as expected, reverted |

**Defects found in the app:** <list, or none>
**Not covered:** <cases left out and why>
**Next:** <e.g. update README counts, open a PR>
```
