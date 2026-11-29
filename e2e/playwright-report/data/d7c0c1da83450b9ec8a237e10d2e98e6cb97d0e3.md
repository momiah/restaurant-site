# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: collection.spec.js >> a repeated webhook keeps the same order number
- Location: tests/collection.spec.js:72:1

# Error details

```
Error: alerts while adding Monster Fries

expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 4

- Array []
+ Array [
+   "Please select a protein",
+   "Please select a protein",
+ ]
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - navigation [ref=e4]:
    - link "MenuDock Demo Kitchen" [ref=e5] [cursor=pointer]:
      - /url: /
    - generic [ref=e6] [cursor=pointer]
  - generic [ref=e9]:
    - generic [ref=e10]:
      - generic [ref=e11] [cursor=pointer]: TACOS
      - generic [ref=e12] [cursor=pointer]: BURRITOS
      - generic [ref=e13] [cursor=pointer]: FRIES
      - generic [ref=e14] [cursor=pointer]: GRILLERS
      - generic [ref=e15] [cursor=pointer]: DRINKS
      - generic [ref=e16] [cursor=pointer]: DESSERTS
      - generic [ref=e17] [cursor=pointer]: COMBOS
      - generic [ref=e18] [cursor=pointer]: KIDS
    - generic [ref=e19]:
      - heading "TACOS" [level=2] [ref=e20]
      - generic [ref=e22] [cursor=pointer]:
        - generic [ref=e23]:
          - heading "Soft Taco" [level=2] [ref=e24]
          - paragraph [ref=e25]: Snack sized wrap filled with protein, lettuce and cheese
          - heading "£2.15" [level=4] [ref=e26]
        - img "Soft Taco (no photo yet)" [ref=e27]:
          - generic [aria-hidden] [ref=e28]: 🍽️
      - generic [ref=e30] [cursor=pointer]:
        - generic [ref=e31]:
          - heading "Crunchy Taco" [level=2] [ref=e32]
          - paragraph [ref=e33]: Crunchy shell filled with protein, lettuce and cheese
          - heading "£2.15" [level=4] [ref=e34]
        - img "Crunchy Taco (no photo yet)" [ref=e35]:
          - generic [aria-hidden] [ref=e36]: 🍽️
    - generic [ref=e37]:
      - heading "BURRITOS" [level=2] [ref=e38]
      - generic [ref=e40] [cursor=pointer]:
        - generic [ref=e41]:
          - heading "Classic Burrito" [level=2] [ref=e42]
          - paragraph [ref=e43]: Large tortilla with rice, beans, protein and cheese
          - heading "£6.50" [level=4] [ref=e44]
        - img "Classic Burrito (no photo yet)" [ref=e45]:
          - generic [aria-hidden] [ref=e46]: 🍽️
    - generic [ref=e47]:
      - heading "FRIES" [level=2] [ref=e48]
      - generic [ref=e50] [cursor=pointer]:
        - generic [ref=e51]:
          - heading "Monster Fries" [level=2] [ref=e52]
          - paragraph [ref=e53]: Loaded fries with cheese sauce
          - heading "£4.00" [level=4] [ref=e54]
        - img "Monster Fries (no photo yet)" [ref=e55]:
          - generic [aria-hidden] [ref=e56]: 🍽️
      - generic [ref=e58] [cursor=pointer]:
        - generic [ref=e59]:
          - heading "Seasoned Fries" [level=2] [ref=e60]
          - paragraph [ref=e61]: Crispy seasoned fries
          - heading "£2.50" [level=4] [ref=e62]
        - img "Seasoned Fries (no photo yet)" [ref=e63]:
          - generic [aria-hidden] [ref=e64]: 🍽️
      - generic [ref=e66]:
        - button "Close" [ref=e67] [cursor=pointer]
        - generic [ref=e71]:
          - img "Monster Fries (no photo yet)" [ref=e72]:
            - generic [aria-hidden] [ref=e73]: 🍽️
          - generic [ref=e74]:
            - heading "Monster Fries" [level=2] [ref=e75]
            - paragraph [ref=e76]: Loaded fries with cheese sauce
            - heading "£4.00" [level=3] [ref=e77]
            - generic [ref=e78]:
              - button "Add To Cart" [active] [ref=e79]
              - button "0" [ref=e80] [cursor=pointer]
    - generic [ref=e85]:
      - heading "GRILLERS" [level=2] [ref=e86]
      - generic [ref=e88] [cursor=pointer]:
        - generic [ref=e89]:
          - heading "Griller Combo" [level=2] [ref=e90]
          - paragraph [ref=e91]: Grilled wrap with sides
          - heading "£7.00" [level=4] [ref=e92]
        - img "Griller Combo (no photo yet)" [ref=e93]:
          - generic [aria-hidden] [ref=e94]: 🍽️
    - generic [ref=e95]:
      - heading "DRINKS" [level=2] [ref=e96]
      - generic [ref=e98] [cursor=pointer]:
        - generic [ref=e99]:
          - heading "Pepsi Max" [level=2] [ref=e100]
          - paragraph [ref=e101]: 330ml can
          - heading "£1.20" [level=4] [ref=e102]
        - img "Pepsi Max (no photo yet)" [ref=e103]:
          - generic [aria-hidden] [ref=e104]: 🍽️
      - generic [ref=e106] [cursor=pointer]:
        - generic [ref=e107]:
          - heading "Tango Apple" [level=2] [ref=e108]
          - paragraph [ref=e109]: 330ml can
          - heading "£1.20" [level=4] [ref=e110]
        - img "Tango Apple (no photo yet)" [ref=e111]:
          - generic [aria-hidden] [ref=e112]: 🍽️
    - generic [ref=e113]:
      - heading "DESSERTS" [level=2] [ref=e114]
      - generic [ref=e116] [cursor=pointer]:
        - generic [ref=e117]:
          - heading "2 Churros" [level=2] [ref=e118]
          - paragraph [ref=e119]: Cinnamon sugar churros
          - heading "£2.50" [level=4] [ref=e120]
        - img "2 Churros (no photo yet)" [ref=e121]:
          - generic [aria-hidden] [ref=e122]: 🍽️
    - generic [ref=e123]:
      - heading "COMBOS" [level=2] [ref=e124]
      - generic [ref=e126] [cursor=pointer]:
        - generic [ref=e127]:
          - heading "Taco Combo" [level=2] [ref=e128]
          - paragraph [ref=e129]: 2 tacos, fries and a drink
          - heading "£8.50" [level=4] [ref=e130]
        - img "Taco Combo (no photo yet)" [ref=e131]:
          - generic [aria-hidden] [ref=e132]: 🍽️
    - generic [ref=e133]:
      - heading "KIDS" [level=2] [ref=e134]
      - generic [ref=e136] [cursor=pointer]:
        - generic [ref=e137]:
          - heading "Kids Taco Meal" [level=2] [ref=e138]
          - paragraph [ref=e139]: 1 taco, small fries and a drink
          - heading "£4.50" [level=4] [ref=e140]
        - img "Kids Taco Meal (no photo yet)" [ref=e141]:
          - generic [aria-hidden] [ref=e142]: 🍽️
```

