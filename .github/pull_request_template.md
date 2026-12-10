## Summary

<!-- What does this PR change, and why? One or two sentences. -->

## Type of change

- [ ] New page object or component
- [ ] New or updated tests
- [ ] Test data change
- [ ] Framework or configuration (config, utilities, CI)
- [ ] Refactor (no change in behaviour)
- [ ] Bug fix
- [ ] Documentation

## Changes

<!-- The main changes, one per line. -->

-

## How it was tested

<!-- Commands you ran and their result, e.g. "npm run test:chromium: 46 passed". -->

- [ ] `npm run typecheck` passes
- [ ] Tests pass locally
- [ ] PR Checks workflow passes

## Checklist

- [ ] Locators and actions live in page objects, not in specs
- [ ] Assertions are in `verify…` methods; action methods only act
- [ ] Expected values come from test data in `src/fixtures/`, not hard-coded in specs
- [ ] No hard waits (`waitForTimeout`) added
- [ ] Only synthetic test data; no credentials or `.env` values committed
- [ ] File names follow the conventions (PascalCase classes, `Name.spec.ts`)
- [ ] README updated if the structure, scripts or roadmap changed

## Related

<!-- Roadmap phase, issue or test-case IDs (e.g. Phase 6, TC 17–21). Delete if not applicable. -->
