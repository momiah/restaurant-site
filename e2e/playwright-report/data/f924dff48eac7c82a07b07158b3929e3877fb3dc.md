# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: collection.spec.js >> collection order: menu → basket → checkout → paid → live progress
- Location: tests/collection.spec.js:9:1

# Error details

```
Error: alerts while adding Pepsi Max

expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 3

- Array []
+ Array [
+   "Please select a protein",
+ ]
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - navigation [ref=e4]:
    - link "MenuDock Demo Kitchen" [ref=e5] [cursor=pointer]:
      - /url: /
    - generic [ref=e6] [cursor=pointer]: "1"
  - generic [ref=e10]:
    - generic [ref=e11]:
      - generic [ref=e12] [cursor=pointer]: TACOS
      - generic [ref=e13] [cursor=pointer]: BURRITOS
      - generic [ref=e14] [cursor=pointer]: FRIES
      - generic [ref=e15] [cursor=pointer]: GRILLERS
      - generic [ref=e16] [cursor=pointer]: DRINKS
      - generic [ref=e17] [cursor=pointer]: DESSERTS
      - generic [ref=e18] [cursor=pointer]: COMBOS
      - generic [ref=e19] [cursor=pointer]: KIDS
    - generic [ref=e20]:
      - heading "TACOS" [level=2] [ref=e21]
      - generic [ref=e23] [cursor=pointer]:
        - generic [ref=e24]:
          - heading "Soft Taco" [level=2] [ref=e25]
          - paragraph [ref=e26]: Snack sized wrap filled with protein, lettuce and cheese
          - heading "£2.15" [level=4] [ref=e27]
        - img "Soft Taco (no photo yet)" [ref=e28]:
          - generic [aria-hidden] [ref=e29]: 🍽️
      - generic [ref=e31] [cursor=pointer]:
        - generic [ref=e32]:
          - heading "Crunchy Taco" [level=2] [ref=e33]
          - paragraph [ref=e34]: Crunchy shell filled with protein, lettuce and cheese
          - heading "£2.15" [level=4] [ref=e35]
        - img "Crunchy Taco (no photo yet)" [ref=e36]:
          - generic [aria-hidden] [ref=e37]: 🍽️
    - generic [ref=e38]:
      - heading "BURRITOS" [level=2] [ref=e39]
      - generic [ref=e41] [cursor=pointer]:
        - generic [ref=e42]:
          - heading "Classic Burrito" [level=2] [ref=e43]
          - paragraph [ref=e44]: Large tortilla with rice, beans, protein and cheese
          - heading "£6.50" [level=4] [ref=e45]
        - img "Classic Burrito (no photo yet)" [ref=e46]:
          - generic [aria-hidden] [ref=e47]: 🍽️
    - generic [ref=e48]:
      - heading "FRIES" [level=2] [ref=e49]
      - generic [ref=e51] [cursor=pointer]:
        - generic [ref=e52]:
          - heading "Monster Fries" [level=2] [ref=e53]
          - paragraph [ref=e54]: Loaded fries with cheese sauce
          - heading "£4.00" [level=4] [ref=e55]
        - img "Monster Fries (no photo yet)" [ref=e56]:
          - generic [aria-hidden] [ref=e57]: 🍽️
      - generic [ref=e59] [cursor=pointer]:
        - generic [ref=e60]:
          - heading "Seasoned Fries" [level=2] [ref=e61]
          - paragraph [ref=e62]: Crispy seasoned fries
          - heading "£2.50" [level=4] [ref=e63]
        - img "Seasoned Fries (no photo yet)" [ref=e64]:
          - generic [aria-hidden] [ref=e65]: 🍽️
    - generic [ref=e66]:
      - heading "GRILLERS" [level=2] [ref=e67]
      - generic [ref=e69] [cursor=pointer]:
        - generic [ref=e70]:
          - heading "Griller Combo" [level=2] [ref=e71]
          - paragraph [ref=e72]: Grilled wrap with sides
          - heading "£7.00" [level=4] [ref=e73]
        - img "Griller Combo (no photo yet)" [ref=e74]:
          - generic [aria-hidden] [ref=e75]: 🍽️
    - generic [ref=e76]:
      - heading "DRINKS" [level=2] [ref=e77]
      - generic [ref=e79] [cursor=pointer]:
        - generic [ref=e80]:
          - heading "Pepsi Max" [level=2] [ref=e81]
          - paragraph [ref=e82]: 330ml can
          - heading "£1.20" [level=4] [ref=e83]
        - img "Pepsi Max (no photo yet)" [ref=e84]:
          - generic [aria-hidden] [ref=e85]: 🍽️
      - generic [ref=e87] [cursor=pointer]:
        - generic [ref=e88]:
          - heading "Tango Apple" [level=2] [ref=e89]
          - paragraph [ref=e90]: 330ml can
          - heading "£1.20" [level=4] [ref=e91]
        - img "Tango Apple (no photo yet)" [ref=e92]:
          - generic [aria-hidden] [ref=e93]: 🍽️
      - generic [ref=e95]:
        - button "Close" [ref=e96] [cursor=pointer]
        - generic [ref=e100]:
          - img "Pepsi Max (no photo yet)" [ref=e101]:
            - generic [aria-hidden] [ref=e102]: 🍽️
          - generic [ref=e103]:
            - heading "Pepsi Max" [level=2] [ref=e104]
            - paragraph [ref=e105]: 330ml can
            - heading "£1.20" [level=3] [ref=e106]
            - generic [ref=e107]:
              - button "Add To Cart" [active] [ref=e108]
              - button "0" [ref=e109] [cursor=pointer]
    - generic [ref=e114]:
      - heading "DESSERTS" [level=2] [ref=e115]
      - generic [ref=e117] [cursor=pointer]:
        - generic [ref=e118]:
          - heading "2 Churros" [level=2] [ref=e119]
          - paragraph [ref=e120]: Cinnamon sugar churros
          - heading "£2.50" [level=4] [ref=e121]
        - img "2 Churros (no photo yet)" [ref=e122]:
          - generic [aria-hidden] [ref=e123]: 🍽️
    - generic [ref=e124]:
      - heading "COMBOS" [level=2] [ref=e125]
      - generic [ref=e127] [cursor=pointer]:
        - generic [ref=e128]:
          - heading "Taco Combo" [level=2] [ref=e129]
          - paragraph [ref=e130]: 2 tacos, fries and a drink
          - heading "£8.50" [level=4] [ref=e131]
        - img "Taco Combo (no photo yet)" [ref=e132]:
          - generic [aria-hidden] [ref=e133]: 🍽️
    - generic [ref=e134]:
      - heading "KIDS" [level=2] [ref=e135]
      - generic [ref=e137] [cursor=pointer]:
        - generic [ref=e138]:
          - heading "Kids Taco Meal" [level=2] [ref=e139]
          - paragraph [ref=e140]: 1 taco, small fries and a drink
          - heading "£4.50" [level=4] [ref=e141]
        - img "Kids Taco Meal (no photo yet)" [ref=e142]:
          - generic [aria-hidden] [ref=e143]: 🍽️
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
      |                                                 ^ Error: alerts while adding Pepsi Max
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