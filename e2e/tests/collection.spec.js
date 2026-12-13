// Browse the menu, add items with extras and proteins, and check out a Collection
// order. Then the payment webhook arrives: the order is paid, numbered and "placed",
// and the customer's order page follows the kitchen live.
const { test, expect } = require("@playwright/test");
const { OWNER } = require("../../functions/scripts/seedEmulators");
const { addItem, db, idToken, updateAsUser, fillDetails, goToFakeStripe, latestOrder, openCart, openMenu, reseed, sendPaidWebhook } = require("../helpers");

test.beforeEach(reseed);

test("collection order: menu → basket → checkout → paid → live progress", async ({ page }) => {
  await openMenu(page);
  await expect(page.getByRole("heading", { name: "Tacos", level: 2 })).toBeVisible();

  // 2 × Soft Taco (£2.15) + Sour Cream (£0.40), Beef; 1 × Pepsi Max (£1.20)
  await addItem(page, { name: "Soft Taco", extras: ["Sour Cream"], protein: "Beef", quantity: 2 });
  await addItem(page, { name: "Pepsi Max" });

  await openCart(page);
  await expect(page.getByText("Total: £6.30")).toBeVisible();
  await fillDetails(page, { orderType: "Collection" });
  const sessionId = await goToFakeStripe(page);
  await expect(page.getByTestId("amount-total")).toHaveText("£6.30");

  // The pending order is written by the server, priced from the menu.
  const order = await latestOrder("demo");
  expect(order).toMatchObject({
    id: sessionId, payment_status: "pending", orderType: "Collection", total: 6.3, source: "website",
    name: "Ann Customer", contactNumber: "07700900123", address: "",
  });
  expect(order.orderItems).toEqual([
    expect.objectContaining({ name: "Soft Taco", quantity: 2, price: 2.55, protein: "Beef", extras: [{ type: "Sour Cream", price: 0.4 }] }),
    expect.objectContaining({ name: "Pepsi Max", quantity: 1, price: 1.2 }),
  ]);

  // Back on the website before Stripe has confirmed: waiting for payment.
  await page.getByRole("link", { name: "Return to the restaurant" }).click();
  await expect(page).toHaveURL(new RegExp(`/order-success/\\?session_id=${sessionId}`));
  await expect(page.getByText("Confirming your payment…")).toBeVisible();

  // Stripe's webhook: paid, numbered from 1001, placed. The page updates by itself.
  const res = await sendPaidWebhook(sessionId);
  expect(res.status).toBe(200);
  await expect(page.getByTestId("order-ref")).toHaveText("#1001");
  const paid = (await db.doc(`orders/${sessionId}`).get()).data();
  expect(paid).toMatchObject({ payment_status: "paid", orderNumber: 1001, status: "placed" });
  await page.screenshot({ path: "test-results/collection-placed.png", fullPage: true });

  await expect(page.getByTestId("order-status")).toHaveText("Order received");

  // The owner moves it on from the kitchen tablet (signed in, so the security rules
  // apply); the customer sees each step without reloading.
  const owner = await idToken(OWNER.email, OWNER.password);
  for (const [status, label] of [["preparing", "Being prepared"], ["ready", "Ready to collect"], ["completed", "Collected"]]) {
    expect(await updateAsUser(`orders/${sessionId}`, { status }, owner)).toBe(200);
    await expect(page.getByTestId("order-status")).toHaveText(label);
  }
  await page.screenshot({ path: "test-results/collection-completed.png", fullPage: true });
});

test("a Beef taco and a Chicken taco stay separate lines all the way to the kitchen", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Soft Taco", protein: "Beef" });
  await addItem(page, { name: "Soft Taco", protein: "Chicken" });
  await openCart(page);
  await fillDetails(page);
  await goToFakeStripe(page);
  const order = await latestOrder("demo");
  expect(order.orderItems.map((l) => [l.name, l.protein || null, l.quantity])).toEqual([
    ["Soft Taco", "Beef", 1], ["Soft Taco", "Chicken", 1],
  ]);
});

test("a webhook with a bad signature is refused and changes nothing", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Classic Burrito", protein: "Chicken" });
  await openCart(page);
  await fillDetails(page);
  const sessionId = await goToFakeStripe(page);

  const res = await fetch(`${require("../helpers").PAYMENTS}/checkout-webhook`, {
    method: "POST", headers: { "Content-Type": "application/json", "Stripe-Signature": "t=1,v1=forged" },
    body: JSON.stringify({ type: "checkout.session.completed", data: { object: { id: sessionId, payment_status: "paid" } } }),
  });
  expect(res.status).toBe(400);
  expect((await db.doc(`orders/${sessionId}`).get()).data().payment_status).toBe("pending");
});

test("a repeated webhook keeps the same order number", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Monster Fries", quantity: 2 });
  await openCart(page);
  await fillDetails(page);
  const sessionId = await goToFakeStripe(page);
  await sendPaidWebhook(sessionId);
  await db.doc(`orders/${sessionId}`).update({ status: "preparing" });
  await sendPaidWebhook(sessionId);
  expect((await db.doc(`orders/${sessionId}`).get()).data()).toMatchObject({ orderNumber: 1001, status: "preparing" });
});

test("2 Chicken then 2 Beef with the same extras: two lines of 2, as the kitchen needs them", async ({ page }) => {
  await openMenu(page);
  await addItem(page, { name: "Soft Taco", extras: ["Sour Cream", "Crispy Onions"], protein: "Chicken", quantity: 2 });
  await addItem(page, { name: "Soft Taco", extras: ["Crispy Onions", "Sour Cream"], protein: "Beef", quantity: 2 });
  await expect(page.getByTestId("nav-cart")).toContainText("4");
  await openCart(page);
  await expect(page.getByTestId("basket-line")).toHaveText([
    /2 × Soft Taco£5\.90Chicken · Sour Cream, Crispy Onions/,
    /2 × Soft Taco£5\.90Beef · Sour Cream, Crispy Onions/,
  ]);
  await page.screenshot({ path: "test-results/basket-two-proteins.png" });
  await fillDetails(page);
  await goToFakeStripe(page);
  const order = await latestOrder("demo");
  expect(order.orderItems.map((l) => [l.name, l.protein, l.quantity, l.extras.map((e) => e.type).join("+")])).toEqual([
    ["Soft Taco", "Chicken", 2, "Sour Cream+Crispy Onions"], ["Soft Taco", "Beef", 2, "Sour Cream+Crispy Onions"],
  ]);
});
