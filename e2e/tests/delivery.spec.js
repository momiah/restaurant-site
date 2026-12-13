// Delivery orders. The seeded "demo" restaurant charges £2.50 delivery under £20 of
// food (free from £20), has a £5 minimum order and delivers to E1/E2 postcodes only.
const { test, expect } = require("@playwright/test");
const { PAYMENTS, addItem, db, fillDetails, goToFakeStripe, latestOrder, openCart, openMenu, reseed } = require("../helpers");

test.beforeEach(reseed);

const fakeSession = async (id) => (await db.doc(`fakeStripe/data/sessions/${id}`).get()).data();

test("under the free-delivery threshold, the delivery fee is charged", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Classic Burrito", protein: "Chicken" }); // £6.50
  await addItem(page, { name: "Pepsi Max" }); // £1.20
  await openCart(page);
  await fillDetails(page, { orderType: "Delivery", postCode: "E1 6AN" });
  const id = await goToFakeStripe(page);

  await expect(page.getByTestId("amount-total")).toHaveText("£10.20"); // £7.70 + £2.50
  const session = await fakeSession(id);
  expect(session.params.shipping_options).toEqual([
    { shipping_rate_data: { type: "fixed_amount", display_name: "Delivery", fixed_amount: { amount: 250, currency: "gbp" } } },
  ]);
  expect(await latestOrder("demo")).toMatchObject({ orderType: "Delivery", total: 7.7, address: "1 High Street", postCode: "E1 6AN" });
});

test("from the threshold up, delivery is free", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Classic Burrito", protein: "Beef", quantity: 4 }); // £26.00
  await openCart(page);
  await fillDetails(page, { orderType: "Delivery", postCode: "E2 7DJ" });
  const id = await goToFakeStripe(page);

  await expect(page.getByTestId("amount-total")).toHaveText("£26.00");
  expect((await fakeSession(id)).params.shipping_options).toEqual([]);
});

test("a threshold of 0 means delivery is always free", async ({ page }) => {
  await db.doc("restaurants/demo").update({ "ordering.freeDeliveryThreshold": 0 });
  await openMenu(page);
  await addItem(page, { name: "Classic Burrito", protein: "Beef" });
  await openCart(page);
  await fillDetails(page, { orderType: "Delivery" });
  const id = await goToFakeStripe(page);
  expect((await fakeSession(id)).params.shipping_options).toEqual([]);
});

test("the minimum order is enforced on delivery", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Pepsi Max" }); // £1.20, under the £5 minimum
  await openCart(page);
  await fillDetails(page, { orderType: "Delivery" });
  await page.getByRole("button", { name: "Go To Checkout" }).click();

  await expect(page.getByRole("heading", { name: "We couldn't start your payment" })).toBeVisible();
  await expect(page.getByText("The minimum order for delivery is £5.00.")).toBeVisible();
  await page.screenshot({ path: "test-results/delivery-minimum-order.png" });
  expect((await db.collection("orders").get()).size).toBe(0);
});

test("collection has no minimum order", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Pepsi Max" }); // £1.20, under the £5 delivery minimum
  await openCart(page);
  await fillDetails(page, { orderType: "Collection" });
  await goToFakeStripe(page);
  await expect(page.getByTestId("amount-total")).toHaveText("£1.20");
});

test("a postcode outside the delivery area is refused", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Classic Burrito", protein: "Beef" });
  await openCart(page);
  await fillDetails(page, { orderType: "Delivery", postCode: "SW1A 1AA" });
  await page.getByRole("button", { name: "Go To Checkout" }).click();

  await expect(page.getByRole("heading", { name: "Not in Delivery Location" })).toBeVisible();
  await page.screenshot({ path: "test-results/delivery-outside-area.png" });
  expect((await db.collection("orders").get()).size).toBe(0);
});

test("the server refuses an outside-area postcode even if the website's check is skipped", async () => {
  const res = await fetch(`${PAYMENTS}/stripe-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://demo.localhost:3000" },
    body: JSON.stringify({
      restaurantId: "demo", orderType: "Delivery",
      cartItems: [{ name: "Classic Burrito", quantity: 1, protein: "Beef" }],
      customer: { name: "Ann", contactNumber: "07700900123", address: "10 Downing St", postCode: "SW1A 2AA" },
    }),
  });
  expect(res.status).toBe(400);
  expect(await res.json()).toMatch(/outside our delivery area/);
  expect((await db.collection("orders").get()).size).toBe(0);
});

test("if the browser won't share its location, the customer is told why", async ({ browser }) => {
  const context = await browser.newContext({ permissions: [] }); // location blocked
  const page = await context.newPage();
  await openMenu(page);
  await addItem(page, { name: "Classic Burrito", protein: "Beef" });
  await openCart(page);
  await fillDetails(page, { orderType: "Delivery" });
  await page.getByRole("button", { name: "Go To Checkout" }).click();

  await expect(page.getByRole("heading", { name: /location/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Go To Checkout" })).toBeEnabled();
  await context.close();
});
