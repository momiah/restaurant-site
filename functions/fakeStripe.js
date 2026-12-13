/* eslint-disable camelcase */
/* eslint-disable max-len */
// A stand-in for the Stripe client, used ONLY by the local Functions emulator on a
// demo-* project (see useFakeStripe below). It never makes a network call. It keeps
// what it creates in Firestore under fakeStripe/*, so tests and the fake pages below
// can see it, and it covers just what MenuDock uses:
//   checkout.sessions.create, accounts.create / retrieve, accountLinks.create, and
//   webhooks.constructEvent (Stripe's own offline signature check, so a webhook test
//   still proves the signature is verified).
const crypto = require("crypto");

/**
 * Whether this process should use the fake: running in the Functions emulator, on a
 * demo-* project, with MENUDOCK_FAKE_STRIPE=1 (set in functions/.env.demo-menudock).
 * A deployed function never satisfies all three.
 * @param {Object} env process.env.
 * @return {boolean} Use the fake.
 */
function useFakeStripe(env = process.env) {
  const project = env.GCLOUD_PROJECT || env.GCP_PROJECT || "";
  return env.FUNCTIONS_EMULATOR === "true" && project.startsWith("demo-") && env.MENUDOCK_FAKE_STRIPE === "1";
}

const id = (prefix) => `${prefix}_fake_${crypto.randomBytes(8).toString("hex")}`;

/**
 * A fake Stripe client.
 * @param {Object} db Firestore (Admin SDK).
 * @param {{baseUrl: string}} opts Where the fake pages (fakeRoutes) are served.
 * @return {Object} Client with the parts of the Stripe API MenuDock uses.
 */
function createFakeStripe(db, {baseUrl}) {
  const sessions = db.collection("fakeStripe").doc("data").collection("sessions");
  const accounts = db.collection("fakeStripe").doc("data").collection("accounts");
  const realWebhooks = require("stripe")("sk_test_fake_offline").webhooks;

  return {
    checkout: {
      sessions: {
        create: async (params) => {
          const sessionId = id("cs_test");
          const amount_subtotal = params.line_items.reduce((sum, l) => sum + l.price_data.unit_amount * l.quantity, 0);
          const shipping = (params.shipping_options || [])[0];
          const shippingAmount = shipping && shipping.shipping_rate_data ? shipping.shipping_rate_data.fixed_amount.amount : 0;
          const session = {
            id: sessionId,
            object: "checkout.session",
            url: `${baseUrl}/fake-stripe/checkout/${sessionId}`,
            amount_subtotal,
            amount_total: amount_subtotal + shippingAmount,
            currency: params.line_items[0] ? params.line_items[0].price_data.currency : "gbp",
            payment_status: "unpaid",
            status: "open",
            params: JSON.parse(JSON.stringify(params)),
          };
          await sessions.doc(sessionId).set(session);
          return session;
        },
      },
    },
    accounts: {
      create: async (params) => {
        const account = {
          id: id("acct"),
          object: "account",
          type: params.type,
          country: params.country,
          email: params.email || null,
          livemode: false,
          charges_enabled: false,
          payouts_enabled: false,
          details_submitted: false,
          capabilities: {card_payments: "inactive", transfers: "inactive"},
          requirements: {currently_due: ["external_account", "representative.first_name"]},
          metadata: params.metadata || {},
          params: JSON.parse(JSON.stringify(params)),
        };
        await accounts.doc(account.id).set(account);
        return account;
      },
      retrieve: async (accountId) => {
        const snap = await accounts.doc(String(accountId)).get();
        if (!snap.exists) {
          const err = new Error(`No such account: '${accountId}'`);
          Object.assign(err, {type: "StripeInvalidRequestError", code: "resource_missing", statusCode: 404});
          throw err;
        }
        return snap.data();
      },
    },
    // Accounts v2 create (what platformAdmin uses); stored like a v1 account so the
    // v1 retrieve above reads it back, as Stripe's real v1 API does for v2 accounts.
    v2Accounts: {
      create: async (body) => {
        const account = {
          id: id("acct"),
          object: "account",
          type: body.dashboard,
          country: body.identity && body.identity.country,
          email: body.contact_email || null,
          livemode: false,
          charges_enabled: false,
          payouts_enabled: false,
          details_submitted: false,
          capabilities: {card_payments: "inactive", transfers: "inactive"},
          requirements: {currently_due: ["external_account", "representative.first_name"]},
          metadata: body.metadata || {},
          v2Request: JSON.parse(JSON.stringify(body)),
        };
        await accounts.doc(account.id).set(account);
        return {id: account.id, object: "v2.core.account"};
      },
    },
    accountLinks: {
      create: async ({account, return_url, refresh_url}) => ({
        object: "account_link",
        url: `${baseUrl}/fake-stripe/onboard/${encodeURIComponent(account)}?return_url=${encodeURIComponent(return_url)}&refresh_url=${encodeURIComponent(refresh_url)}`,
      }),
    },
    webhooks: realWebhooks,
  };
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Fake Stripe-hosted pages, mounted on the payments app only when the fake is in use:
 *   GET /fake-stripe/checkout/:id   what the customer would see on Stripe Checkout,
 *                                   with links back to the success and cancel pages.
 *   GET /fake-stripe/onboard/:acct  "completes" Stripe onboarding (the account can now
 *                                   take payments) and returns to MenuDock's page.
 * Paying is not simulated here: tests send a signed checkout.session.completed webhook,
 * exactly as Stripe would.
 * @param {Object} app Express app.
 * @param {Object} db Firestore (Admin SDK).
 * @return {void}
 */
function fakeRoutes(app, db) {
  const data = db.collection("fakeStripe").doc("data");
  app.get("/fake-stripe/checkout/:id", async (req, res) => {
    const snap = await data.collection("sessions").doc(req.params.id).get();
    if (!snap.exists) return res.status(404).send("No such fake session");
    const s = snap.data();
    const success = s.params.success_url.replace("{CHECKOUT_SESSION_ID}", s.id);
    const cancel = s.params.cancel_url.replace("{CHECKOUT_SESSION_ID}", s.id);
    const lines = s.params.line_items.map((l) => `<li>${escape(l.price_data.product_data.name)} × ${l.quantity}: £${(l.price_data.unit_amount / 100).toFixed(2)}</li>`).join("");
    res.send(`<!doctype html><meta charset="utf-8"><title>Fake Stripe Checkout</title>
<h1>Fake Stripe Checkout</h1><p data-testid="session-id">${escape(s.id)}</p><ul>${lines}</ul>
<p>Total: <strong data-testid="amount-total">£${(s.amount_total / 100).toFixed(2)}</strong></p>
<a href="${escape(success)}">Return to the restaurant</a> · <a href="${escape(cancel)}">Cancel</a>`);
  });
  app.get("/fake-stripe/onboard/:acct", async (req, res) => {
    const ref = data.collection("accounts").doc(req.params.acct);
    if (!(await ref.get()).exists) return res.status(404).send("No such fake account");
    await ref.update({
      charges_enabled: true, payouts_enabled: true, details_submitted: true,
      capabilities: {card_payments: "active", transfers: "active"},
      requirements: {currently_due: []},
    });
    res.redirect(302, String(req.query.return_url || "/"));
  });
}

module.exports = {createFakeStripe, fakeRoutes, useFakeStripe};
