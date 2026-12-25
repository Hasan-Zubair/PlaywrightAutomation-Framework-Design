import { APIRequestContext } from "@playwright/test";
import { ApiResult, Helper } from "@utils/Helper";

export interface BookingDates {
  checkin: string; // YYYY-MM-DD
  checkout: string; // YYYY-MM-DD
}

export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: BookingDates;
  additionalneeds: string;
}

// POST /booking success response
export interface CreatedBooking {
  bookingid: number;
  booking: Booking;
}

// GET /booking returns a list of these
export interface BookingId {
  bookingid: number;
}

// GET /booking query filters, all optional
export interface BookingFilters {
  firstname?: string;
  lastname?: string;
  checkin?: string; // YYYY-MM-DD
  checkout?: string; // YYYY-MM-DD
}

export class BookingService {
  private readonly request: APIRequestContext;
  private readonly baseUrl: string;
  private readonly endpoints: {
    booking: string;
    bookingById: (id: number | string) => string;
  };

  private readonly headers: Record<string, string>;

  constructor(request: APIRequestContext) {
    this.request = request;

    this.baseUrl = process.env.API_BASE_URL!;
    this.endpoints = {
      booking: `${this.baseUrl}/booking`,
      bookingById: (id) => `${this.baseUrl}/booking/${id}`,
    };

    this.headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }

  // ==================== AUTH HEADERS ====================

  // Restful-Booker reads the token from a cookie
  getHeadersWithToken(token: string): Record<string, string> {
    return { ...this.headers, Cookie: `token=${token}` };
  }

  // The alternative to a token: Basic auth with the API username and password
  getHeadersWithBasicAuth(
    username: string,
    password: string,
  ): Record<string, string> {
    const encoded = Buffer.from(`${username}:${password}`).toString("base64");
    return { ...this.headers, Authorization: `Basic ${encoded}` };
  }

  // ==================== CREATE (POST /booking) ====================

  // Positive: a valid body from BookingFactory
  async createBooking(booking: Booking): Promise<ApiResult<CreatedBooking>> {
    const response = await this.request.post(this.endpoints.booking, {
      data: booking,
      headers: this.headers,
    });
    const responseBody = await Helper.safeParseJson<CreatedBooking>(response);
    return { response, body: responseBody };
  }

  // Negative: missing fields, wrong types, empty body; sent exactly as given
  async createBookingWithBody<T = string>(
    requestBody: Record<string, unknown>,
  ): Promise<ApiResult<T>> {
    const response = await this.request.post(this.endpoints.booking, {
      data: requestBody,
      headers: this.headers,
    });
    const responseBody = await Helper.safeParseJson<T>(response);
    return { response, body: responseBody };
  }

  // Negative: malformed JSON string
  async createBookingWithRawBody(rawBody: string): Promise<ApiResult<string>> {
    const response = await this.request.post(this.endpoints.booking, {
      data: rawBody,
      headers: this.headers,
    });
    const responseBody = await Helper.safeParseJson<string>(response);
    return { response, body: responseBody };
  }

  // ==================== GET BOOKING IDS (GET /booking) ====================

  // Filters become the query string, e.g. ?firstname=Trace&lastname=Morissette
  async getBookingIds(
    filters: BookingFilters = {},
  ): Promise<ApiResult<BookingId[]>> {
    const response = await this.request.get(this.endpoints.booking, {
      params: { ...filters },
      headers: this.headers,
    });
    const responseBody = await Helper.safeParseJson<BookingId[]>(response);
    return { response, body: responseBody };
  }

  // ==================== GET BOOKING (GET /booking/{id}) ====================

  // T defaults to Booking; negative cases call getBooking<string>(id) for the "Not Found" text
  async getBooking<T = Booking>(id: number | string): Promise<ApiResult<T>> {
    const response = await this.request.get(this.endpoints.bookingById(id), {
      headers: this.headers,
    });
    const responseBody = await Helper.safeParseJson<T>(response);
    return { response, body: responseBody };
  }

  // The Accept header is sent exactly as given; the XML (or the error text) comes back as a string
  async getBookingAsXml(
    id: number | string,
    accept: string,
  ): Promise<ApiResult<string>> {
    const response = await this.request.get(this.endpoints.bookingById(id), {
      headers: { ...this.headers, Accept: accept },
    });
    const responseBody = await Helper.safeParseJson<string>(response);
    return { response, body: responseBody };
  }

  // ==================== UPDATE (PUT /booking/{id}) ====================

  // T defaults to Booking; negative cases use <string> for the 403 / 405 / 400 text
  async updateBooking<T = Booking>(
    id: number | string,
    booking: Booking,
    headers: Record<string, string> = this.headers,
  ): Promise<ApiResult<T>> {
    const response = await this.request.put(this.endpoints.bookingById(id), {
      data: booking,
      headers,
    });
    const responseBody = await Helper.safeParseJson<T>(response);
    return { response, body: responseBody };
  }

  // Missing fields, partial body, extra fields; sent exactly as given
  async updateBookingWithBody<T = string>(
    id: number | string,
    requestBody: Record<string, unknown>,
    headers: Record<string, string> = this.headers,
  ): Promise<ApiResult<T>> {
    const response = await this.request.put(this.endpoints.bookingById(id), {
      data: requestBody,
      headers,
    });
    const responseBody = await Helper.safeParseJson<T>(response);
    return { response, body: responseBody };
  }

  // Malformed JSON string
  async updateBookingWithRawBody(
    id: number | string,
    rawBody: string,
    headers: Record<string, string> = this.headers,
  ): Promise<ApiResult<string>> {
    const response = await this.request.put(this.endpoints.bookingById(id), {
      data: rawBody,
      headers,
    });
    const responseBody = await Helper.safeParseJson<string>(response);
    return { response, body: responseBody };
  }

  // ==================== DELETE (DELETE /booking/{id}) ====================

  // Every DELETE response is plain text: "Created" (201), "Forbidden" (403) or "Method Not Allowed" (405)
  async deleteBooking(
    id: number | string,
    headers: Record<string, string> = this.headers,
  ): Promise<ApiResult<string>> {
    const response = await this.request.delete(this.endpoints.bookingById(id), {
      headers,
    });
    const responseBody = await Helper.safeParseJson<string>(response);
    return { response, body: responseBody };
  }
}
