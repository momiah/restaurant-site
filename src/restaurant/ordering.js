// Whether a restaurant is taking online orders right now. MenuDock's admin console sets
// restaurants/{id}.status ("active" when live, "paused" otherwise); the checkout
// function refuses any status other than "active", so the website mirrors that rule to
// tell customers up front instead of at the end of checkout.
export function isTakingOrders(restaurant) {
  const status = restaurant?.status;
  return !status || status === "active";
}
