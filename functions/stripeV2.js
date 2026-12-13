/* eslint-disable max-len */
// Stripe Accounts v2. Stripe no longer lets new Connect platforms create connected
// accounts with the v1 API (POST /v1/accounts), and the stripe Node SDK we use has no
// v2 methods, so this calls the v2 endpoint directly. Everything else (onboarding
// links, retrieving an account, destination charges) still uses v1, which Stripe says
// accepts v2 account ids.

// The API version Stripe's v2 account endpoints are documented with.
const STRIPE_V2_VERSION = "2026-11-18.endive";

/**
 * The v2 request for a restaurant's account: an Express account in the UK that can
 * take card payments and receive the restaurant's share of each order (destination
 * charges). MenuDock collects Stripe's fees and covers losses, as Express requires.
 * This is the structure Stripe itself returned when it refused the v1 request.
 * @param {{restaurantId: string, name: string, email: string}} args Restaurant.
 * @return {Object} POST /v2/core/accounts body.
 */
function accountV2Body({restaurantId, name, email}) {
  return {
    display_name: name,
    contact_email: email,
    identity: {country: "GB"},
    dashboard: "express",
    defaults: {responsibilities: {fees_collector: "application", losses_collector: "application"}},
    configuration: {
      merchant: {capabilities: {card_payments: {requested: true}}},
      recipient: {capabilities: {stripe_balance: {stripe_transfers: {requested: true}}}},
    },
    metadata: {restaurantId},
  };
}

/**
 * A client for the v2 account endpoint, using the platform's secret key.
 * @param {string} secretKey Stripe secret key.
 * @param {Function} [fetchImpl] fetch (injectable for tests).
 * @return {{create: function(Object): Promise<Object>}} v2 accounts.
 */
function v2Accounts(secretKey, fetchImpl = fetch) {
  return {
    create: async (body) => {
      const res = await fetchImpl("https://api.stripe.com/v2/core/accounts", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${secretKey}`,
          "Stripe-Version": STRIPE_V2_VERSION,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = (data.error && data.error.message) || `Stripe returned ${res.status}`;
        const err = new Error(message);
        Object.assign(err, {type: "StripeInvalidRequestError", statusCode: res.status, code: data.error && data.error.code});
        throw err;
      }
      return data;
    },
  };
}

module.exports = {STRIPE_V2_VERSION, accountV2Body, v2Accounts};
