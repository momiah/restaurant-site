// The owner changes delivery settings (what the kitchen tablet's Delivery screen
// writes: restaurants/{id}.ordering.*), and the website's next delivery checkout uses
// them. The tablet app itself lives in momiah/restaurant-dashboard; here the owner's
// write is made as the signed-in owner, so the same security rules decide.
const { test, expect } = require("@playwright/test");
const { OWNER } = require("../../functions/scripts/seedEmulators");
const { addItem, db, fillDetails, goToFakeStripe, idToken, openCart, openMenu, reseed, updateAsUser } = require("../helpers");

test.beforeEach(reseed);

const deliveryCheckout = async (page) => {
  await openMenu(page);
  await addItem(page, { name: "Classic Burrito", protein: "Beef", quantity: 2 }); // £13.00
  await openCart(page);
  await fillDetails(page, { orderType: "Delivery" });
  const id = await goToFakeStripe(page);
  return (await db.doc(`fakeStripe/data/sessions/${id}`).get()).data();
};

test("new delivery fee and threshold apply to the next website checkout", async ({ page }) => {
  const owner = await idToken(OWNER.email, OWNER.password);
  expect(await updateAsUser("restaurants/demo", { "ordering.deliveryFee": 3.75, "ordering.freeDeliveryThreshold": 30 }, owner)).toBe(200);

  const session = await deliveryCheckout(page);
  expect(session.params.shipping_options[0].shipping_rate_data.fixed_amount.amount).toBe(375);
  await expect(page.getByTestId("amount-total")).toHaveText("£16.75");
});

test("lowering the free-delivery threshold makes the same basket free", async ({ page }) => {
  const owner = await idToken(OWNER.email, OWNER.password);
  expect(await updateAsUser("restaurants/demo", { "ordering.freeDeliveryThreshold": 10 }, owner)).toBe(200);
  expect((await deliveryCheckout(page)).params.shipping_options).toEqual([]);
});

test("switching delivery off (orderTypes: Collection only): delivery orders are refused", async ({ page }) => {
  const owner = await idToken(OWNER.email, OWNER.password);
  expect(await updateAsUser("restaurants/demo", { "ordering.orderTypes": ["Collection"] }, owner)).toBe(200);
  await openMenu(page);
  await addItem(page, { name: "Classic Burrito", protein: "Beef", quantity: 2 });
  await openCart(page);
  await fillDetails(page, { orderType: "Delivery" });
  await page.getByRole("button", { name: "Go To Checkout" }).click();
  await expect(page.getByText("Delivery isn't available from this restaurant.")).toBeVisible();
});

test("an owner can't change another restaurant's delivery settings, or their own fees", async () => {
  const owner = await idToken(OWNER.email, OWNER.password);
  expect(await updateAsUser("restaurants/demo-stripe-only", { "ordering.deliveryFee": 0 }, owner)).toBe(403);
  expect(await updateAsUser("restaurants/demo", { "billing.platformFeePercent": 0 }, owner)).toBe(403);
});
