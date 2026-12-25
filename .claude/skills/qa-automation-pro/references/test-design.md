# Test design

## Case IDs

- Format `<PREFIX>-NN`, two digits, numbered in the order cases were designed: `PING-01`, `IDS-12`, `GET-07`, `PUT-21`, `DEL-09`.
- One prefix per endpoint or page. Keep the existing ones; pick a short new one for new areas (`CART-01`, `CHK-01`).
- Never renumber existing IDs. A new case gets the next free number, even if it belongs between two old ones.
- The ID appears in three places: the data row, the comment above the flow/assertion method, and the comment
  above the spec test (`//PUT-01 to PUT-05: ...`).

## Case table (show it before writing code)

| ID | Case | Input | Expected | Layer |
|---|---|---|---|---|
| PUT-01 | No token | no auth header | 403 `Forbidden`, booking unchanged | API |

Order: **negatives first, then positives**, the same order the flow's `xAll` runs them.

## What to cover per API endpoint

| Category | Examples |
|---|---|
| Auth | no auth, wrong token, empty token, wrong Basic credentials, wrong scheme (Bearer), valid auth on unknown id |
| Path / id | unknown id, 0, negative, text, huge number, decimals, SQL-like input (`1 OR 1=1`), padded / leading zeros |
| Body | each required field missing, empty `{}`, partial body, wrong types, malformed JSON, unknown extra fields |
| Values | boundaries (dates reversed, impossible dates, very long strings), text where numbers are expected |
| Behaviour | read-after-write via GET, idempotency (second delete), the same token used twice, the response carries no extra/sensitive fields |
| Query filters | exact match, case sensitivity, partial values, date boundaries (±1 day), invalid formats |

## What to cover per UI page

Happy path, each validation message (exact text), access without login, state after actions (count, badge,
URL), navigation in and out, and data-driven variations from CSV.

## Defects and quirks

- When the API does something wrong but consistently, **assert the actual behaviour** and name it in the case
  (`"Text price is stored as null"`). Add it to the README "Known behaviour" list and to known-behaviour.md.
- Never use `test.fail()` to track a defect: it passes on any failure, including a broken test.
- Dangerous behaviour (a request that deletes data) gets its own isolated resource and a loud comment.

## Prioritise

P1 = the endpoint/page does its main job, plus auth. P2 = validation and error paths. P3 = edge cases and
variations. If the user wants a short list, cut from P3 upward.
