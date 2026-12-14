import { APIRequestContext } from "@playwright/test";
import { AuthService } from "@api/services/AuthService";
import { AuthAssertions as Assertions } from "@api/assertions/AuthAssertions";
import apiData from "@fixtures/factories/apiData.json";

export class AuthFlow {
  private readonly api: AuthService;

  constructor(request: APIRequestContext) {
    this.api = new AuthService(request);
  }

  async authenticateNegative(): Promise<void> {
    console.log(
      "-------------------------------Authenticate (Negative Only)---------------------------",
    );

    for (const invalidCase of apiData.auth.invalidCredentials) {
      const { response, body } = await this.api.authenticateWithBody(
        invalidCase.body,
      );
      console.log(
        "\x1b[1mAuthenticate Response:\x1b[0m",
        JSON.stringify(body, null, 2),
      );
      Assertions.verifyBadCredentials(
        response,
        body,
        apiData.auth.badCredentialsReason,
      );
    }
  }

  async authenticatePositive(
    username: string,
    password: string,
  ): Promise<{ token: string }> {
    console.log(
      "--------------------------------Authenticate (Positive Only)---------------------------",
    );

    const { response, body } = await this.api.authenticateWithBody({
      username,
      password,
    });
    console.log(
      "\x1b[1mAuthenticate Response:\x1b[0m",
      JSON.stringify(body, null, 2),
    );
    Assertions.verifyTokenCreated(response, body);

    return { token: body.token! };
  }

  // AUTH-19: every login issues a new token
  async authenticateTwicePositive(
    username: string,
    password: string,
  ): Promise<void> {
    console.log(
      "--------------------------------Authenticate Twice - New Token Each Time---------------------------",
    );

    const { token: firstToken } = await this.authenticatePositive(
      username,
      password,
    );
    const { token: secondToken } = await this.authenticatePositive(
      username,
      password,
    );
    Assertions.verifyTokensAreDifferent(firstToken, secondToken);
  }

  // AUTH-20: an unknown field in the body is ignored
  async authenticateWithExtraFieldPositive(
    username: string,
    password: string,
  ): Promise<{ token: string }> {
    console.log(
      "--------------------------------Authenticate With Extra Field (Positive Only)---------------------------",
    );

    const { response, body } = await this.api.authenticateWithBody({
      username,
      password,
      ...apiData.auth.extraField.field,
    });
    console.log(
      "\x1b[1mAuthenticate Response:\x1b[0m",
      JSON.stringify(body, null, 2),
    );
    Assertions.verifyTokenCreated(response, body);

    return { token: body.token! };
  }

  // Negative cases first, then the positive; returns the token
  async authenticateAll(
    username: string,
    password: string,
  ): Promise<{ token: string }> {
    await this.authenticateNegative();
    return this.authenticatePositive(username, password);
  }

  // AUTH-16: malformed JSON body
  async authenticateWithRawBodyNegative(): Promise<void> {
    console.log(
      "--------------------------------Authenticate With Malformed JSON (Negative Only)---------------------------",
    );

    const malformedJson = apiData.auth.malformedJson;
    const { response, body } = await this.api.authenticateWithRawBody(
      malformedJson.rawBody,
    );
    console.log("\x1b[1mAuthenticate Response:\x1b[0m", body);
    Assertions.verifyBadRequest(response, body, malformedJson);
  }

  // AUTH-17: wrong HTTP method (GET instead of POST)
  async getAuthNegative(): Promise<void> {
    console.log(
      "--------------------------------GET /auth - Wrong Method (Negative Only)---------------------------",
    );

    const { response, body } = await this.api.getAuth();
    console.log("\x1b[1mGET /auth Response:\x1b[0m", body);
    Assertions.verifyNotFound(response, body, apiData.auth.wrongMethod);
  }
}
