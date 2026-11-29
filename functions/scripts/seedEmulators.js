/* eslint-disable */
/**
 * Seeds the LOCAL Firebase emulators with demo restaurants and logins, for local
 * development and the journey tests. Refuses to run against anything but emulators on
 * a demo-* project, so it can never touch menudock-platform.
 *
 * Creates:
 *   restaurants/demo             "MenuDock Demo Kitchen": menu with extras and proteins,
 *                                delivery (fee £2.50, free from £20, minimum £5, E1/E2
 *                                postcodes), a (fake) Stripe account, MenuDock fee 5%
 *   restaurants/demo-stripe-only the same, on "Stripe costs only" (MenuDock fee 0%)
 *   restaurants/demo-paused      the same, paused (not taking orders)
 *   admin@menudock.test          MenuDock admin (custom claim admin: true)
 *   owner@demo.test              owner of restaurants/demo (owners/{uid})
 *
 * Usage (the emulators must be running; scripts/emulators.sh does both):
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
 *   GCLOUD_PROJECT=demo-menudock node functions/scripts/seedEmulators.js
 *
 * Safe to re-run. From code: require("./seedEmulators").seedEmulators({ reset: true }).
 */
const path = require("path");
const admin = require(path.join(__dirname, "..", "node_modules", "firebase-admin"));
const demo = require("./seedDemoRestaurant");

const PROJECT = process.env.GCLOUD_PROJECT || "demo-menudock";

const ADMIN = { email: "admin@menudock.test", password: "admin-password-123", displayName: "MenuDock Admin" };
const OWNER = { email: "owner@demo.test", password: "owner-password-123", displayName: "Demo Kitchen owner" };

function assertEmulators() {
  if (!PROJECT.startsWith("demo-")) throw new Error(`Refusing to seed project "${PROJECT}": only demo-* projects.`);
  for (const v of ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"]) {
    if (!process.env[v]) throw new Error(`${v} is not set: refusing to seed anything but the emulators.`);
  }
}

// What the journeys rely on. Change these and the tests' expectations together.
const DELIVERY = {
  deliveryFee: 2.5,
  freeDeliveryThreshold: 20,
  minOrder: 5,
  allowedPostcodePrefixes: ["E1", "E2"],
  deliveryRadiusMiles: 1000,
};

function restaurantDoc(slug, overrides = {}) {
  return {
    ...demo.restaurant,
    slug,
    status: "active",
    ordering: { ...demo.restaurant.ordering, ...DELIVERY },
    payments: { provider: "stripe-connect", stripeAccountId: `acct_fake_${slug.replace(/-/g, "_")}`, stripeLivemode: false, shippingRateId: "" },
    billing: { platformFeePercent: 5 },
    ...overrides,
  };
}

const RESTAURANTS = {
  demo: restaurantDoc("demo"),
  "demo-stripe-only": restaurantDoc("demo-stripe-only", { name: "Stripe Costs Only Kitchen", billing: { platformFeePercent: 0 } }),
  "demo-paused": restaurantDoc("demo-paused", { name: "Paused Kitchen", status: "paused" }),
};

async function upsertUser(auth, { email, password, displayName }, claims) {
  let user;
  try {
    user = await auth.getUserByEmail(email);
    await auth.updateUser(user.uid, { password, displayName, emailVerified: true });
  } catch (err) {
    if (err.code !== "auth/user-not-found") throw err;
    user = await auth.createUser({ email, password, displayName, emailVerified: true });
  }
  if (claims) await auth.setCustomUserClaims(user.uid, claims);
  return user;
}

async function seedEmulators({ reset = false, app } = {}) {
  assertEmulators();
  const ownApp = !app;
  app = app || admin.initializeApp({ projectId: PROJECT }, `seed-${Date.now()}`);
  const db = app.firestore();
  const auth = app.auth();
  try {
    if (reset) {
      for (const c of ["orders", "restaurants", "owners", "stripeOnboarding", "fakeStripe", "leads", "domains"]) {
        await db.recursiveDelete(db.collection(c));
      }
    }
    for (const [id, data] of Object.entries(RESTAURANTS)) {
      const ref = db.collection("restaurants").doc(id);
      await ref.set(data);
      const batch = db.batch();
      for (const category of demo.menu) {
        batch.set(ref.collection("menu").doc(category.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")), category);
      }
      await batch.commit();
    }
    const adminUser = await upsertUser(auth, ADMIN, { admin: true });
    const owner = await upsertUser(auth, OWNER, null);
    await db.collection("owners").doc(owner.uid).set({ restaurantId: "demo", role: "owner", email: OWNER.email });
    return { adminUid: adminUser.uid, ownerUid: owner.uid, restaurants: Object.keys(RESTAURANTS) };
  } finally {
    if (ownApp) await app.delete();
  }
}

module.exports = { ADMIN, OWNER, DELIVERY, RESTAURANTS, seedEmulators };

if (require.main === module) {
  seedEmulators({ reset: process.argv.includes("--reset") })
    .then((r) => {
      console.log(`Seeded ${PROJECT} emulators: restaurants ${r.restaurants.join(", ")}`);
      console.log(`  admin  ${ADMIN.email} / ${ADMIN.password}`);
      console.log(`  owner  ${OWNER.email} / ${OWNER.password} (restaurant "demo")`);
      process.exit(0);
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
