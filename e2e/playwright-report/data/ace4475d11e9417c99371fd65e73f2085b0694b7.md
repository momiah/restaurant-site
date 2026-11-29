# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: delivery.spec.js >> if the browser won't share its location, the customer is told why
- Location: tests/delivery.spec.js:87:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: /location/i })
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: /location/i }) with timeout 10000ms
  - waiting for getByRole('heading', { name: /location/i })

```

```yaml
- navigation:
  - link "MenuDock Demo Kitchen":
    - /url: /
  - img
  - text: "1"
- img
- heading "Your Order" [level=2]
- heading "1 Items" [level=5]
- heading "Classic Burrito (1)" [level=3]
- text: £6.50
- paragraph: BEEF
- paragraph
- paragraph
- img
- img
- paragraph: £6.50
- heading "Your Details Collection Delivery" [level=2]:
  - text: Your Details
  - radio "Collection"
  - text: Collection
  - radio "Delivery" [checked]
  - text: Delivery
- textbox "Name": Ann Customer
- textbox "Contact Number": "07700900123"
- textbox "Address": 1 High Street
- textbox "Post Code": E1 6AN
- textbox "Notes"
- 'heading "Total: £6.50" [level=3]'
- button "Go To Checkout"
- text: TACOS BURRITOS FRIES GRILLERS DRINKS DESSERTS COMBOS KIDS
- heading "TACOS" [level=2]
- heading "Soft Taco" [level=2]
- paragraph: Snack sized wrap filled with protein, lettuce and cheese
- heading "£2.15" [level=4]
- img "Soft Taco (no photo yet)"
- heading "Crunchy Taco" [level=2]
- paragraph: Crunchy shell filled with protein, lettuce and cheese
- heading "£2.15" [level=4]
- img "Crunchy Taco (no photo yet)"
- heading "BURRITOS" [level=2]
- heading "Classic Burrito" [level=2]
- paragraph: Large tortilla with rice, beans, protein and cheese
- heading "£6.50" [level=4]
- img "Classic Burrito (no photo yet)"
- heading "FRIES" [level=2]
- heading "Monster Fries" [level=2]
- paragraph: Loaded fries with cheese sauce
- heading "£4.00" [level=4]
- img "Monster Fries (no photo yet)"
- heading "Seasoned Fries" [level=2]
- paragraph: Crispy seasoned fries
- heading "£2.50" [level=4]
- img "Seasoned Fries (no photo yet)"
- heading "GRILLERS" [level=2]
- heading "Griller Combo" [level=2]
- paragraph: Grilled wrap with sides
- heading "£7.00" [level=4]
- img "Griller Combo (no photo yet)"
- heading "DRINKS" [level=2]
- heading "Pepsi Max" [level=2]
- paragraph: 330ml can
- heading "£1.20" [level=4]
- img "Pepsi Max (no photo yet)"
- heading "Tango Apple" [level=2]
- paragraph: 330ml can
- heading "£1.20" [level=4]
- img "Tango Apple (no photo yet)"
- heading "DESSERTS" [level=2]
- heading "2 Churros" [level=2]
- paragraph: Cinnamon sugar churros
- heading "£2.50" [level=4]
- img "2 Churros (no photo yet)"
- heading "COMBOS" [level=2]
- heading "Taco Combo" [level=2]
- paragraph: 2 tacos, fries and a drink
- heading "£8.50" [level=4]
- img "Taco Combo (no photo yet)"
- heading "KIDS" [level=2]
- heading "Kids Taco Meal" [level=2]
- paragraph: 1 taco, small fries and a drink
- heading "£4.50" [level=4]
- img "Kids Taco Meal (no photo yet)"
- img
```

# Test source

```ts
  1   | // Delivery orders. The seeded "demo" restaurant charges £2.50 delivery under £20 of
  2   | // food (free from £20), has a £5 minimum order and delivers to E1/E2 postcodes only.
  3   | const { test, expect } = require("@playwright/test");
  4   | const { PAYMENTS, addItem, db, fillDetails, goToFakeStripe, latestOrder, openCart, openMenu, reseed } = require("../helpers");
  5   | 
  6   | test.beforeEach(reseed);
  7   | 
  8   | const fakeSession = async (id) => (await db.doc(`fakeStripe/data/sessions/${id}`).get()).data();
  9   | 
  10  | test("under the free-delivery threshold, the delivery fee is charged", async ({ page }) => {
  11  |   await openMenu(page);
  12  |   await addItem(page, { name: "Classic Burrito", protein: "Chicken" }); // £6.50
  13  |   await addItem(page, { name: "Pepsi Max" }); // £1.20
  14  |   await openCart(page);
  15  |   await fillDetails(page, { orderType: "Delivery", postCode: "E1 6AN" });
  16  |   const id = await goToFakeStripe(page);
  17  | 
  18  |   await expect(page.getByTestId("amount-total")).toHaveText("£10.20"); // £7.70 + £2.50
  19  |   const session = await fakeSession(id);
  20  |   expect(session.params.shipping_options).toEqual([
  21  |     { shipping_rate_data: { type: "fixed_amount", display_name: "Delivery", fixed_amount: { amount: 250, currency: "gbp" } } },
  22  |   ]);
  23  |   expect(await latestOrder("demo")).toMatchObject({ orderType: "Delivery", total: 7.7, address: "1 High Street", postCode: "E1 6AN" });
  24  | });
  25  | 
  26  | test("from the threshold up, delivery is free", async ({ page }) => {
  27  |   await openMenu(page);
  28  |   await addItem(page, { name: "Classic Burrito", protein: "Beef", quantity: 4 }); // £26.00
  29  |   await openCart(page);
  30  |   await fillDetails(page, { orderType: "Delivery", postCode: "E2 7DJ" });
  31  |   const id = await goToFakeStripe(page);
  32  | 
  33  |   await expect(page.getByTestId("amount-total")).toHaveText("£26.00");
  34  |   expect((await fakeSession(id)).params.shipping_options).toEqual([]);
  35  | });
  36  | 
  37  | test("a threshold of 0 means delivery is always free", async ({ page }) => {
  38  |   await db.doc("restaurants/demo").update({ "ordering.freeDeliveryThreshold": 0 });
  39  |   await openMenu(page);
  40  |   await addItem(page, { name: "Classic Burrito", protein: "Beef" });
  41  |   await openCart(page);
  42  |   await fillDetails(page, { orderType: "Delivery" });
  43  |   const id = await goToFakeStripe(page);
  44  |   expect((await fakeSession(id)).params.shipping_options).toEqual([]);
  45  | });
  46  | 
  47  | test("the minimum order is enforced", async ({ page }) => {
  48  |   await openMenu(page);
  49  |   await addItem(page, { name: "Pepsi Max" }); // £1.20, under the £5 minimum
  50  |   await openCart(page);
  51  |   await fillDetails(page, { orderType: "Delivery" });
  52  |   await page.getByRole("button", { name: "Go To Checkout" }).click();
  53  | 
  54  |   await expect(page.getByRole("heading", { name: "We couldn't start your payment" })).toBeVisible();
  55  |   await expect(page.getByText("The minimum order is £5.00.")).toBeVisible();
  56  |   await page.screenshot({ path: "test-results/delivery-minimum-order.png" });
  57  |   expect((await db.collection("orders").get()).size).toBe(0);
  58  | });
  59  | 
  60  | test("a postcode outside the delivery area is refused", async ({ page }) => {
  61  |   await openMenu(page);
  62  |   await addItem(page, { name: "Classic Burrito", protein: "Beef" });
  63  |   await openCart(page);
  64  |   await fillDetails(page, { orderType: "Delivery", postCode: "SW1A 1AA" });
  65  |   await page.getByRole("button", { name: "Go To Checkout" }).click();
  66  | 
  67  |   await expect(page.getByRole("heading", { name: "Not in Delivery Location" })).toBeVisible();
  68  |   await page.screenshot({ path: "test-results/delivery-outside-area.png" });
  69  |   expect((await db.collection("orders").get()).size).toBe(0);
  70  | });
  71  | 
  72  | test("the server refuses an outside-area postcode even if the website's check is skipped", async () => {
  73  |   const res = await fetch(`${PAYMENTS}/stripe-session`, {
  74  |     method: "POST",
  75  |     headers: { "Content-Type": "application/json", Origin: "http://demo.localhost:3000" },
  76  |     body: JSON.stringify({
  77  |       restaurantId: "demo", orderType: "Delivery",
  78  |       cartItems: [{ name: "Classic Burrito", quantity: 1, protein: "Beef" }],
  79  |       customer: { name: "Ann", contactNumber: "07700900123", address: "10 Downing St", postCode: "SW1A 2AA" },
  80  |     }),
  81  |   });
  82  |   expect(res.status).toBe(400);
  83  |   expect(await res.json()).toMatch(/outside our delivery area/);
  84  |   expect((await db.collection("orders").get()).size).toBe(0);
  85  | });
  86  | 
  87  | test("if the browser won't share its location, the customer is told why", async ({ browser }) => {
  88  |   const context = await browser.newContext({ permissions: [] }); // location blocked
  89  |   const page = await context.newPage();
  90  |   await openMenu(page);
  91  |   await addItem(page, { name: "Classic Burrito", protein: "Beef" });
  92  |   await openCart(page);
  93  |   await fillDetails(page, { orderType: "Delivery" });
  94  |   await page.getByRole("button", { name: "Go To Checkout" }).click();
  95  | 
> 96  |   await expect(page.getByRole("heading", { name: /location/i })).toBeVisible();
      |                                                                  ^ Error: expect(locator).toBeVisible() failed
  97  |   await expect(page.getByRole("button", { name: "Go To Checkout" })).toBeEnabled();
  98  |   await context.close();
  99  | });
  100 | 
```