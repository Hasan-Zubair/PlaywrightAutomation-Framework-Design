import { APIRequestContext } from "@playwright/test";
import { faker } from "@faker-js/faker";
import {
  Booking,
  BookingFilters,
  BookingService,
  CreatedBooking,
} from "@api/services/BookingService";
import { BookingAssertions as Assertions } from "@api/assertions/BookingAssertions";
import { BookingFactory } from "@fixtures/factories/BookingFactory";
import apiData from "@fixtures/factories/apiData.json";

/**
 * Layer 3: Flow Orchestrator - Composes API calls (Layer 1) + Assertions (Layer 2).
 *   <name>Positive() → happy path, returns what the next step needs
 *   <name>Negative() → negative cases only
 *   <name>All()      → negatives first, then the positives
 */
export class BookingFlow {
  private readonly api: BookingService;

  constructor(request: APIRequestContext) {
    this.api = new BookingService(request);
  }

  // ==========================================================================
  //  CREATE BOOKING (POST /booking)
  // ==========================================================================

  // BOOK-01 to BOOK-07: each required field removed in turn returns 500
  async createBookingWithMissingFieldsNegative(): Promise<void> {
    console.log(
      "-------------------------------Create Booking - Missing Fields (Negative Only)---------------------------",
    );

    for (const row of apiData.booking.missingFields) {
      console.log(`\x1b[1m${row.id} ${row.case}\x1b[0m`);
      const requestBody = this.removeField(BookingFactory.create(), row.field);
      const { response, body } =
        await this.api.createBookingWithBody(requestBody);
      console.log("\x1b[1mCreate Booking Response:\x1b[0m", body);
      Assertions.verifyServerError(response, body, apiData.booking.serverError);
    }
  }

