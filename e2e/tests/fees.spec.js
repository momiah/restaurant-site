// What MenuDock keeps on each order, recorded on the pending order under `fees` and
// charged as Stripe's application fee: Stripe costs (1.75% of everything charged,
// delivery included, + 20p) plus MenuDock's fee (billing.platformFeePercent of the food).
const { test, expect } = require("@playwright/test");
const { addItem, db, fillDetails, goToFakeStripe, latestOrder, openCart, openMenu, reseed } = require("../helpers");

test.beforeEach(reseed);

const order = async (page, slug, { delivery = false } = {}) => {
  await openMenu(page, slug);
  if (delivery) {
    await addItem(page, { name: "Classic Burrito", protein: "Chicken" }); // £6.50
    await addItem(page, { name: "Pepsi Max" }); // £1.20 → £7.70 + £2.50 delivery
  } else {
    await addItem(page, { name: "Soft Taco", extras: ["Sour Cream"], protein: "Beef", quantity: 2 }); // £5.10
    await addItem(page, { name: "Pepsi Max" }); // → £6.30
  }
  await openCart(page);
  await fillDetails(page, { orderType: delivery ? "Delivery" : "Collection" });
  const id = await goToFakeStripe(page);
  const session = (await db.doc(`fakeStripe/data/sessions/${id}`).get()).data();
  return { pending: await latestOrder(slug), payment: session.params.payment_intent_data };
};

test("standard restaurant (5%): Stripe costs + MenuDock fee", async ({ page }) => {
  const { pending, payment } = await order(page, "demo");
  // 630p: 1.75% = 11.03 → 11p + 20p = 31p; 5% of £6.30 = 31.5 → 32p
  expect(pending.fees).toEqual({ stripeCover: 0.31, menuDock: 0.32, total: 0.63 });
  expect(payment).toMatchObject({ transfer_data: { destination: "acct_fake_demo" }, application_fee_amount: 63 });
});

test("standard restaurant, delivery: Stripe costs include the delivery charge", async ({ page }) => {
  const { pending, payment } = await order(page, "demo", { delivery: true });
  // 1020p charged: 1.75% = 17.85 → 18p + 20p = 38p; 5% of £7.70 (food only) = 38.5 → 39p
  expect(pending.fees).toEqual({ stripeCover: 0.38, menuDock: 0.39, total: 0.77 });
  expect(payment.application_fee_amount).toBe(77);
});

test("'Stripe costs only' restaurant (0%): just Stripe's costs", async ({ page }) => {
  const { pending, payment } = await order(page, "demo-stripe-only");
  expect(pending.fees).toEqual({ stripeCover: 0.31, menuDock: 0, total: 0.31 });
  expect(payment).toMatchObject({ transfer_data: { destination: "acct_fake_demo_stripe_only" }, application_fee_amount: 31 });
});

test("'Stripe costs only' with delivery", async ({ page }) => {
  const { pending } = await order(page, "demo-stripe-only", { delivery: true });
  expect(pending.fees).toEqual({ stripeCover: 0.38, menuDock: 0, total: 0.38 });
});
