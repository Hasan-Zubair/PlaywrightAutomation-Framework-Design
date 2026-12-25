---
paths:
  - "src/fixtures/**"
---

# Test data rules

- **`apiData.json`:** one top-level key per endpoint. Expected responses are small objects
  (`{ "expectedStatus": 404, "expectedText": "Not Found" }`). Every case row has an `id` and a `case`, plus only
  the inputs that case needs.
- **Case IDs** are `<PREFIX>-NN`, unique across the file, never renumbered; a new case takes the next free number.
- **Runtime values** use placeholders (`{id}`, `{firstname}`, `{checkin+1}`) that the flow resolves.
- **Accepted-but-wrong** behaviour keeps both the input and what is stored (`override` + `expectedStored`).
- **UI data:** expected texts in `<area>Data.json`; data-driven rows in CSV with a header row matching the row interface.
- **Synthetic data only.** Valid bodies come from `BookingFactory` (faker). Never real names tied to accounts,
  emails, phone numbers, national IDs or bank details. Credentials never go in fixtures; they come from `.env`.
- After editing `apiData.json`, run the audit (`node .claude/skills/qa-automation-pro/scripts/audit.mjs`); it checks
  `id`/`case` and duplicate IDs.
