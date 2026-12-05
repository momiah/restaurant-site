/* eslint-disable */
/**
 * Load Taco Monster's original menu (all 8 categories, with extras, protein choices
 * and photos) into an EXISTING restaurant. It only writes the menu and its photos:
 * the restaurant's name, branding, status, fees and Stripe account are left alone.
 *
 * Usage (from the functions/ directory):
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json \
 *   node scripts/seedTacoMonsterMenu.js
 *
 * Options (environment variables):
 *   RESTAURANT_ID=taco-monster   which restaurant (default taco-monster)
 *   DRY_RUN=1                    show what would be written, change nothing
 *   REPLACE=1                    replace a menu that already has items
 *
 * The menu is in scripts/data/taco-monster-menu.json; the photos come from the
 * website's src/images folder and are uploaded to restaurants/{id}/menu/ in Storage.
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const MENU = require("./data/taco-monster-menu.json");
const IMAGES_DIR = path.join(__dirname, "..", "..", "src", "images");

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const contentType = (file) => (file.endsWith(".png") ? "image/png" : "image/jpeg");

/** Public download URL for a Storage file with a download token (what the apps use). */
const downloadUrl = (bucketName, filePath, token) =>
  `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(filePath)}?alt=media&token=${token}`;

/**
 * Writes the menu (and uploads its photos) for one restaurant.
 * @return {Promise<{categories: number, items: number, photos: number}>}
 */
async function seedMenu({ db, bucket, restaurantId, menu = MENU, imagesDir = IMAGES_DIR, replace = false, dryRun = false, log = console.log }) {
  const restaurantRef = db.collection("restaurants").doc(restaurantId);
  const restaurant = await restaurantRef.get();
  if (!restaurant.exists) throw new Error(`No restaurant "${restaurantId}". Add it in the admin panel first.`);

  const existing = await restaurantRef.collection("menu").get();
  const existingItems = existing.docs.reduce((n, d) => n + ((d.get("items") || []).length), 0);
  if (existingItems > 0 && !replace) {
    throw new Error(`${restaurant.get("name") || restaurantId} already has ${existingItems} menu item(s). Run again with REPLACE=1 to replace them.`);
  }

  // Upload each photo once, then point every item that uses it at the same URL.
  const urls = {};
  for (const file of new Set(menu.flatMap((c) => c.items.map((i) => i.photo).filter(Boolean)))) {
    const local = path.join(imagesDir, file);
    if (!fs.existsSync(local)) throw new Error(`Photo not found: ${local}`);
    const remote = `restaurants/${restaurantId}/menu/${file}`;
    const token = crypto.randomUUID();
    if (!dryRun) {
      await bucket.file(remote).save(fs.readFileSync(local), {
        resumable: false,
        metadata: { contentType: contentType(file), cacheControl: "public, max-age=31536000", metadata: { firebaseStorageDownloadTokens: token } },
      });
    }
    urls[file] = downloadUrl(bucket.name, remote, token);
    log(`${dryRun ? "would upload" : "✓ uploaded"} ${remote}`);
  }

  const categories = menu.map((cat, idx) => ({
    id: slug(cat.category),
    data: {
      category: cat.category,
      order: idx + 1,
      items: cat.items.map(({ photo, ...item }) => ({ ...item, imageUrl: photo ? urls[photo] : "", available: true })),
    },
  }));

  if (!dryRun) {
    const batch = db.batch();
    const keep = new Set(categories.map((c) => c.id));
    existing.docs.filter((d) => !keep.has(d.id)).forEach((d) => batch.delete(d.ref));
    categories.forEach((c) => batch.set(restaurantRef.collection("menu").doc(c.id), c.data));
    await batch.commit();
  }
  const items = categories.reduce((n, c) => n + c.data.items.length, 0);
  for (const c of categories) log(`${dryRun ? "would write" : "✓"} ${c.data.category}: ${c.data.items.map((i) => `${i.name} £${i.price.toFixed(2)}`).join(", ")}`);
  return { categories: categories.length, items, photos: Object.keys(urls).length };
}

module.exports = { seedMenu, MENU };

if (require.main === module) {
  const admin = require("firebase-admin");
  const projectId = process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT ||
    (process.env.GOOGLE_APPLICATION_CREDENTIALS && JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8")).project_id);
  admin.initializeApp({ storageBucket: process.env.STORAGE_BUCKET || `${projectId}.firebasestorage.app` });
  const restaurantId = process.env.RESTAURANT_ID || "taco-monster";
  seedMenu({
    db: admin.firestore(),
    bucket: admin.storage().bucket(),
    restaurantId,
    replace: process.env.REPLACE === "1",
    dryRun: process.env.DRY_RUN === "1",
  })
    .then(({ categories, items, photos }) => {
      console.log(`${process.env.DRY_RUN === "1" ? "Dry run: nothing changed." : "Done."} ${categories} categories, ${items} items, ${photos} photos for ${restaurantId}.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error(`✗ ${err.message}`);
      process.exit(1);
    });
}
