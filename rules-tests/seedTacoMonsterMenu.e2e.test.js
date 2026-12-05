// The Taco Monster menu loader against the Firestore emulator, with a fake Storage bucket:
// it writes only the menu, keeps the restaurant record, and won't overwrite a menu by accident.
const path = require("path");
const admin = require(path.join(__dirname, "..", "functions", "node_modules", "firebase-admin"));
const { seedMenu, MENU } = require("../functions/scripts/seedTacoMonsterMenu");
const { priceCart } = require("../functions/pricing");

let app, db, bucket, saved;
const quiet = () => {};

beforeAll(() => {
  app = admin.initializeApp({ projectId: "demo-menudock" }, "seed-menu");
  db = app.firestore();
});
afterAll(() => app.delete());

beforeEach(async () => {
  await db.recursiveDelete(db.collection("restaurants"));
  await db.doc("restaurants/taco-monster").set({ name: "Taco Monster", status: "pending", billing: { platformFeePercent: 0 }, payments: { stripeAccountId: "acct_keep" } });
  saved = {};
  bucket = { name: "demo-bucket", file: (p) => ({ save: async (buf, opts) => { saved[p] = { bytes: buf.length, opts }; } }) };
});

it("loads all 8 categories with photos, and leaves the restaurant record alone", async () => {
  const res = await seedMenu({ db, bucket, restaurantId: "taco-monster", log: quiet });
  expect(res).toEqual({ categories: 8, items: 18, photos: 15 });

  const menu = (await db.collection("restaurants/taco-monster/menu").orderBy("order").get()).docs.map((d) => d.data());
  expect(menu.map((c) => c.category)).toEqual(["Tacos", "Burritos", "Fries", "Grillers", "Drinks", "Desserts", "Combos", "Kids"]);
  const softTaco = menu[0].items[0];
  expect(softTaco).toMatchObject({ name: "Soft Taco", price: 2.15, available: true, extras: expect.arrayContaining([{ type: "Sour Cream", price: 0.4 }]) });
  expect(softTaco.imageUrl).toMatch(/^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/demo-bucket\/o\/restaurants%2Ftaco-monster%2Fmenu%2Fsoft-taco\.jpg\?alt=media&token=/);
  expect(saved["restaurants/taco-monster/menu/soft-taco.jpg"].bytes).toBeGreaterThan(1000);

  const r = (await db.doc("restaurants/taco-monster").get()).data();
  expect(r).toEqual({ name: "Taco Monster", status: "pending", billing: { platformFeePercent: 0 }, payments: { stripeAccountId: "acct_keep" } });
});

it("checkout can price every item on the loaded menu, with its choices", async () => {
  await seedMenu({ db, bucket, restaurantId: "taco-monster", log: quiet });
  const menu = (await db.collection("restaurants/taco-monster/menu").get()).docs.map((d) => d.data());
  const basket = menu.flatMap((c) => c.items).map((i) => ({
    name: i.name, quantity: 1,
    extras: i.extras.slice(0, 1).map((e) => e.type),
    protein: i.protein[0] && i.protein[0].type,
    secondProtein: i.secondProtein && i.secondProtein[0].type,
    thirdProtein: i.thirdProtein && i.thirdProtein[0].type,
  }));
  expect(priceCart(menu, basket).lines).toHaveLength(18);
});

it("won't replace a menu that already has items unless asked", async () => {
  await db.doc("restaurants/taco-monster/menu/specials").set({ category: "Specials", order: 1, items: [{ name: "Owner's special", price: 9 }] });
  await expect(seedMenu({ db, bucket, restaurantId: "taco-monster", log: quiet })).rejects.toThrow(/already has 1 menu item/);

  await seedMenu({ db, bucket, restaurantId: "taco-monster", replace: true, log: quiet });
  expect((await db.doc("restaurants/taco-monster/menu/specials").get()).exists).toBe(false);
});

it("a dry run changes nothing", async () => {
  const res = await seedMenu({ db, bucket, restaurantId: "taco-monster", dryRun: true, log: quiet });
  expect(res.items).toBe(18);
  expect(saved).toEqual({});
  expect((await db.collection("restaurants/taco-monster/menu").get()).size).toBe(0);
});

it("refuses a restaurant that doesn't exist", async () => {
  await expect(seedMenu({ db, bucket, restaurantId: "nope", log: quiet })).rejects.toThrow(/No restaurant "nope"/);
  expect(MENU).toHaveLength(8);
});
