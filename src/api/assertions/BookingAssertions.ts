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

  /** Negative: GET-01 to GET-05. Unknown or invalid id (404, plain text) */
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
}
