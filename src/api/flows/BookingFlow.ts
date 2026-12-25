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

  // GET-11: an unknown id requested as XML still returns 404 in plain text
  async getBookingAsXmlNotFoundNegative(): Promise<void> {
    console.log(
      "-------------------------------Get Booking As XML - Not Found (Negative Only)---------------------------",
    );

    const data = apiData.getBooking;
    const row = data.xmlUnknownId;
    console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, row.bookingId);
    const { response, body } = await this.api.getBookingAsXml(row.bookingId, data.xmlAccept);
    console.log("\x1b[1mGet Booking Response:\x1b[0m", body);
    Assertions.verifyBookingNotFound(response, body, data.notFound);
  }

  // GET-12 to GET-14: other Accept headers return 418 (should be 406 or 200, known defect)
  async getBookingWithUnsupportedAcceptNegative(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get Booking - Unsupported Accept (Negative Only)---------------------------",
    );

    for (const row of apiData.getBooking.unsupportedAccepts) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, row.accept);
      const { response, body } = await this.api.getBookingAsXml(created.bookingId, row.accept);
      console.log("\x1b[1mGet Booking Response:\x1b[0m", body);
      Assertions.verifyUnsupportedAccept(response, body, apiData.getBooking.teapot);
    }
  }

  // GET-15 to GET-17: full booking, escaped special characters, optional field left out
  async getBookingAsXmlPositive(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    console.log(
      "-------------------------------Get Booking As XML (Positive Only)---------------------------",
    );

    const data = apiData.getBooking;

    // GET-15: the shared booking
    console.log(`\x1b[1m${data.xmlDetails.id} ${data.xmlDetails.case}\x1b[0m`);
    const full = await this.api.getBookingAsXml(created.bookingId, data.xmlAccept);
    console.log("\x1b[1mGet Booking Response:\x1b[0m", full.body);
    Assertions.verifyBookingXml(full.response, full.body, created.booking, data.xmlContentType);

    // GET-16: its own booking, with characters XML must escape
    const special = data.xmlSpecialCharacters;
    console.log(`\x1b[1m${special.id} ${special.case}:\x1b[0m`, JSON.stringify(special.override));
    const specialBooking = BookingFactory.create(special.override);
    const specialCreated = await this.api.createBooking(specialBooking);
    Assertions.verifyBookingCreated(specialCreated.response, specialCreated.body, specialBooking);
    const escaped = await this.api.getBookingAsXml(specialCreated.body.bookingid, data.xmlAccept);
    console.log("\x1b[1mGet Booking Response:\x1b[0m", escaped.body);
    Assertions.verifyBookingXml(escaped.response, escaped.body, specialBooking, data.xmlContentType);

    // GET-17: its own booking, created without the optional field
    const optional = data.xmlOptionalField;
    console.log(`\x1b[1m${optional.id} ${optional.case}\x1b[0m`);
    const requestBody = this.removeField(BookingFactory.create(), optional.field);
    const optionalCreated = await this.api.createBookingWithBody<CreatedBooking>(requestBody);
    Assertions.verifyStoredValues(
      optionalCreated.response,
      optionalCreated.body,
      requestBody,
      [optional.field],
    );
    const without = await this.api.getBookingAsXml(optionalCreated.body.bookingid, data.xmlAccept);
    console.log("\x1b[1mGet Booking Response:\x1b[0m", without.body);
    // The stored booking was just checked against what was sent
    Assertions.verifyBookingXml(
      without.response,
      without.body,
      optionalCreated.body.booking,
      data.xmlContentType,
    );
  }

  // Negatives first, then the positives
  async getBookingAll(created: {
    bookingId: number;
    booking: Booking;
  }): Promise<void> {
    await this.getBookingNotFoundNegative();
    await this.getBookingWithLooseIdNegative();
    await this.getBookingAsXmlNotFoundNegative();
    await this.getBookingWithUnsupportedAcceptNegative(created);
    await this.getBookingPositive(created);
    await this.getBookingWithIdVariationsPositive(created);
    await this.getBookingAsXmlPositive(created);
  }

  // ==========================================================================
  //  UPDATE BOOKING (PUT /booking/{id})
  //  Every method takes the booking to update and a valid token from AuthFlow
  // ==========================================================================

  // PUT-01 to PUT-06: missing or wrong credentials return 403 and change nothing
  async updateBookingUnauthorizedNegative(
    created: { bookingId: number; booking: Booking },
    token: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Update Booking - Unauthorized (Negative Only)---------------------------",
    );

    const before = await this.api.getBooking(created.bookingId);
    const data = apiData.updateBooking;

    for (const row of data.unauthorized) {
      const headers = this.buildAuthHeaders(row, token);
      console.log(`\x1b[1m${row.id} ${row.case}\x1b[0m`);
      const { response, body } = await this.api.updateBooking<string>(
        created.bookingId,
        BookingFactory.create(),
        headers,
      );
      console.log("\x1b[1mUpdate Booking Response:\x1b[0m", body);
      Assertions.verifyForbidden(response, body, data.forbidden);
    }

    const unknown = data.unauthorizedUnknownId;
    console.log(`\x1b[1m${unknown.id} ${unknown.case}\x1b[0m`);
    const { response, body } = await this.api.updateBooking<string>(
      unknown.bookingId,
      BookingFactory.create(),
    );
    console.log("\x1b[1mUpdate Booking Response:\x1b[0m", body);
    Assertions.verifyForbidden(response, body, data.forbidden);

    // None of the rejected requests may have changed the booking
    const after = await this.api.getBooking(created.bookingId);
    Assertions.verifyBookingUnchanged(after.response, after.body, before.body);
  }

  // PUT-07, PUT-08: unknown or text id returns 405 (should be 404, known defect)
  async updateBookingWithUnknownIdNegative(token: string): Promise<void> {
    console.log(
      "-------------------------------Update Booking - Unknown Id (Negative Only)---------------------------",
    );

    for (const row of apiData.updateBooking.unknownIds) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, row.bookingId);
      const { response, body } = await this.api.updateBooking<string>(
        row.bookingId,
        BookingFactory.create(),
        this.api.getHeadersWithToken(token),
      );
      console.log("\x1b[1mUpdate Booking Response:\x1b[0m", body);
      Assertions.verifyMethodNotAllowed(
        response,
        body,
        apiData.updateBooking.methodNotAllowed,
      );
    }
  }

  // PUT-09 to PUT-12 (400) and PUT-21 (500): invalid bodies are rejected and change nothing
  async updateBookingWithInvalidBodiesNegative(
    created: { bookingId: number; booking: Booking },
    token: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Update Booking - Invalid Bodies (Negative Only)---------------------------",
    );

    const before = await this.api.getBooking(created.bookingId);
    const data = apiData.updateBooking;
    const headers = this.api.getHeadersWithToken(token);

    for (const row of data.missingFields) {
      console.log(`\x1b[1m${row.id} ${row.case}\x1b[0m`);
      const { response, body } = await this.api.updateBookingWithBody(
        created.bookingId,
        this.removeField(BookingFactory.create(), row.field),
        headers,
      );
      console.log("\x1b[1mUpdate Booking Response:\x1b[0m", body);
      Assertions.verifyBadRequest(response, body, apiData.booking.badRequest);
    }

    for (const row of data.invalidBodies) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, JSON.stringify(row.body));
      const { response, body } = await this.api.updateBookingWithBody(
        created.bookingId,
        row.body,
        headers,
      );
      console.log("\x1b[1mUpdate Booking Response:\x1b[0m", body);
      Assertions.verifyBadRequest(response, body, apiData.booking.badRequest);
    }

    const malformed = data.malformedJson;
    console.log(`\x1b[1m${malformed.id} ${malformed.case}:\x1b[0m`, malformed.rawBody);
    const raw = await this.api.updateBookingWithRawBody(
      created.bookingId,
      malformed.rawBody,
      headers,
    );
    console.log("\x1b[1mUpdate Booking Response:\x1b[0m", raw.body);
    Assertions.verifyBadRequest(raw.response, raw.body, apiData.booking.badRequest);

    for (const row of data.invalidFieldValues) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, JSON.stringify(row.body));
      const { response, body } = await this.api.updateBookingWithBody(
        created.bookingId,
        { ...BookingFactory.create(), ...row.body },
        headers,
      );
      console.log("\x1b[1mUpdate Booking Response:\x1b[0m", body);
      Assertions.verifyServerError(response, body, apiData.booking.serverError);
    }

    // None of the rejected requests may have changed the booking
    const after = await this.api.getBooking(created.bookingId);
    Assertions.verifyBookingUnchanged(after.response, after.body, before.body);
  }

  // PUT-13, PUT-14, PUT-22: invalid values are accepted and stored (known defects)
  async updateBookingWithInvalidValuesNegative(
    created: { bookingId: number; booking: Booking },
    token: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Update Booking - Invalid Values Accepted (Negative Only)---------------------------",
    );

    for (const row of apiData.updateBooking.acceptedInvalid) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, JSON.stringify(row.override));
      const { response, body } = await this.api.updateBookingWithBody<Booking>(
        created.bookingId,
        { ...BookingFactory.create(), ...row.override },
        this.api.getHeadersWithToken(token),
      );
      console.log("\x1b[1mUpdate Booking Response:\x1b[0m", JSON.stringify(body));
      Assertions.verifyUpdatedValues(response, body, row.expectedStored);
    }
  }

  // PUT-15: bookingid in the body returns 405 and DELETES the booking (critical defect).
  // Uses its own booking, because this case destroys it.
  async updateBookingWithBookingIdInBodyNegative(token: string): Promise<void> {
    console.log(
      "-------------------------------Update Booking - bookingid In Body (Negative Only)---------------------------",
    );

    const row = apiData.updateBooking.bookingIdInBody;
    const booking = BookingFactory.create();
    const created = await this.api.createBooking(booking);
    Assertions.verifyBookingCreated(created.response, created.body, booking);
    const bookingId = created.body.bookingid;

    console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, JSON.stringify(row.extraFields));
    const { response, body } = await this.api.updateBookingWithBody(
      bookingId,
      { ...BookingFactory.create(), ...row.extraFields },
      this.api.getHeadersWithToken(token),
    );
    console.log("\x1b[1mUpdate Booking Response:\x1b[0m", body);
    Assertions.verifyMethodNotAllowed(
      response,
      body,
      apiData.updateBooking.methodNotAllowed,
    );

    // The booking no longer exists
    const after = await this.api.getBooking<string>(bookingId);
    console.log("\x1b[1mGet Booking After Update:\x1b[0m", after.body);
    Assertions.verifyBookingNotFound(after.response, after.body, apiData.getBooking.notFound);
  }

  // PUT-16 (AUTH-21): the token from /auth updates the booking; returns the new state for the next steps
  async updateBookingPositive(
    created: { bookingId: number; booking: Booking },
    token: string,
  ): Promise<{ bookingId: number; booking: Booking }> {
    console.log(
      "-------------------------------Update Booking (Positive Only)---------------------------",
    );

    const booking = BookingFactory.create();
    const { response, body } = await this.api.updateBooking(
      created.bookingId,
      booking,
      this.api.getHeadersWithToken(token),
    );
    console.log("\x1b[1mUpdate Booking Response:\x1b[0m", JSON.stringify(body, null, 2));
    Assertions.verifyBookingUpdated(response, body, booking);

    // The change is stored, not only echoed back
    const stored = await this.api.getBooking(created.bookingId);
    Assertions.verifyBookingDetails(stored.response, stored.body, booking);

    return { bookingId: created.bookingId, booking };
  }

  // PUT-17: Basic auth works instead of a token
  async updateBookingWithBasicAuthPositive(
    created: { bookingId: number; booking: Booking },
    username: string,
    password: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Update Booking - Basic Auth (Positive Only)---------------------------",
    );

    const booking = BookingFactory.create();
    const { response, body } = await this.api.updateBooking(
      created.bookingId,
      booking,
      this.api.getHeadersWithBasicAuth(username, password),
    );
    console.log("\x1b[1mUpdate Booking Response:\x1b[0m", JSON.stringify(body, null, 2));
    Assertions.verifyBookingUpdated(response, body, booking);
  }

  // PUT-18: the same token works for more than one update
  async updateBookingTwiceWithSameTokenPositive(
    created: { bookingId: number; booking: Booking },
    token: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Update Booking Twice - Same Token (Positive Only)---------------------------",
    );

    for (let attempt = 1; attempt <= 2; attempt++) {
      const booking = BookingFactory.create();
      const { response, body } = await this.api.updateBooking(
        created.bookingId,
        booking,
        this.api.getHeadersWithToken(token),
      );
      console.log(`\x1b[1mUpdate ${attempt} Response:\x1b[0m`, JSON.stringify(body));
      Assertions.verifyBookingUpdated(response, body, booking);
    }
  }

  // PUT-19: a left-out field keeps its old value (known defect). PUT-20: an unknown field is ignored
  async updateBookingVariationsPositive(
    created: { bookingId: number; booking: Booking },
    token: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Update Booking - Variations (Positive Only)---------------------------",
    );

    const data = apiData.updateBooking;
    const headers = this.api.getHeadersWithToken(token);

    const omitted = data.omittedOptionalField;
    const field = omitted.field as keyof Booking;
    const before = await this.api.getBooking(created.bookingId);
    console.log(`\x1b[1m${omitted.id} ${omitted.case}\x1b[0m`);
    const first = await this.api.updateBookingWithBody<Booking>(
      created.bookingId,
      this.removeField(BookingFactory.create(), omitted.field),
      headers,
    );
    console.log("\x1b[1mUpdate Booking Response:\x1b[0m", JSON.stringify(first.body));
    Assertions.verifyOmittedFieldKept(first.response, first.body, field, before.body[field]);

    const extra = data.extraField;
    console.log(`\x1b[1m${extra.id} ${extra.case}:\x1b[0m`, JSON.stringify(extra.override));
    const second = await this.api.updateBookingWithBody<Booking>(
      created.bookingId,
      { ...BookingFactory.create(), ...extra.override },
      headers,
    );
    console.log("\x1b[1mUpdate Booking Response:\x1b[0m", JSON.stringify(second.body));
    Assertions.verifyUpdatedValues(second.response, second.body, {}, extra.absentKeys);
  }

  // Negatives first, then the positives; returns the booking's final state
  async updateBookingAll(
    created: { bookingId: number; booking: Booking },
    token: string,
    username: string,
    password: string,
  ): Promise<{ bookingId: number; booking: Booking }> {
    await this.updateBookingUnauthorizedNegative(created, token);
    await this.updateBookingWithUnknownIdNegative(token);
    await this.updateBookingWithInvalidBodiesNegative(created, token);
    await this.updateBookingWithInvalidValuesNegative(created, token);
    await this.updateBookingWithBookingIdInBodyNegative(token);
    await this.updateBookingWithBasicAuthPositive(created, username, password);
    await this.updateBookingTwiceWithSameTokenPositive(created, token);
    await this.updateBookingVariationsPositive(created, token);
    return this.updateBookingPositive(created, token);
  }

  // ==========================================================================
  //  DELETE BOOKING (DELETE /booking/{id})
  // ==========================================================================

  // DEL-01 to DEL-06: missing or wrong credentials return 403 and the booking still exists
  async deleteBookingUnauthorizedNegative(
    created: { bookingId: number; booking: Booking },
    token: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Delete Booking - Unauthorized (Negative Only)---------------------------",
    );

    const before = await this.api.getBooking(created.bookingId);
    const data = apiData.deleteBooking;

    for (const row of data.unauthorized) {
      const headers = this.buildAuthHeaders(row, token);
      console.log(`\x1b[1m${row.id} ${row.case}\x1b[0m`);
      const { response, body } = await this.api.deleteBooking(created.bookingId, headers);
      console.log("\x1b[1mDelete Booking Response:\x1b[0m", body);
      Assertions.verifyForbidden(response, body, apiData.updateBooking.forbidden);
    }

    const unknown = data.unauthorizedUnknownId;
    console.log(`\x1b[1m${unknown.id} ${unknown.case}\x1b[0m`);
    const { response, body } = await this.api.deleteBooking(unknown.bookingId);
    console.log("\x1b[1mDelete Booking Response:\x1b[0m", body);
    Assertions.verifyForbidden(response, body, apiData.updateBooking.forbidden);

    // None of the rejected requests may have deleted or changed the booking
    const after = await this.api.getBooking(created.bookingId);
    Assertions.verifyBookingUnchanged(after.response, after.body, before.body);
  }

  // DEL-07, DEL-08: unknown or text id returns 405 (should be 404, known defect)
  async deleteBookingWithUnknownIdNegative(token: string): Promise<void> {
    console.log(
      "-------------------------------Delete Booking - Unknown Id (Negative Only)---------------------------",
    );

    for (const row of apiData.deleteBooking.unknownIds) {
      console.log(`\x1b[1m${row.id} ${row.case}:\x1b[0m`, row.bookingId);
      const { response, body } = await this.api.deleteBooking(
        row.bookingId,
        this.api.getHeadersWithToken(token),
      );
      console.log("\x1b[1mDelete Booking Response:\x1b[0m", body);
      Assertions.verifyMethodNotAllowed(response, body, apiData.updateBooking.methodNotAllowed);
    }
  }

  // DEL-10 (token) and DEL-09 (the same booking deleted again returns 405).
  // Run last: the shared booking no longer exists afterwards.
  async deleteBookingPositive(
    created: { bookingId: number; booking: Booking },
    token: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Delete Booking (Positive Only)---------------------------",
    );

    const headers = this.api.getHeadersWithToken(token);
    const { response, body } = await this.api.deleteBooking(created.bookingId, headers);
    console.log("\x1b[1mDelete Booking Response:\x1b[0m", body);
    Assertions.verifyBookingDeleted(response, body, apiData.deleteBooking.deleted);

    // The booking is really gone
    const after = await this.api.getBooking<string>(created.bookingId);
    console.log("\x1b[1mGet Booking After Delete:\x1b[0m", after.body);
    Assertions.verifyBookingNotFound(after.response, after.body, apiData.getBooking.notFound);

    // DEL-09: a second delete of the same booking
    const again = await this.api.deleteBooking(created.bookingId, headers);
    console.log("\x1b[1mDelete Again Response:\x1b[0m", again.body);
    Assertions.verifyMethodNotAllowed(again.response, again.body, apiData.updateBooking.methodNotAllowed);
  }

  // DEL-11: Basic auth deletes a booking too. Uses its own booking.
  async deleteBookingWithBasicAuthPositive(
    username: string,
    password: string,
  ): Promise<void> {
    console.log(
      "-------------------------------Delete Booking - Basic Auth (Positive Only)---------------------------",
    );

    const booking = BookingFactory.create();
    const created = await this.api.createBooking(booking);
    Assertions.verifyBookingCreated(created.response, created.body, booking);
    const bookingId = created.body.bookingid;

    const { response, body } = await this.api.deleteBooking(
      bookingId,
      this.api.getHeadersWithBasicAuth(username, password),
    );
    console.log("\x1b[1mDelete Booking Response:\x1b[0m", body);
    Assertions.verifyBookingDeleted(response, body, apiData.deleteBooking.deleted);

    const after = await this.api.getBooking<string>(bookingId);
    Assertions.verifyBookingNotFound(after.response, after.body, apiData.getBooking.notFound);
  }

  // Negatives first, then the positives; the shared booking is deleted last
  async deleteBookingAll(
    created: { bookingId: number; booking: Booking },
    token: string,
    username: string,
    password: string,
  ): Promise<void> {
    await this.deleteBookingUnauthorizedNegative(created, token);
    await this.deleteBookingWithUnknownIdNegative(token);
    await this.deleteBookingWithBasicAuthPositive(username, password);
    await this.deleteBookingPositive(created, token);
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

  // Turns a data row's "auth" value into request headers:
  // none → no auth, token → cookie with the row's token, basic → Basic auth with the row's credentials,
  // bearer → the valid token in an Authorization header (which the API ignores)
  private buildAuthHeaders(
    row: { auth: string; token?: string; username?: string; password?: string },
    validToken: string,
  ): Record<string, string> | undefined {
    switch (row.auth) {
      case "token":
        return this.api.getHeadersWithToken(row.token ?? "");
      case "basic":
        return this.api.getHeadersWithBasicAuth(row.username ?? "", row.password ?? "");
      case "bearer":
        // Basic auth headers with the Authorization value replaced by a Bearer token
        return {
          ...this.api.getHeadersWithBasicAuth("", ""),
          Authorization: `Bearer ${validToken}`,
        };
      default:
        return undefined; // the service then sends its default headers, with no auth
    }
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