  // BOOK-08 to BOOK-11: empty body, array body and wrongly typed firstname return 500
  async createBookingWithInvalidBodiesNegative(): Promise<void> {
    console.log(
      "-------------------------------Create Booking - Invalid Bodies (Negative Only)---------------------------",
    );

    for (const row of apiData.booking.invalidRawBodies) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, row.rawBody);
      const { response, body } = await this.api.createBookingWithRawBody(
        row.rawBody,
      );
      console.log("\x1b[1mCreate Booking Response:\x1b[0m", body);
      Assertions.verifyServerError(response, body, apiData.booking.serverError);
    }

    for (const row of apiData.booking.invalidFieldValues) {
      console.log(
        `\x1b[1m${row.id} ${row.case}:\x1b[0m`,
        JSON.stringify(row.override),
      );
      const { response, body } = await this.api.createBookingWithBody({
        ...BookingFactory.create(),
        ...row.override,
      });
      console.log("\x1b[1mCreate Booking Response:\x1b[0m", body);
      Assertions.verifyServerError(response, body, apiData.booking.serverError);
    }
  }

  // BOOK-12: malformed JSON returns 400
  async createBookingWithMalformedJsonNegative(): Promise<void> {
    console.log(
      "-------------------------------Create Booking - Malformed JSON (Negative Only)---------------------------",
    );

    const { response, body } = await this.api.createBookingWithRawBody(
      apiData.booking.malformedJson.rawBody,
    );
    console.log("\x1b[1mCreate Booking Response:\x1b[0m", body);
    Assertions.verifyBadRequest(response, body, apiData.booking.badRequest);
  }

  // BOOK-13 to BOOK-20: invalid values the API accepts (known defects), checks what it stores
  async createBookingWithInvalidValuesNegative(): Promise<void> {
    console.log(
      "-------------------------------Create Booking - Invalid Values Accepted (Negative Only)---------------------------",
    );

    for (const row of apiData.booking.acceptedInvalid) {
      console.log(
        `\x1b[1m${row.id} ${row.case}:\x1b[0m`,
        JSON.stringify(row.override),
      );
      const { response, body } =
        await this.api.createBookingWithBody<CreatedBooking>({
          ...BookingFactory.create(),
          ...row.override,
        });
      console.log(
        "\x1b[1mCreate Booking Response:\x1b[0m",
        JSON.stringify(body, null, 2),
      );
      Assertions.verifyStoredValues(response, body, row.expectedStored);
    }
  }

  // BOOK-21: valid booking; returns the id and the sent data for the next steps
  async createBookingPositive(): Promise<{
    bookingId: number;
    booking: Booking;
  }> {
    console.log(
      "-------------------------------Create Booking (Positive Only)---------------------------",
    );

    const booking = BookingFactory.create();
    const { response, body } = await this.api.createBooking(booking);
    console.log(
      "\x1b[1mCreate Booking Response:\x1b[0m",
      JSON.stringify(body, null, 2),
    );
    Assertions.verifyBookingCreated(response, body, booking);

    return { bookingId: body.bookingid, booking };
  }

  // BOOK-22: every create issues a new id
  async createBookingTwicePositive(): Promise<void> {
    console.log(
      "-------------------------------Create Booking Twice - New Id Each Time---------------------------",
    );

    const { bookingId: firstId } = await this.createBookingPositive();
    const { bookingId: secondId } = await this.createBookingPositive();
    Assertions.verifyBookingIdsAreDifferent(firstId, secondId);
  }

  // BOOK-23 to BOOK-28: optional field, type conversion, zero price, extra field, long name, script tag
  async createBookingVariationsPositive(): Promise<void> {
    console.log(
      "-------------------------------Create Booking - Accepted Variations (Positive Only)---------------------------",
    );

    for (const row of apiData.booking.acceptedVariations) {
      console.log(
        `\x1b[1m${row.id} ${row.case}:\x1b[0m`,
        JSON.stringify(row.override),
      );
      const { response, body } =
        await this.api.createBookingWithBody<CreatedBooking>({
          ...BookingFactory.create(),
          ...row.override,
        });
      console.log(
        "\x1b[1mCreate Booking Response:\x1b[0m",
        JSON.stringify(body, null, 2),
      );
      Assertions.verifyStoredValues(
        response,
        body,
        row.expectedStored,
        row.absentKeys,
      );
    }

    // BOOK-23: additionalneeds left out
    const optional = apiData.booking.optionalField;
    console.log(`\x1b[1m${optional.id} ${optional.case}\x1b[0m`);
    const withoutField = await this.api.createBookingWithBody<CreatedBooking>(
      this.removeField(BookingFactory.create(), optional.field),
    );
    Assertions.verifyStoredValues(
      withoutField.response,
      withoutField.body,
      {},
      [optional.field],
    );

    // BOOK-27: long firstname, built here because a 300-character string doesn't belong in JSON
    const longName = "a".repeat(apiData.booking.longFirstname.length);
    console.log(
      `\x1b[1m${apiData.booking.longFirstname.id} ${apiData.booking.longFirstname.case}\x1b[0m`,
    );
    const withLongName = await this.api.createBookingWithBody<CreatedBooking>({
      ...BookingFactory.create(),
      firstname: longName,
    });
    Assertions.verifyStoredValues(withLongName.response, withLongName.body, {
      firstname: longName,
    });
  }

  // Negatives first, then the positives; returns the created booking
  async createBookingAll(): Promise<{ bookingId: number; booking: Booking }> {
    await this.createBookingWithMissingFieldsNegative();
    await this.createBookingWithInvalidBodiesNegative();
    await this.createBookingWithMalformedJsonNegative();
    await this.createBookingWithInvalidValuesNegative();
    await this.createBookingTwicePositive();
    await this.createBookingVariationsPositive();
    return this.createBookingPositive();
  }

  // ==========================================================================
  //  GET BOOKING IDS (GET /booking)
  //  Every method searches for one booking created by createSearchableBookingPositive()
  // ==========================================================================

  // Creates a booking with a unique first and last name, so a name search can only match ours
  async createSearchableBookingPositive(): Promise<{
    bookingId: number;
    booking: Booking;
  }> {
    console.log(
      "-------------------------------Create Searchable Booking (Positive Only)---------------------------",
    );

    const uniqueSuffix = Date.now();
    const booking = BookingFactory.create({
      firstname: `${faker.person.firstName()}${uniqueSuffix}`,
      lastname: `${faker.person.lastName()}${uniqueSuffix}`,
    });
    const { response, body } = await this.api.createBooking(booking);
    console.log(
      "\x1b[1mCreate Booking Response:\x1b[0m",
      JSON.stringify(body, null, 2),
    );
    Assertions.verifyBookingCreated(response, body, booking);

    return { bookingId: body.bookingid, booking };
  }

  // IDS-01 to IDS-08, IDS-12 to IDS-14: filters that must NOT return our booking
  async getBookingIdsExcludedNegative(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get Booking Ids - Not Matching (Negative Only)---------------------------",
    );

    for (const row of apiData.bookingIds.excluded) {
      const filters = this.resolveFilters(row.filters, created.booking);
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, JSON.stringify(filters));
      const { response, body } = await this.api.getBookingIds(filters);
      console.log("\x1b[1mGet Booking Ids Response:\x1b[0m", JSON.stringify(body));
      Assertions.verifyBookingExcluded(response, body, created.bookingId);
    }
  }

  // IDS-09 to IDS-11: impossible or text dates return 500 (should be 400, known defect)
  async getBookingIdsWithInvalidDatesNegative(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get Booking Ids - Invalid Dates (Negative Only)---------------------------",
    );

    for (const row of apiData.bookingIds.invalidDates) {
      const filters = this.resolveFilters(row.filters, created.booking);
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, JSON.stringify(filters));
      const { response, body } = await this.api.getBookingIds(filters);
      console.log("\x1b[1mGet Booking Ids Response:\x1b[0m", body);
      // The 500 body is plain text, not a list of ids
      Assertions.verifyServerError(
        response,
        body as unknown as string,
        apiData.booking.serverError,
      );
    }
  }

  // IDS-15 to IDS-17: a unique name returns exactly our booking
  async getBookingIdsExactMatchPositive(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get Booking Ids - Exact Match (Positive Only)---------------------------",
    );

    for (const row of apiData.bookingIds.exactMatch) {
      const filters = this.resolveFilters(row.filters, created.booking);
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, JSON.stringify(filters));
      const { response, body } = await this.api.getBookingIds(filters);
      console.log("\x1b[1mGet Booking Ids Response:\x1b[0m", JSON.stringify(body));
      Assertions.verifyExactMatch(response, body, created.bookingId);
    }
  }

  // IDS-18 to IDS-22: date filters and unknown params that still return our booking
  async getBookingIdsIncludedPositive(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get Booking Ids - Matching Filters (Positive Only)---------------------------",
    );

    for (const row of apiData.bookingIds.included) {
      const filters = this.resolveFilters(row.filters, created.booking);
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, JSON.stringify(filters));
      const { response, body } = await this.api.getBookingIds(filters);
      console.log("\x1b[1mGet Booking Ids Response:\x1b[0m", JSON.stringify(body));
      Assertions.verifyBookingIncluded(response, body, created.bookingId);
    }
  }

  // IDS-23: no filters returns every booking id, including ours
  async getAllBookingIdsPositive(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get All Booking Ids (Positive Only)---------------------------",
    );

    const { response, body } = await this.api.getBookingIds();
    // The full list can hold tens of thousands of ids, so only the count is logged
    console.log("\x1b[1mGet All Booking Ids:\x1b[0m", `${body.length} ids`);
    Assertions.verifyAllBookingIds(response, body, created.bookingId);
  }

  // Negatives first, then the positives
  async getBookingIdsAll(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    await this.getBookingIdsExcludedNegative(created);
    await this.getBookingIdsWithInvalidDatesNegative(created);
    await this.getBookingIdsExactMatchPositive(created);
    await this.getBookingIdsIncludedPositive(created);
    await this.getAllBookingIdsPositive(created);
  }

  // ==========================================================================
  //  GET BOOKING (GET /booking/{id})
  // ==========================================================================

  // GET-01 to GET-05: unknown, zero, negative, text and oversized ids return 404
  async getBookingNotFoundNegative(): Promise<void> {
    console.log(
      "-------------------------------Get Booking - Not Found (Negative Only)---------------------------",
    );

    for (const row of apiData.getBooking.unknownIds) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, row.bookingId);
      const { response, body } = await this.api.getBooking<string>(row.bookingId);
      console.log("\x1b[1mGet Booking Response:\x1b[0m", body);
      Assertions.verifyBookingNotFound(response, body, apiData.getBooking.notFound);
    }
  }

  // GET-06, GET-07: loosely parsed ids return the same booking as the id they start with (known defect)
  async getBookingWithLooseIdNegative(): Promise<void> {
    console.log(
      "-------------------------------Get Booking - Loosely Parsed Id (Negative Only)---------------------------",
    );

    for (const row of apiData.getBooking.looseIds) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, `"${row.bookingId}" vs "${row.sameAs}"`);
      const actual = await this.api.getBooking<unknown>(encodeURIComponent(row.bookingId));
      const expected = await this.api.getBooking<unknown>(row.sameAs);
      console.log("\x1b[1mGet Booking Response:\x1b[0m", JSON.stringify(actual.body));
      Assertions.verifySameResponse(actual.response, actual.body, expected.response, expected.body);
    }
  }

  // GET-08: the booking is returned exactly as it was created
  async getBookingPositive(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get Booking (Positive Only)---------------------------",
    );

    const { response, body } = await this.api.getBooking(created.bookingId);
    console.log("\x1b[1mGet Booking Response:\x1b[0m", JSON.stringify(body, null, 2));
    Assertions.verifyBookingDetails(response, body, created.booking);
  }

  // GET-09, GET-10: leading zeros and surrounding spaces still find the booking
  async getBookingWithIdVariationsPositive(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get Booking - Id Variations (Positive Only)---------------------------",
    );

    for (const row of apiData.getBooking.idVariations) {
      const path = row.path.replace("{id}", String(created.bookingId));
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, `"${path}"`);
      const { response, body } = await this.api.getBooking(encodeURIComponent(path));
      console.log("\x1b[1mGet Booking Response:\x1b[0m", JSON.stringify(body));
      Assertions.verifyBookingDetails(response, body, created.booking);
    }
  }

  // Negatives first, then the positives
  async getBookingAll(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    await this.getBookingNotFoundNegative();
    await this.getBookingWithLooseIdNegative();
    await this.getBookingPositive(created);
    await this.getBookingWithIdVariationsPositive(created);
  }

  // ==========================================================================
  //  HELPERS
  // ==========================================================================

  // Replaces placeholders such as {firstname} or {checkin-1} with values from the created booking.
  // Values without braces (e.g. "NoSuchPersonXyz", "2032-13-45") are sent unchanged.
  // The type allows undefined because TypeScript adds the keys one JSON row has and another lacks as optional.
  private resolveFilters(
    filters: Record<string, string | undefined>,
    booking: Booking,
  ): BookingFilters {
    const { checkin, checkout } = booking.bookingdates;
    const values: Record<string, string> = {
      firstname: booking.firstname,
      lastname: booking.lastname,
      firstnameLower: booking.firstname.toLowerCase(),
      firstnameUpper: booking.firstname.toUpperCase(),
      firstnamePartial: booking.firstname.slice(0, 5),
      firstnamePadded: ` ${booking.firstname} `,
      checkin,
      checkout,
      "checkin-1": this.shiftDate(checkin, -1),
      "checkin+1": this.shiftDate(checkin, 1),
      "checkout-1": this.shiftDate(checkout, -1),
      "checkout+1": this.shiftDate(checkout, 1),
    };

    const resolved: Record<string, string> = {};
    for (const [key, value] of Object.entries(filters)) {
      if (value === undefined) continue;
      const placeholder = value.match(/^\{(.+)\}$/);
      resolved[key] = placeholder ? values[placeholder[1]] : value;
    }
    return resolved;
  }

  // "2027-01-13" plus days → "YYYY-MM-DD"; works in UTC so the date never shifts by time zone
  private shiftDate(date: string, days: number): string {
    const shifted = new Date(`${date}T00:00:00Z`);
    shifted.setUTCDate(shifted.getUTCDate() + days);
    return shifted.toISOString().slice(0, 10);
  }

  // Copies the booking and deletes one field; "bookingdates.checkin" removes a nested field
  private removeField(booking: Booking, path: string): Record<string, unknown> {
    const body: Record<string, unknown> = structuredClone({ ...booking });
    const [parent, child] = path.split(".");
    if (child) {
      delete (body[parent] as Record<string, unknown>)[child];
    } else {
      delete body[parent];
    }
    return body;
  }
}
