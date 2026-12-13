// The server side of the admin console's restaurant page, called the way the console
// calls it (signed-in callable functions) against the emulators and the fake Stripe.
// The console's own screens live in momiah/menudock-admin.
const { test, expect } = require("@playwright/test");
const { ADMIN, OWNER } = require("../../functions/scripts/seedEmulators");
const { PAYMENTS, callFunction, db, idToken, reseed } = require("../helpers");

const NEW = "new-kitchen"; // onboarded, no Stripe account yet

test.beforeEach(async () => {
  await reseed();
  await db.doc(`restaurants/${NEW}`).set({ name: "New Kitchen", slug: NEW, status: "paused", contact: { email: "hello@new-kitchen.test" } });
});

test("Create Stripe account → owner's link → Check Stripe → ready", async ({ page }) => {
  const adminToken = await idToken(ADMIN.email, ADMIN.password);

  // Create Stripe account: an Express account and a link that never expires.
  const created = await callFunction("adminStripeOnboardingLink", { restaurantId: NEW }, adminToken);
  expect(created.status).toBe(200);
  const { url, accountId, status } = created.body.result;
  expect(accountId).toMatch(/^acct_fake_/);
  expect(status).toMatchObject({ ready: false, chargesEnabled: false, livemode: false });
  expect(url).toMatch(new RegExp(`^${PAYMENTS}/stripe-onboarding\\?r=${NEW}&t=[0-9a-f]{48}$`));
  const account = (await db.doc(`fakeStripe/data/accounts/${accountId}`).get()).data();
  // Created with Stripe Accounts v2 (v1 account creation is closed to new platforms).
  expect(account.v2Request).toMatchObject({
    display_name: "New Kitchen", contact_email: "hello@new-kitchen.test", identity: { country: "GB" }, dashboard: "express",
    configuration: {
      merchant: { capabilities: { card_payments: { requested: true } } },
      recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } },
    },
    metadata: { restaurantId: NEW },
  });

  // Asking again reuses the account and the link (what "copy the link" hands out).
  const again = await callFunction("adminStripeOnboardingLink", { restaurantId: NEW }, adminToken);
  expect(again.body.result).toMatchObject({ url, accountId });

  // Wrong or missing token: "Link not recognised", on both pages.
  const token = new URL(url).searchParams.get("t");
  for (const path of ["stripe-onboarding", "stripe-onboarding-done"]) {
    const bad = await page.goto(`${PAYMENTS}/${path}?r=${NEW}&t=${"0".repeat(48)}`);
    expect(bad.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Link not recognised" })).toBeVisible();
    expect((await page.goto(`${PAYMENTS}/${path}?r=${NEW}`)).status()).toBe(404);
  }

  // Right token, before the owner has finished with Stripe: "Nearly there".
  await page.goto(`${PAYMENTS}/stripe-onboarding-done?r=${NEW}&t=${token}`);
  await expect(page.getByRole("heading", { name: "Nearly there" })).toBeVisible();

  // Check Stripe: not ready yet, and orders don't pay into the account.
  const check1 = await callFunction("adminRefreshStripe", { restaurantId: NEW }, adminToken);
  expect(check1.body.result).toMatchObject({ accountId, ready: false });
  expect((await db.doc(`restaurants/${NEW}`).get()).get("payments.stripeAccountId")).toBeUndefined();

  // The owner opens the link and finishes Stripe's (fake) onboarding.
  await page.goto(url);
  await expect(page.getByRole("heading", { name: "You're all set" })).toBeVisible();
  await page.screenshot({ path: "test-results/stripe-onboarding-done.png" });

  // Check Stripe: ready; orders now pay into the restaurant's account.
  const check2 = await callFunction("adminRefreshStripe", { restaurantId: NEW }, adminToken);
  expect(check2.body.result).toMatchObject({ accountId, ready: true, chargesEnabled: true, stillNeeded: 0 });
  const payments = (await db.doc(`restaurants/${NEW}`).get()).get("payments");
  expect(payments).toMatchObject({ provider: "stripe-connect", stripeAccountId: accountId, stripeLivemode: false, stripeStatus: { ready: true } });
});

test("Check Stripe before any account exists says so", async () => {
  const res = await callFunction("adminRefreshStripe", { restaurantId: NEW }, await idToken(ADMIN.email, ADMIN.password));
  expect(res.body.error).toMatchObject({ status: "FAILED_PRECONDITION", message: "No Stripe account has been set up for this restaurant yet." });
});

test("Create login: a temporary password shown once, and it signs in as the owner", async () => {
  const adminToken = await idToken(ADMIN.email, ADMIN.password);
  const first = await callFunction("adminCreateOwnerLogin", { restaurantId: NEW, email: " Chef@New-Kitchen.test " }, adminToken);
  expect(first.status).toBe(200);
  const { uid, email, created, temporaryPassword } = first.body.result;
  expect({ email, created }).toEqual({ email: "chef@new-kitchen.test", created: true });
  expect(temporaryPassword).toMatch(/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);
  expect((await db.doc(`owners/${uid}`).get()).data()).toMatchObject({ restaurantId: NEW, role: "owner" });
  await expect(idToken("chef@new-kitchen.test", temporaryPassword)).resolves.toBeTruthy();

  // Asking again links the same login and never reveals a password again.
  const second = await callFunction("adminCreateOwnerLogin", { restaurantId: NEW, email: "chef@new-kitchen.test" }, adminToken);
  expect(second.body.result).toMatchObject({ uid, created: false, temporaryPassword: null });

  // An owner of another restaurant, or an admin login, can't be reused.
  const taken = await callFunction("adminCreateOwnerLogin", { restaurantId: NEW, email: OWNER.email }, adminToken);
  expect(taken.body.error).toMatchObject({ status: "ALREADY_EXISTS" });
  const adminEmail = await callFunction("adminCreateOwnerLogin", { restaurantId: NEW, email: ADMIN.email }, adminToken);
  expect(adminEmail.body.error).toMatchObject({ status: "FAILED_PRECONDITION" });
});

test("a non-admin is refused by every admin action", async () => {
  const ownerToken = await idToken(OWNER.email, OWNER.password);
  for (const name of ["adminStripeOnboardingLink", "adminRefreshStripe", "adminCreateOwnerLogin"]) {
    const asOwner = await callFunction(name, { restaurantId: "demo", email: "x@y.test" }, ownerToken);
    expect(asOwner.body.error, name).toMatchObject({ status: "PERMISSION_DENIED", message: "Only MenuDock admins can do this." });
    const signedOut = await callFunction(name, { restaurantId: "demo", email: "x@y.test" });
    expect(signedOut.body.error, name).toMatchObject({ status: "UNAUTHENTICATED" });
  }
  expect((await db.collection("stripeOnboarding").get()).size).toBe(0);
});