# Test source

```ts
  1   | // Shared journey helpers: the emulator's database (Admin SDK), reseeding, a signed
  2   | // Stripe webhook, and the steps a customer takes on the website.
  3   | const path = require("path");
  4   | const { expect } = require("@playwright/test");
  5   | 
  6   | const functionsModules = path.join(__dirname, "..", "functions", "node_modules");
  7   | const admin = require(path.join(functionsModules, "firebase-admin"));
  8   | const Stripe = require(path.join(functionsModules, "stripe"));
  9   | const { seedEmulators } = require("../functions/scripts/seedEmulators");
  10  | 
  11  | const PROJECT = "demo-menudock";
  12  | process.env.GCLOUD_PROJECT = PROJECT;
  13  | process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
  14  | process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
  15  | 
  16  | const PAYMENTS = `http://127.0.0.1:5001/${PROJECT}/us-central1/payments`;
  17  | // Matches the dummy secret scripts/emulators.sh gives the Functions emulator.
  18  | const WEBHOOK_SECRET = "whsec_fake_emulator";
  19  | 
  20  | const app = admin.apps.find((a) => a.name === "e2e") || admin.initializeApp({ projectId: PROJECT }, "e2e");
  21  | const db = app.firestore();
  22  | 
  23  | const site = (slug) => `http://${slug}.localhost:3000`;
  24  | const reseed = () => seedEmulators({ reset: true, app });
  25  | 
  26  | /** The newest order for a restaurant, once the checkout function has written it. */
  27  | async function latestOrder(restaurantId) {
  28  |   let order;
  29  |   await expect.poll(async () => {
  30  |     const qs = await db.collection("orders").where("restaurantId", "==", restaurantId).get();
  31  |     order = qs.docs.map((d) => d.data()).sort((a, b) => (b.createdAtTs?.toMillis() || 0) - (a.createdAtTs?.toMillis() || 0))[0];
  32  |     return Boolean(order);
  33  |   }, { message: `an order for ${restaurantId}` }).toBe(true);
  34  |   return order;
  35  | }
  36  | 
  37  | /** What Stripe would send once the customer has paid: a signed checkout.session.completed. */
  38  | async function sendPaidWebhook(sessionId, { email = "ann@example.com" } = {}) {
  39  |   const fake = (await db.doc(`fakeStripe/data/sessions/${sessionId}`).get()).data();
  40  |   if (!fake) throw new Error(`No fake Stripe session ${sessionId}`);
  41  |   const shipping = fake.amount_total - fake.amount_subtotal;
  42  |   const event = {
  43  |     id: `evt_fake_${sessionId}`,
  44  |     object: "event",
  45  |     type: "checkout.session.completed",
  46  |     data: {
  47  |       object: {
  48  |         id: sessionId, object: "checkout.session", payment_status: "paid", status: "complete",
  49  |         amount_total: fake.amount_total, amount_subtotal: fake.amount_subtotal, currency: fake.currency,
  50  |         total_details: { amount_shipping: shipping },
  51  |         metadata: fake.params.metadata, customer_details: { email, name: "Ann" },
  52  |         created: Math.floor(Date.now() / 1000),
  53  |       },
  54  |     },
  55  |   };
  56  |   const payload = JSON.stringify(event);
  57  |   const header = Stripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
  58  |   const res = await fetch(`${PAYMENTS}/checkout-webhook`, {
  59  |     method: "POST", headers: { "Content-Type": "application/json", "Stripe-Signature": header }, body: payload,
  60  |   });
  61  |   return res;
  62  | }
  63  | 
  64  | // ---- Customer steps on the website ----------------------------------------
  65  | 
  66  | async function openMenu(page, slug = "demo") {
  67  |   await page.goto(`${site(slug)}/menu`);
  68  |   await expect(page.getByRole("heading", { name: "Soft Taco" })).toBeVisible();
  69  | }
  70  | 
  71  | /**
  72  |  * Opens an item, picks options, adds it `quantity` times.
  73  |  * @param {{name: string, extras?: string[], protein?: string, quantity?: number}} item
  74  |  */
  75  | async function addItem(page, { name, extras = [], protein, quantity = 1 }) {
  76  |   await page.getByRole("heading", { name, exact: true }).first().click();
  77  |   // The item popup: everything next to its Close button.
  78  |   const details = page.getByRole("button", { name: "Close" }).locator("xpath=..");
  79  |   // Any alert ("Please select a protein") fails the journey rather than being silently dismissed.
  80  |   const alerts = [];
  81  |   const onDialog = (d) => { alerts.push(d.message()); d.dismiss(); };
  82  |   page.on("dialog", onDialog);
  83  |   for (const extra of extras) await details.locator(`input[type=checkbox][value="${extra}"]`).check();
  84  |   if (protein) await details.locator(`input[type=radio][value="${protein}"]`).check();
  85  |   for (let i = 0; i < quantity; i++) await details.getByRole("button", { name: "Add To Cart" }).click();
  86  |   page.off("dialog", onDialog);
> 87  |   expect(alerts, `alerts while adding ${name}`).toEqual([]);
      |                                                 ^ Error: alerts while adding Monster Fries
  88  |   await expect(details.getByRole("button", { name: String(quantity) })).toBeVisible();
  89  |   await page.getByRole("button", { name: "Close" }).click();
  90  | }
  91  | 
  92  | async function openCart(page) {
  93  |   await page.getByTestId("nav-cart").click();
  94  |   await expect(page.getByRole("button", { name: /Go To Checkout/ })).toBeVisible();
  95  | }
  96  | 
  97  | async function fillDetails(page, { orderType = "Collection", name = "Ann Customer", phone = "07700900123", address = "1 High Street", postCode = "E1 6AN" } = {}) {
  98  |   await page.locator(`input[name=orderType][value=${orderType}]`).first().check();
  99  |   await page.getByPlaceholder("Name").fill(name);
  100 |   await page.getByPlaceholder("Contact Number").fill(phone);
  101 |   if (orderType === "Delivery") {
  102 |     await page.getByPlaceholder("Address").fill(address);
  103 |     await page.getByPlaceholder("Post Code").fill(postCode);
  104 |   }
  105 | }
  106 | 
  107 | /** Submits the basket; resolves to the fake Stripe Checkout page's session id. */
  108 | async function goToFakeStripe(page) {
  109 |   await page.getByRole("button", { name: "Go To Checkout" }).click();
  110 |   await expect(page.getByRole("heading", { name: "Fake Stripe Checkout" })).toBeVisible();
  111 |   return (await page.getByTestId("session-id").textContent()).trim();
  112 | }
  113 | 
  114 | module.exports = {
  115 |   PAYMENTS, addItem, db, fillDetails, goToFakeStripe, latestOrder, openCart, openMenu, reseed, sendPaidWebhook, site,
  116 | };
  117 | 
```