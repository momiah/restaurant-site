// Shared journey helpers: the emulator's database (Admin SDK), reseeding, a signed
// Stripe webhook, and the steps a customer takes on the website.
const path = require("path");
const { expect } = require("@playwright/test");

const functionsModules = path.join(__dirname, "..", "functions", "node_modules");
const admin = require(path.join(functionsModules, "firebase-admin"));
const Stripe = require(path.join(functionsModules, "stripe"));
const { seedEmulators } = require("../functions/scripts/seedEmulators");

const PROJECT = "demo-menudock";
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";

const PAYMENTS = `http://127.0.0.1:5001/${PROJECT}/us-central1/payments`;
// Matches the dummy secret scripts/emulators.sh gives the Functions emulator.
const WEBHOOK_SECRET = "whsec_fake_emulator";

const app = admin.apps.find((a) => a.name === "e2e") || admin.initializeApp({ projectId: PROJECT }, "e2e");
const db = app.firestore();

const site = (slug) => `http://${slug}.localhost:3000`;
const reseed = () => seedEmulators({ reset: true, app });

/** The newest order for a restaurant, once the checkout function has written it. */
async function latestOrder(restaurantId) {
  let order;
  await expect.poll(async () => {
    const qs = await db.collection("orders").where("restaurantId", "==", restaurantId).get();
    order = qs.docs.map((d) => d.data()).sort((a, b) => (b.createdAtTs?.toMillis() || 0) - (a.createdAtTs?.toMillis() || 0))[0];
    return Boolean(order);
  }, { message: `an order for ${restaurantId}` }).toBe(true);
  return order;
}

/** What Stripe would send once the customer has paid: a signed checkout.session.completed. */
async function sendPaidWebhook(sessionId, { email = "ann@example.com" } = {}) {
  const fake = (await db.doc(`fakeStripe/data/sessions/${sessionId}`).get()).data();
  if (!fake) throw new Error(`No fake Stripe session ${sessionId}`);
  const shipping = fake.amount_total - fake.amount_subtotal;
  const event = {
    id: `evt_fake_${sessionId}`,
    object: "event",
    type: "checkout.session.completed",
    data: {
      object: {
        id: sessionId, object: "checkout.session", payment_status: "paid", status: "complete",
        amount_total: fake.amount_total, amount_subtotal: fake.amount_subtotal, currency: fake.currency,
        total_details: { amount_shipping: shipping },
        metadata: fake.params.metadata, customer_details: { email, name: "Ann" },
        created: Math.floor(Date.now() / 1000),
      },
    },
  };
  const payload = JSON.stringify(event);
  const header = Stripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
  const res = await fetch(`${PAYMENTS}/checkout-webhook`, {
    method: "POST", headers: { "Content-Type": "application/json", "Stripe-Signature": header }, body: payload,
  });
  return res;
}

// ---- Signed-in clients (security rules apply), over the emulators' REST APIs ----

/** A Firebase ID token for an emulator login (email/password sign-in). */
async function idToken(email, password) {
  const res = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Sign-in failed for ${email}: ${JSON.stringify(body)}`);
  return body.idToken;
}

/** Calls an onCall function as a signed-in user; resolves to { status, body }. */
async function callFunction(name, data, token) {
  const res = await fetch(`http://127.0.0.1:5001/${PROJECT}/us-central1/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ data }),
  });
  return { status: res.status, body: await res.json() };
}

const toValue = (v) =>
  typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) :
  typeof v === "boolean" ? { booleanValue: v } :
  typeof v === "string" ? { stringValue: v } :
  Array.isArray(v) ? { arrayValue: { values: v.map(toValue) } } :
  { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toValue(x)])) } };

/**
 * Updates fields of a document as a signed-in user, the way the kitchen tablet does
 * with the Firestore SDK, so the security rules decide. `fields` uses dotted paths.
 * Resolves to the HTTP status (200, or 403 when the rules refuse).
 */
async function updateAsUser(docPath, fields, token) {
  const mask = Object.keys(fields).map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join("&");
  const nested = {};
  for (const [dotted, value] of Object.entries(fields)) {
    const parts = dotted.split(".");
    let at = nested;
    parts.slice(0, -1).forEach((p) => (at = at[p] = at[p] || {}));
    at[parts[parts.length - 1]] = value;
  }
  const res = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/${docPath}?${mask}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ fields: toValue(nested).mapValue.fields }),
  });
  return res.status;
}

// ---- Customer steps on the website ----------------------------------------

async function openMenu(page, slug = "demo") {
  await page.goto(`${site(slug)}/menu`);
  await expect(page.getByRole("heading", { name: "Soft Taco" })).toBeVisible();
}

/**
 * Opens an item's sheet, picks options, sets the quantity and adds it, the way a
 * customer does: one "Add N to basket" tap, after which the sheet closes.
 * @param {{name: string, extras?: string[], protein?: string, quantity?: number}} item
 */
async function addItem(page, { name, extras = [], protein, quantity = 1 }) {
  const startsWith = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
  await page.getByRole("heading", { name, exact: true }).first().click();
  const sheet = page.getByRole("dialog", { name });
  await expect(sheet).toBeVisible();
  // Any alert fails the journey rather than being silently dismissed.
  const alerts = [];
  const onDialog = (d) => { alerts.push(d.message()); d.dismiss(); };
  page.on("dialog", onDialog);
  for (const extra of extras) await sheet.getByRole("checkbox", { name: startsWith(extra) }).check();
  if (protein) await sheet.getByRole("radio", { name: startsWith(protein) }).check();
  for (let i = 1; i < quantity; i++) await sheet.getByRole("button", { name: "One more" }).click();
  await sheet.getByRole("button", { name: startsWith(`Add ${quantity} to basket`) }).click();
  page.off("dialog", onDialog);
  expect(alerts, `alerts while adding ${name}`).toEqual([]);
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: `Added ${quantity} × ${name}` })).toBeVisible();
}

async function openCart(page) {
  await page.getByTestId("nav-cart").click();
  await expect(page.getByRole("button", { name: /Go To Checkout|Not taking orders right now/ })).toBeVisible();
}

async function fillDetails(page, { orderType = "Collection", name = "Ann Customer", phone = "07700900123", address = "1 High Street", postCode = "E1 6AN" } = {}) {
  await page.locator(`input[name=orderType][value=${orderType}]`).first().check();
  await page.getByPlaceholder("Name").fill(name);
  await page.getByPlaceholder("Contact Number").fill(phone);
  if (orderType === "Delivery") {
    await page.getByPlaceholder("Address").fill(address);
    await page.getByPlaceholder("Post Code").fill(postCode);
  }
}

/** Submits the basket; resolves to the fake Stripe Checkout page's session id. */
async function goToFakeStripe(page) {
  await page.getByRole("button", { name: "Go To Checkout" }).click();
  await expect(page.getByRole("heading", { name: "Fake Stripe Checkout" })).toBeVisible();
  return (await page.getByTestId("session-id").textContent()).trim();
}

module.exports = {
  PAYMENTS, callFunction, idToken, updateAsUser, addItem, db, fillDetails, goToFakeStripe, latestOrder, openCart, openMenu, reseed, sendPaidWebhook, site,
};
