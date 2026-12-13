// Creating a restaurant's Stripe account with Accounts v2.
const {STRIPE_V2_VERSION, accountV2Body, v2Accounts} = require("../stripeV2");

const response = (status, body) => ({ok: status < 400, status, json: async () => body});

describe("v2Accounts.create", () => {
  it("posts JSON to /v2/core/accounts with the secret key and the v2 API version", async () => {
    const fetchImpl = jest.fn(async () => response(200, {id: "acct_123", object: "v2.core.account"}));
    const body = accountV2Body({restaurantId: "taco-monster", name: "Taco Monster", email: "owner@taco.test"});
    await expect(v2Accounts("sk_test_abc", fetchImpl).create(body)).resolves.toEqual({id: "acct_123", object: "v2.core.account"});

    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.stripe.com/v2/core/accounts");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({
      "Authorization": "Bearer sk_test_abc",
      "Stripe-Version": STRIPE_V2_VERSION,
      "Content-Type": "application/json",
    });
    expect(JSON.parse(init.body)).toEqual({
      display_name: "Taco Monster",
      contact_email: "owner@taco.test",
      identity: {country: "GB"},
      dashboard: "express",
      defaults: {responsibilities: {fees_collector: "application", losses_collector: "application"}},
      configuration: {
        merchant: {capabilities: {card_payments: {requested: true}}},
        recipient: {capabilities: {stripe_balance: {stripe_transfers: {requested: true}}}},
      },
      metadata: {restaurantId: "taco-monster"},
    });
  });

  it("turns a Stripe error into one the admin console shows word for word", async () => {
    const fetchImpl = async () => response(400, {error: {code: "invalid_field", message: "contact_email is invalid"}});
    await expect(v2Accounts("sk_test_abc", fetchImpl).create({})).rejects.toMatchObject({
      message: "contact_email is invalid", type: "StripeInvalidRequestError", statusCode: 400, code: "invalid_field",
    });
  });

  it("still reports an error when Stripe's reply isn't JSON", async () => {
    const notJson = async () => {
      throw new Error("not json");
    };
    const fetchImpl = async () => ({ok: false, status: 502, json: notJson});
    await expect(v2Accounts("sk_test_abc", fetchImpl).create({})).rejects.toThrow("Stripe returned 502");
  });
});
