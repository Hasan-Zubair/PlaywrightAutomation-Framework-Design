import { test } from "@playwright/test";
import { AppPage } from "@pages/AppPage";
import { Booking } from "@api/services/BookingService";

test.describe("Booking API Tests", () => {
  let appPage: AppPage;

  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
  });

  // ==================== CREATE BOOKING: NEGATIVE ====================

  //BOOK-01 to BOOK-07: each required field missing returns 500
  test("Verify creating a booking with a missing required field fails", async () => {
    await appPage.bookingFlow.createBookingWithMissingFieldsNegative();
  });

  //BOOK-08 to BOOK-11: empty body, array body and wrongly typed firstname return 500
  test("Verify creating a booking with an invalid body fails", async () => {
    await appPage.bookingFlow.createBookingWithInvalidBodiesNegative();
  });

  //BOOK-12: malformed JSON returns 400
  test("Verify creating a booking with malformed JSON returns Bad Request", async () => {
    await appPage.bookingFlow.createBookingWithMalformedJsonNegative();
  });

  //BOOK-13 to BOOK-20: invalid values the API accepts (known defects)
  test("Verify how invalid values are stored when the API accepts them", async () => {
    await appPage.bookingFlow.createBookingWithInvalidValuesNegative();
  });

  // ==================== CREATE BOOKING: POSITIVE ====================

  //BOOK-21: a valid booking is created and stored exactly as sent
  test("Verify creating a valid booking", async () => {
    await appPage.bookingFlow.createBookingPositive();
  });

  //BOOK-22: every create issues a new id
  test("Verify each booking gets a new id", async () => {
    await appPage.bookingFlow.createBookingTwicePositive();
  });

  //BOOK-23 to BOOK-28: optional field, type conversion, zero price, extra field, long name, script tag
  test("Verify accepted booking variations are stored correctly", async () => {
    await appPage.bookingFlow.createBookingVariationsPositive();
  });
});

test.describe.serial("Get Booking Ids API Tests", () => {
  let appPage: AppPage;
  let created: { bookingId: number; booking: Booking };

  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
  });

  //Setup: one booking with a unique name, shared by every search below
  test("Create a searchable booking", async () => {
    created = await appPage.bookingFlow.createSearchableBookingPositive();
  });

  // ==================== NEGATIVE ====================

  //IDS-01 to IDS-08, IDS-12 to IDS-14: filters that must not return the booking
  test("Verify non-matching filters do not return the booking", async () => {
    await appPage.bookingFlow.getBookingIdsExcludedNegative(created);
  });

  //IDS-09 to IDS-11: invalid dates return 500 (known defect)
  test("Verify invalid date filters return a server error", async () => {
    await appPage.bookingFlow.getBookingIdsWithInvalidDatesNegative(created);
  });

  // ==================== POSITIVE ====================

  //IDS-15 to IDS-17: a unique name returns exactly the booking
  test("Verify a unique name returns exactly the booking", async () => {
    await appPage.bookingFlow.getBookingIdsExactMatchPositive(created);
  });

  //IDS-18 to IDS-22: matching date filters and unknown params
  test("Verify matching filters return the booking", async () => {
    await appPage.bookingFlow.getBookingIdsIncludedPositive(created);
  });

  //IDS-23: no filters returns every booking id
  test("Verify no filters returns every booking id", async () => {
    await appPage.bookingFlow.getAllBookingIdsPositive(created);
  });
});

test.describe.serial("Get Booking API Tests", () => {
  let appPage: AppPage;
  let created: { bookingId: number; booking: Booking };

  test.beforeEach(async ({ page, request }) => {
    appPage = new AppPage(page, request);
  });

  //Setup: one booking, read back by the tests below
  test("Create a booking to read", async () => {
    created = await appPage.bookingFlow.createBookingPositive();
  });

  // ==================== NEGATIVE ====================

  //GET-01 to GET-05: unknown or invalid ids return 404
  test("Verify an unknown booking id returns Not Found", async () => {
    await appPage.bookingFlow.getBookingNotFoundNegative();
  });

  //GET-06, GET-07: loosely parsed ids are not rejected (known defect)
  test("Verify loosely parsed ids return the booking of their leading number", async () => {
    await appPage.bookingFlow.getBookingWithLooseIdNegative();
  });

  // ==================== POSITIVE ====================

  //GET-08: the booking is returned exactly as created
  test("Verify getting a booking by id returns its details", async () => {
    await appPage.bookingFlow.getBookingPositive(created);
  });

  //GET-09, GET-10: leading zeros and surrounding spaces still find the booking
  test("Verify id variations still return the booking", async () => {
    await appPage.bookingFlow.getBookingWithIdVariationsPositive(created);
  });
});
