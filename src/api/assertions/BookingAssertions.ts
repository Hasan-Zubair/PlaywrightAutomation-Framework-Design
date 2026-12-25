import { APIResponse, expect } from "@playwright/test";
import { ExpectedTextResponse } from "@api/assertions/AuthAssertions";
import {
  Booking,
  BookingId,
  CreatedBooking,
} from "@api/services/BookingService";

export class BookingAssertions {
  // ==================== CREATE (POST /booking) ====================

  /** Negative: BOOK-01 to BOOK-11. Missing or wrongly typed fields return 500, where a strict API would return 400 (known defect) */
  static verifyServerError(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }

  /** Negative: BOOK-12. Malformed JSON body (400, plain text) */
  static verifyBadRequest(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }

  /** Positive: BOOK-21. The booking is created and stored exactly as sent */
  static verifyBookingCreated(
    response: APIResponse,
    body: CreatedBooking,
    sentBooking: Booking,
  ): void {
    expect(response.status()).toBe(200);
    expect(Number.isInteger(body.bookingid)).toBe(true);
    expect(body.bookingid).toBeGreaterThan(0);
    expect(body.booking).toEqual(sentBooking);
    expect(Object.keys(body)).toHaveLength(2);
  }

  /**
   * BOOK-13 to BOOK-20 (accepted invalid input, known defects) and BOOK-23 to BOOK-28 (accepted variations).
   * Checks only the fields under test; the rest of the booking is random factory data.
   */
  static verifyStoredValues(
    response: APIResponse,
    body: CreatedBooking,
    expectedStored: Record<string, unknown>,
    absentKeys: string[] = [],
  ): void {
    expect(response.status()).toBe(200);
    expect(body.booking).toMatchObject(expectedStored);
    for (const key of absentKeys) {
      expect(body.booking).not.toHaveProperty(key);
    }
  }

  /** Positive: BOOK-22. Every create issues a new id */
  static verifyBookingIdsAreDifferent(firstId: number, secondId: number): void {
    expect(firstId).not.toBe(secondId);
  }

  // ==================== GET BOOKING IDS (GET /booking) ====================

  /**
   * Negative: IDS-01 to IDS-08, IDS-12 to IDS-14. Checks that our booking is NOT returned,
   * rather than an empty list: the API is shared, so other people's bookings may match.
   */
  static verifyBookingExcluded(
    response: APIResponse,
    body: BookingId[],
    bookingId: number,
  ): void {
    expect(response.status()).toBe(200);
    expect(Array.isArray(body)).toBe(true);
    expect(body).not.toContainEqual({ bookingid: bookingId });
  }

  /** Positive: IDS-18 to IDS-22. Our booking is in the results */
  static verifyBookingIncluded(
    response: APIResponse,
    body: BookingId[],
    bookingId: number,
  ): void {
    expect(response.status()).toBe(200);
    expect(body).toContainEqual({ bookingid: bookingId });
  }

  /** Positive: IDS-15 to IDS-17. A unique name returns our booking and nothing else */
  static verifyExactMatch(
    response: APIResponse,
    body: BookingId[],
    bookingId: number,
  ): void {
    expect(response.status()).toBe(200);
    expect(body).toEqual([{ bookingid: bookingId }]);
  }

  /** Positive: IDS-23. No filters: every item is { bookingid: <integer> } and ours is included (never check a count) */
  static verifyAllBookingIds(
    response: APIResponse,
    body: BookingId[],
    bookingId: number,
  ): void {
    expect(response.status()).toBe(200);
    expect(body.length).toBeGreaterThan(0);
    expect(
      body.every(
        (item) =>
          Object.keys(item).length === 1 && Number.isInteger(item.bookingid),
      ),
    ).toBe(true);
    expect(body).toContainEqual({ bookingid: bookingId });
  }

  // ==================== GET BOOKING (GET /booking/{id}) ====================

  /** Negative: GET-01 to GET-05, GET-11. Unknown or invalid id (404, plain text, also when XML is requested) */
  static verifyBookingNotFound(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }

  /**
   * Negative: GET-06, GET-07. An invalid id like "1.5" is read as id 1 instead of being rejected (known defect).
   * Compared with a live request for id 1, because other people can change booking 1 on the shared API.
   */
  static verifySameResponse(
    response: APIResponse,
    body: unknown,
    expectedResponse: APIResponse,
    expectedBody: unknown,
  ): void {
    expect(response.status()).toBe(expectedResponse.status());
    expect(body).toEqual(expectedBody);
  }

  /** Positive: GET-08 to GET-10. The stored booking equals what was created (and has no bookingid field) */
  static verifyBookingDetails(
    response: APIResponse,
    body: Booking,
    expectedBooking: Booking,
  ): void {
    expect(response.status()).toBe(200);
    expect(body).toEqual(expectedBooking);
  }

