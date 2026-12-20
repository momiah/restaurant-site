/* eslint-disable max-len */
// Loyalty app: a customer deletes their own account (App Store guideline 5.1.1(v) and
// Google Play's account-deletion policy both require this to be possible in the app).
//
// What goes:
//  - their profile at restaurants/{restaurantId}/customers/{uid}, with its pointsHistory;
//  - points waiting for their email at that restaurant (unclaimedPoints);
//  - their name, phone, address and notes on their orders (see below);
//  - their Firebase Auth login, unless they're still a member of another MenuDock
//    restaurant's app (one login is shared across all restaurants' apps on the platform).
//
// What stays: orders themselves, without personal details. They're the restaurant's
// sales records (and the kitchen's tickets), and nobody deletes orders (docs/ORDER_STATUS.md).
// Stripe keeps its own payment records under its own obligations.
const {FieldValue} = require("firebase-admin/firestore");

/** A problem to show the customer, with its HttpsError code. */
class AccountError extends Error {
  /**
   * @param {string} code An HttpsError code.
   * @param {string} message Shown to the customer.
   */
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// Order fields that identify the customer.
const PERSONAL_ORDER_FIELDS = ["name", "contactNumber", "address", "postCode", "notes", "customerUid", "appReturnUrl", "customerEmail", "email"];

// A paid order the kitchen is still working on needs the name and phone number.
const inProgress = (order) => order.payment_status === "paid" && ["placed", "preparing", "ready"].includes(order.status);

const normaliseEmail = (email) => (typeof email === "string" ? email.trim().toLowerCase() : "");

/**
 * Restaurants (other than this one) where this uid still has a loyalty profile.
 * @param {Object} db Firestore (Admin SDK).
 * @param {string} uid Customer uid.
 * @param {string} restaurantId The restaurant being left.
 * @return {Promise<string[]>} Restaurant ids.
 */
async function otherMemberships(db, uid, restaurantId) {
  const restaurants = await db.collection("restaurants").listDocuments();
  const others = restaurants.filter((r) => r.id !== restaurantId);
  const profiles = await Promise.all(others.map((r) => r.collection("customers").doc(uid).get()));
  return profiles.filter((p) => p.exists).map((p) => p.ref.parent.parent.id);
}

/**
 * Deletes a loyalty customer's account at one restaurant (see the top of this file).
 * @param {Object} db Firestore (Admin SDK).
 * @param {Object} auth Firebase Auth (Admin SDK).
 * @param {{uid: string, restaurantId: string}} who The signed-in customer and their app's restaurant.
 * @return {Promise<{ordersAnonymised: number, loginDeleted: boolean}>} What happened.
 */
async function deleteCustomerAccount(db, auth, {uid, restaurantId}) {
  if (!uid) throw new AccountError("unauthenticated", "Please sign in again.");
  if (!restaurantId || typeof restaurantId !== "string") throw new AccountError("invalid-argument", "Missing restaurant.");

  // Restaurant owners and MenuDock staff manage their logins elsewhere.
  if ((await db.collection("owners").doc(uid).get()).exists) {
    throw new AccountError("failed-precondition", "This login is also used for a restaurant dashboard. Please contact MenuDock to remove it.");
  }
  let user = null;
  try {
    user = await auth.getUser(uid);
  } catch (err) {
    if (err.code !== "auth/user-not-found") throw err;
  }
  if (user && user.customClaims && user.customClaims.admin) {
    throw new AccountError("failed-precondition", "MenuDock admin logins can't be deleted from the app.");
  }

  const orders = await db.collection("orders").where("customerUid", "==", uid).get();
  if (orders.docs.some((d) => inProgress(d.data()))) {
    throw new AccountError("failed-precondition", "You have an order in progress. You can delete your account once it's been collected.");
  }

  // Orders: keep the sale, drop who it was.
  const strip = Object.fromEntries(PERSONAL_ORDER_FIELDS.map((f) => [f, FieldValue.delete()]));
  for (let i = 0; i < orders.docs.length; i += 400) {
    const batch = db.batch();
    orders.docs.slice(i, i + 400).forEach((d) => batch.update(d.ref, {...strip, customerDeleted: true}));
    await batch.commit();
  }

  const restaurantRef = db.collection("restaurants").doc(restaurantId);
  const email = normaliseEmail(user && user.email);
  if (email) {
    const held = await restaurantRef.collection("unclaimedPoints").where("email", "==", email).get();
    await Promise.all(held.docs.map((d) => d.ref.delete()));
  }
  await db.recursiveDelete(restaurantRef.collection("customers").doc(uid));

  // The login is shared by every MenuDock restaurant's app: only remove it once no
  // other restaurant's app uses it.
  const others = await otherMemberships(db, uid, restaurantId);
  let loginDeleted = false;
  if (user && others.length === 0) {
    await auth.deleteUser(uid);
    loginDeleted = true;
  }
  return {ordersAnonymised: orders.size, loginDeleted};
}

module.exports = {deleteCustomerAccount, AccountError, PERSONAL_ORDER_FIELDS};
