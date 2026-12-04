// Restaurants that can't take orders.
const { test, expect } = require("@playwright/test");
const { PAYMENTS, addItem, db, fillDetails, goToFakeStripe, openCart, openMenu, reseed, site } = require("../helpers");

test.beforeEach(reseed);

test("a paused restaurant says so up front and can't take orders", async ({ page }) => {
  await openMenu(page, "demo-paused");
  // Every page tells the customer straight away, with the phone number.
  await expect(page.getByTestId("not-taking-orders")).toContainText("We're not taking online orders right now.");
  await expect(page.getByRole("link", { name: "020 7946 0000" })).toBeVisible();
  await page.screenshot({ path: "test-results/paused-restaurant.png" });

  // Items can't be added to the basket.
  await page.getByRole("heading", { name: "Classic Burrito", exact: true }).click();
  await expect(page.getByRole("button", { name: "Not taking orders" })).toBeDisabled();
  await page.getByRole("button", { name: "Close" }).click();

  // Even a basket left over from before the pause can't go to checkout.
  await page.evaluate(() => localStorage.setItem("cartItems", JSON.stringify([{ name: "Classic Burrito", price: 6.5, quantity: 1, extras: [], protein: "Beef" }])));
  await page.reload();
  await openCart(page);
  await expect(page.getByRole("button", { name: "Not taking orders right now" })).toBeDisabled();
  expect((await db.collection("orders").get()).size).toBe(0);
});

test("the server refuses a paused restaurant's checkout even if the website is bypassed", async () => {
  const res = await fetch(`${PAYMENTS}/stripe-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://demo-paused.localhost:3000" },
    body: JSON.stringify({
      restaurantId: "demo-paused", orderType: "Collection",
      cartItems: [{ name: "Classic Burrito", quantity: 1, protein: "Beef" }],
      customer: { name: "Ann", contactNumber: "07700900123" },
    }),
  });
  expect(res.status).toBe(403);
  expect(await res.json()).toBe("This restaurant is not currently accepting orders");
  expect((await db.collection("orders").get()).size).toBe(0);
});

test("going live again (as the admin console's Go live does) re-opens ordering", async ({ page }) => {
  await db.doc("restaurants/demo-paused").update({ status: "active" });
  await openMenu(page, "demo-paused");
  await expect(page.getByTestId("not-taking-orders")).toHaveCount(0);
  await addItem(page, { name: "Classic Burrito", protein: "Beef" });
  await openCart(page);
  await fillDetails(page);
  await goToFakeStripe(page);
});

test("an unknown restaurant shows \"isn't available\"", async ({ page }) => {
  await page.goto(site("no-such-restaurant"));
  await expect(page.getByRole("heading", { name: "This restaurant isn't available" })).toBeVisible();
  await page.screenshot({ path: "test-results/unknown-restaurant.png" });
});
