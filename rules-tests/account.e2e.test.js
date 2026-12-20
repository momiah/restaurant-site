// End-to-end: deleting a loyalty customer's account (functions/account.js) against
// the Auth + Firestore emulators.
const path = require("path");
const admin = require(path.join(__dirname, "..", "functions", "node_modules", "firebase-admin"));
const { deleteCustomerAccount } = require("../functions/account");

const TACO = "taco-monster";
const OTHER = "other-restaurant";
let app, db, auth;

beforeAll(() => {
  app = admin.initializeApp({ projectId: "demo-menudock" }, "account");
  db = app.firestore();
  auth = app.auth();
});
afterAll(() => app.delete());

beforeEach(async () => {
  await db.recursiveDelete(db.collection("orders"));
  await db.recursiveDelete(db.collection("restaurants"));
  await db.recursiveDelete(db.collection("owners"));
  const { users } = await auth.listUsers();
  await Promise.all(users.map((u) => auth.deleteUser(u.uid)));
  await db.doc(`restaurants/${TACO}`).set({ name: "Taco Monster" });
  await db.doc(`restaurants/${OTHER}`).set({ name: "Other" });
});

const member = async (email, restaurants = [TACO]) => {
  const u = await auth.createUser({ email, emailVerified: true });
  for (const r of restaurants) {
    await db.doc(`restaurants/${r}/customers/${u.uid}`).set({ email, name: "Ann", points: 40, lifetimePoints: 40 });
    await db.doc(`restaurants/${r}/customers/${u.uid}/pointsHistory/cs_1`).set({ points: 40 });
  }
  return u.uid;
};
const order = (id, data) =>
  db.doc(`orders/${id}`).set({
    restaurantId: TACO, payment_status: "paid", status: "completed", total: 12.5, orderNumber: 1001,
    name: "Ann", contactNumber: "07000000000", address: "", postCode: "", notes: "no onions", ...data,
  });
const exists = async (p) => (await db.doc(p).get()).exists;
const userExists = (uid) => auth.getUser(uid).then(() => true, () => false);

it("deletes the profile, points history, held points and login, and anonymises orders", async () => {
  const uid = await member("ann@example.com");
  await order("cs_1", { customerUid: uid, appReturnUrl: "menudock-taco-monster://checkout" });
  await order("cs_other", { customerUid: "someone-else" });
  await db.doc(`restaurants/${TACO}/unclaimedPoints/cs_9`).set({ email: "ann@example.com", points: 5 });
  await db.doc(`restaurants/${TACO}/unclaimedPoints/cs_8`).set({ email: "bob@example.com", points: 5 });

  const res = await deleteCustomerAccount(db, auth, { uid, restaurantId: TACO });

  expect(res).toEqual({ ordersAnonymised: 1, loginDeleted: true });
  expect(await exists(`restaurants/${TACO}/customers/${uid}`)).toBe(false);
  expect(await exists(`restaurants/${TACO}/customers/${uid}/pointsHistory/cs_1`)).toBe(false);
  expect(await exists(`restaurants/${TACO}/unclaimedPoints/cs_9`)).toBe(false);
  expect(await exists(`restaurants/${TACO}/unclaimedPoints/cs_8`)).toBe(true);
  expect(await userExists(uid)).toBe(false);

  const kept = (await db.doc("orders/cs_1").get()).data();
  expect(kept).toMatchObject({ restaurantId: TACO, total: 12.5, orderNumber: 1001, payment_status: "paid", customerDeleted: true });
  for (const f of ["name", "contactNumber", "notes", "customerUid", "appReturnUrl"]) expect(kept).not.toHaveProperty(f);
  expect((await db.doc("orders/cs_other").get()).data()).toMatchObject({ name: "Ann", customerUid: "someone-else" });
});

it("keeps the shared login while another restaurant's app still uses it", async () => {
  const uid = await member("ann@example.com", [TACO, OTHER]);
  const res = await deleteCustomerAccount(db, auth, { uid, restaurantId: TACO });
  expect(res.loginDeleted).toBe(false);
  expect(await userExists(uid)).toBe(true);
  expect(await exists(`restaurants/${TACO}/customers/${uid}`)).toBe(false);
  expect(await exists(`restaurants/${OTHER}/customers/${uid}`)).toBe(true);
});

it("waits until an order in progress has been collected", async () => {
  const uid = await member("ann@example.com");
  await order("cs_1", { customerUid: uid, status: "preparing" });
  await expect(deleteCustomerAccount(db, auth, { uid, restaurantId: TACO })).rejects.toMatchObject({ code: "failed-precondition" });
  expect(await exists(`restaurants/${TACO}/customers/${uid}`)).toBe(true);
  expect((await db.doc("orders/cs_1").get()).data().name).toBe("Ann");
});

it("never deletes a restaurant owner's or admin's login", async () => {
  const owner = await member("owner@example.com");
  await db.doc(`owners/${owner}`).set({ restaurantId: TACO });
  await expect(deleteCustomerAccount(db, auth, { uid: owner, restaurantId: TACO })).rejects.toMatchObject({ code: "failed-precondition" });

  const adminUid = await member("staff@menudock.io");
  await auth.setCustomUserClaims(adminUid, { admin: true });
  await expect(deleteCustomerAccount(db, auth, { uid: adminUid, restaurantId: TACO })).rejects.toMatchObject({ code: "failed-precondition" });
  expect(await userExists(owner)).toBe(true);
  expect(await userExists(adminUid)).toBe(true);
});

it("needs a restaurant", async () => {
  const uid = await member("ann@example.com");
  await expect(deleteCustomerAccount(db, auth, { uid, restaurantId: "" })).rejects.toMatchObject({ code: "invalid-argument" });
});
