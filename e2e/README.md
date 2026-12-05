# Website journeys (Playwright)

Real-browser customer journeys against the Firebase emulators (`demo-menudock`) and the
fake Stripe. Nothing here can reach production or real Stripe.

## Run them

1. Install once:
   - `npm ci`
   - `npm --prefix functions ci`
   - `npm --prefix e2e ci`
   - `npx --prefix e2e playwright install chromium` (skip this if Chromium is already installed)
2. Run everything (builds the site, starts seeded emulators, runs the tests):
   `npm run e2e` (the same command CI runs)
3. Open the report: `npx --prefix e2e playwright show-report e2e/playwright-report`

Each restaurant's site is `http://<slug>.localhost:3000`; the website picks the
restaurant from the hostname. The emulators are reseeded before every test.

## What's covered

| File | Journeys |
|---|---|
| `collection.spec.js` | Menu → extras/proteins → basket → checkout → signed webhook → paid, numbered #1001, placed → owner moves it to completed while the order page updates live. Beef/Chicken stay separate lines. Forged and repeated webhooks. |
| `delivery.spec.js` | Fee under the threshold, free from it, threshold 0 = always free, delivery minimum order (and none for collection), outside-area postcode (website and server), location blocked. |
| `fees.spec.js` | `fees` on the pending order and Stripe's application fee: standard 5% and "Stripe costs only", collection and delivery. |
| `availability.spec.js` | Paused restaurant: notice up front, Add To Cart and checkout disabled, server refuses too; Go live re-opens ordering; unknown restaurant shows "isn't available". |
| `owner-delivery-settings.spec.js` | The owner (signed in, so security rules apply) changes the delivery fee, threshold and delivery on/off; the next website checkout follows. Owners can't change other restaurants or fees. |
| `admin-functions.spec.js` | Server side of the admin console: Create Stripe account → link (right/wrong token) → Check Stripe → ready; Create login (temporary password once); non-admins refused. |
