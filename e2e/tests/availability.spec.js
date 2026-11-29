// Restaurants that can't take orders.
const { test, expect } = require("@playwright/test");
const { addItem, db, fillDetails, openCart, openMenu, reseed, site } = require("../helpers");

test.beforeEach(reseed);

test("a paused restaurant can't take orders", async ({ page }) => {
  await openMenu(page, "demo-paused");
  await addItem(page, { name: "Classic Burrito", protein: "Beef" });
  await openCart(page);
  await fillDetails(page);
  await page.getByRole("button", { name: "Go To Checkout" }).click();

  await expect(page.getByText("This restaurant is not currently accepting orders")).toBeVisible();
  await page.screenshot({ path: "test-results/paused-restaurant.png" });
  expect((await db.collection("orders").get()).size).toBe(0);
});

test("an unknown restaurant shows \"isn't available\"", async ({ page }) => {
  await page.goto(site("no-such-restaurant"));
  await expect(page.getByRole("heading", { name: "This restaurant isn't available" })).toBeVisible();
  await page.screenshot({ path: "test-results/unknown-restaurant.png" });
});
