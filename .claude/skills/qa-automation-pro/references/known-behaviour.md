# Known behaviour of the systems under test

Confirmed against the live services. Tests assert this behaviour on purpose. Check here before calling something a
new failure, and add every new finding here and in the README.

## Restful-Booker (`API_BASE_URL`)

| Area | Behaviour |
|---|---|
| `/ping` | Returns **201** `Created` (not 200), `text/plain`, even with `Accept: application/json` |
| Auth (`POST /auth`) | Bad credentials return **200** with `{ "reason": "Bad credentials" }`, not 401 |
| POST `/booking` | A missing required field returns **500**, not 400 |
| GET `/booking` filters | `checkin` is strict (>), `checkout` is <=, the reverse of the docs; an invalid date returns **500** |
| GET `/booking/{id}` | Unknown id returns **404** `Not Found`; `1.5` and `1 OR 1=1` are read as id 1 |
| GET `/booking/{id}` as XML | `Accept: application/xml` returns XML with `Content-Type: text/html`; `text/xml`, an uppercase type or a list of types returns **418** `I'm a Teapot` |
| PUT / PATCH / DELETE auth | Token only from the `Cookie: token=` header or Basic auth; **Bearer is ignored**; no auth returns **403** `Forbidden`, checked **before** the id |
| PUT / DELETE unknown id | **405** `Method Not Allowed` (not 404) |
| PUT bad body | Missing field, partial body, `{}` or malformed JSON → **400**; `firstname: 12345` → **500** |
| PUT accepted bad values | Text price stored as `null`; reversed or impossible dates stored as `0NaN-aN-aN` |
| PUT with `bookingid` in body | Returns **405** AND **deletes the booking** (critical) |
| PUT omitting `additionalneeds` | Keeps the old value (not a true replace); unknown fields such as `role` are ignored |
| DELETE | Success returns **201** `Created`; deleting again → **405** |
| PATCH | Not automated on purpose (see README) |
| Data | **Resets periodically**: ids drop from about 68k to about 1k. A booking can vanish between create and search. Causes rare GetBookingIds flakes; CI retries (2) cover them |

## saucedemo (`BASE_URL`)

| Area | Behaviour |
|---|---|
| Login errors | Exact texts live in `src/fixtures/loginData.json` |
| Locked-out user | Login fails with the locked-out message |
| Deep link without login | Opening `/inventory.html` directly shows the "You can only access..." error on the login page |