  /** Negative: GET-12 to GET-14. Any Accept header other than an exact supported type returns 418, where 406 or 200 is expected (known defect) */
  static verifyUnsupportedAccept(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }

  /**
   * Positive: GET-15 to GET-17. The whole XML document matches the created booking.
   * The Content-Type is text/html, where application/xml is expected (known defect).
   */
  static verifyBookingXml(
    response: APIResponse,
    body: string,
    expectedBooking: Booking,
    expectedContentType: string,
  ): void {
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe(expectedContentType);
    expect(body).toBe(BookingAssertions.toExpectedXml(expectedBooking));
  }

  // The XML the API returns for a booking; additionalneeds is left out when the booking has none
  private static toExpectedXml(booking: Booking): string {
    const escape = (value: string): string =>
      value.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

    const lines = [
      "<?xml version='1.0'?>",
      "<booking>",
      `    <firstname>${escape(booking.firstname)}</firstname>`,
      `    <lastname>${escape(booking.lastname)}</lastname>`,
      `    <totalprice>${booking.totalprice}</totalprice>`,
      `    <depositpaid>${booking.depositpaid}</depositpaid>`,
      "    <bookingdates>",
      `        <checkin>${booking.bookingdates.checkin}</checkin>`,
      `        <checkout>${booking.bookingdates.checkout}</checkout>`,
      "    </bookingdates>",
    ];
    if (booking.additionalneeds !== undefined) {
      lines.push(
        `    <additionalneeds>${escape(booking.additionalneeds)}</additionalneeds>`,
      );
    }
    lines.push("</booking>");
    return lines.join("\n");
  }

  // ==================== UPDATE (PUT /booking/{id}) ====================
  // PUT-09 to PUT-12 reuse verifyBadRequest; PUT-21 reuses verifyServerError.
  // PUT-15 checks the follow-up GET with verifyBookingNotFound.

  /** Negative: PUT-01 to PUT-06. Missing, wrong or wrongly sent credentials (403, plain text) */
  static verifyForbidden(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }

  /** Negative: PUT-07, PUT-08, PUT-15. Unknown id or bookingid in the body returns 405, where 404 / 400 is expected (known defect) */
  static verifyMethodNotAllowed(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }

  /** Negative: after a rejected update, a GET still returns the booking as it was before */
  static verifyBookingUnchanged(
    response: APIResponse,
    body: Booking,
    originalBooking: Booking,
  ): void {
    expect(response.status()).toBe(200);
    expect(body).toEqual(originalBooking);
  }

  /** Positive: PUT-16 to PUT-18. The response is the new booking exactly as sent, with no bookingid */
  static verifyBookingUpdated(
    response: APIResponse,
    body: Booking,
    sentBooking: Booking,
  ): void {
    expect(response.status()).toBe(200);
    expect(body).toEqual(sentBooking);
    expect(body).not.toHaveProperty("bookingid");
  }

  /**
   * PUT-13, PUT-14, PUT-22 (accepted invalid input, known defects) and PUT-20 (unknown field ignored).
   * Checks only the fields under test; the rest is random factory data.
   */
  static verifyUpdatedValues(
    response: APIResponse,
    body: Booking,
    expectedStored: Record<string, unknown>,
    absentKeys: string[] = [],
  ): void {
    expect(response.status()).toBe(200);
    expect(body).toMatchObject(expectedStored);
    for (const key of absentKeys) {
      expect(body).not.toHaveProperty(key);
    }
  }

  /** PUT-19. A field left out of a PUT keeps its old value instead of being cleared (known defect: PUT should replace the whole booking) */
  static verifyOmittedFieldKept(
    response: APIResponse,
    body: Booking,
    field: keyof Booking,
    previousValue: unknown,
  ): void {
    expect(response.status()).toBe(200);
    expect(body[field]).toEqual(previousValue);
  }

  // ==================== DELETE (DELETE /booking/{id}) ====================
  // DEL-01 to DEL-06 reuse verifyForbidden + verifyBookingUnchanged; DEL-07 to DEL-09 reuse verifyMethodNotAllowed.
  // The follow-up GET after a delete uses verifyBookingNotFound.

  /** Positive: DEL-10, DEL-11. A successful delete returns 201 "Created", where 200 or 204 is expected (known defect) */
  static verifyBookingDeleted(
    response: APIResponse,
    body: string,
    expected: ExpectedTextResponse,
  ): void {
    expect(response.status()).toBe(expected.expectedStatus);
    expect(body).toBe(expected.expectedText);
  }
}
