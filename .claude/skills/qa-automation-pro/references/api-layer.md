# Adding an API endpoint

Worked examples: `PingService` / `PingAssertions` / `PingFlow` / `Ping.spec.ts` (small), and the `Booking*` files
(auth, CRUD, factories, placeholders). Copy their shape, not their cases.

## 1. Data block: `src/fixtures/factories/apiData.json`

One top-level key per endpoint (`ping`, `bookingIds`, `updateBooking`, ...). Inside it:
- **Expected responses** as small objects: `"notFound": { "expectedStatus": 404, "expectedText": "Not Found" }`
- **Case arrays**, where every row has an `id` and a `case`, plus only the inputs that case needs:

```json
"unknownIds": [
  { "id": "GET-01", "case": "Id that does not exist", "bookingId": "999999999" },
  { "id": "GET-02", "case": "Zero", "bookingId": "0" }
]
```

- Rows that need a value created at runtime use placeholders (`"{id}"`, `"{firstname}"`, `"{checkin+1}"`),
  resolved in the flow (see `resolveFilters` in `BookingFlow`).
- Accepted-but-wrong behaviour keeps both the input and what the API stores: `override` + `expectedStored`.
- IDs are unique across the whole file and run in order with no gaps (`scripts/audit.mjs` checks uniqueness).

## 2. Service: `src/api/services/<Name>Service.ts`

```ts
export class XService {
  private readonly request: APIRequestContext;
  private readonly baseUrl: string;
  private readonly endpoints: { thing: string };

  constructor(request: APIRequestContext) {
    this.request = request;
    this.baseUrl = process.env.API_BASE_URL!;
    this.endpoints = { thing: `${this.baseUrl}/thing` };
  }

  async getThing<T = Thing>(id: string | number, headers = this.headers): Promise<ApiResult<T>> {
    const response = await this.request.get(`${this.endpoints.thing}/${id}`, { headers });
    const body = await Helper.safeParseJson<T>(response);
    return { response, body };
  }
}
```

Rules:
- Every method returns `ApiResult<T>`, with no `expect` and no logging.
- Add a **generic `T`** when negative cases return a different body type (e.g. `string` for `"Not Found"`).
- Add `...WithBody(requestBody: Record<string, unknown>)` and `...WithRawBody(rawBody: string)` variants when
  negative cases need invalid or malformed bodies. Keep the typed method for the happy path.
- Auth headers come from helpers (`getHeadersWithToken`, `getHeadersWithBasicAuth`), never built inside a flow.
- Response interfaces (`Booking`, `CreatedBooking`) are exported from the service file.

## 3. Assertions: `src/api/assertions/<Name>Assertions.ts`

```ts
// GET-01 to GET-05: unknown ids return 404 Not Found
static verifyThingNotFound(response: APIResponse, body: string, expected: ExpectedTextResponse): void {
  expect(response.status()).toBe(expected.expectedStatus);
  expect(body).toBe(expected.expectedText);
}
```

Rules:
- Static, `void`, with the parameters in this order: `(response, body, ...expected)`.
- **Exact status, always.** Then the body: `toEqual` for full objects, exact text for text bodies, and
  `not.toHaveProperty` for fields that must be absent.
- Read-after-write: when a write is checked, the flow GETs the resource again and calls an assertion
  (`verifyBookingDetails`, `verifyBookingUnchanged`).
- A comment above each method gives the case IDs it covers and the quirk it encodes.

## 4. Flow: `src/api/flows/<Name>Flow.ts`

```ts
import { XAssertions as Assertions } from "@api/assertions/XAssertions";   // alias is mandatory

export class XFlow {
  private readonly api: XService;
  constructor(request: APIRequestContext) { this.api = new XService(request); }

  // GET-01 to GET-05: unknown ids return 404
  async getThingNotFoundNegative(): Promise<void> {
    console.log("-------------------------------Get Thing Not Found (Negative Only)---------------------------");
    for (const row of apiData.getThing.unknownIds) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, row.bookingId);
      const { response, body } = await this.api.getThing<string>(row.bookingId);
      console.log("\x1b[1mGet Thing Response:\x1b[0m", body);
      Assertions.verifyThingNotFound(response, body, apiData.getThing.notFound);
    }
  }

  async getThingAll(...): Promise<void> {   // negatives first, then positives
    await this.getThingNotFoundNegative();
    await this.getThingPositive(...);
  }
}
```

Rules:
- Method names end in `Negative`, `Positive` or `All`. `xAll` runs every negative, then every positive.
- Negative loops live **inside** the flow, so one spec test covers a whole group of case rows.
- Inputs that tests share (`created: { bookingId, booking }`, `token`) are **parameters**, not fields.
- Return objects that later tests need (`createBookingPositive` returns `{ bookingId, booking }`).
- Destructive cases that would break shared state (e.g. PUT with `bookingid` deletes the booking) create their
  **own** resource first.
- Private helpers (`resolveFilters`, `shiftDate`, `buildAuthHeaders`, `removeField`) sit at the bottom of the class.

## 5. AppPage getter (new flow only)

```ts
get thingFlow(): ThingFlow {
  return new ThingFlow(this.request);
}
```

## 6. Spec block: `tests/api/<Name>.spec.ts`

```ts
test.describe.serial("Get Thing API Tests", () => {
  let appPage: AppPage;
  let created: { bookingId: number; booking: Booking };

  test.beforeEach(async ({ page, request }) => { appPage = new AppPage(page, request); });

  test("Setup: create a booking", async () => {
    created = await appPage.bookingFlow.createBookingPositive();
  });

  // ==================== NEGATIVE ====================

  //GET-01 to GET-05: unknown ids return 404
  test("Verify unknown booking ids return Not Found", async () => {
    await appPage.thingFlow.getThingNotFoundNegative();
  });

  // ==================== POSITIVE ====================
  ...
});
```

- One flow method per test, with a comment giving the case IDs above each test.
- Credentials come from `process.env.API_USERNAME!` / `process.env.API_PASSWORD!`, never literals.

## Checklist before Phase 4

- [ ] Every case in the table has a row with `id` and `case`
- [ ] No `expect` in the service or the flow; the flow imports `... as Assertions`
- [ ] Every assertion checks the exact status and the body
- [ ] Writes are read back with a GET
- [ ] New defects are added to the README "Known behaviour" list and to known-behaviour.md
- [ ] README test counts updated (test count and case count)
