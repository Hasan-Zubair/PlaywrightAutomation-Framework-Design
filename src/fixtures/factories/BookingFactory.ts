import { faker } from "@faker-js/faker";
import { Booking } from "@api/services/BookingService";

/**
 * Builds valid, synthetic booking request bodies.
 * Every call returns new random values, so no two runs send the same data.
 */
export class BookingFactory {
  // A valid booking; pass overrides to change only the field a test is about
  static create(overrides: Partial<Booking> = {}): Booking {
    const checkin = faker.date.soon({ days: 30 });
    const checkout = faker.date.soon({ days: 14, refDate: checkin });

    return {
      firstname: faker.person.firstName(),
      lastname: faker.person.lastName(),
      totalprice: faker.number.int({ min: 50, max: 2000 }),
      depositpaid: faker.datatype.boolean(),
      bookingdates: {
        checkin: BookingFactory.toDateString(checkin),
        checkout: BookingFactory.toDateString(checkout),
      },
      additionalneeds: faker.helpers.arrayElement([
        "Breakfast",
        "Lunch",
        "Dinner",
        "Late checkout",
      ]),
      ...overrides,
    };
  }

  // Date → "YYYY-MM-DD", the format the API expects
  private static toDateString(date: Date): string {
    return date.toISOString().slice(0, 10);
  }
}
