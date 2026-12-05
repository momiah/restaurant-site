import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "styled-components";
import NotTakingOrders from "./NotTakingOrders";
import ItemDetails from "./Menu/MenuItem/ItemDetails";
import Cart from "./AddToCart/Cart";
import { CartProvider } from "./AddToCart/CartContext";
import { buildTheme } from "../restaurant/defaultTheme";
import { isTakingOrders } from "../restaurant/ordering";

let mockRestaurant;
jest.mock("../restaurant/RestaurantContext", () => ({
  useRestaurant: () => ({ restaurant: mockRestaurant, restaurantId: mockRestaurant?.id }),
}));

const paused = { id: "demo", status: "paused", contact: { phone: "020 7946 0000" }, ordering: {} };
const live = { ...paused, status: "active" };

const renderWith = (restaurant, ui) => {
  mockRestaurant = restaurant;
  return render(
    <ThemeProvider theme={buildTheme()}>
      <CartProvider>{ui}</CartProvider>
    </ThemeProvider>
  );
};

beforeEach(() => {
  localStorage.clear();
  window.alert = jest.fn();
});

test("isTakingOrders mirrors the checkout function: only 'active' (or no status) takes orders", () => {
  expect(isTakingOrders({ status: "active" })).toBe(true);
  expect(isTakingOrders({})).toBe(true);
  expect(isTakingOrders({ status: "paused" })).toBe(false);
  expect(isTakingOrders({ status: "onboarding" })).toBe(false);
});

test("a paused restaurant shows a notice up front, with its phone number", () => {
  renderWith(paused, <NotTakingOrders />);
  expect(screen.getByTestId("not-taking-orders")).toHaveTextContent("We're not taking online orders right now.");
  expect(screen.getByRole("link", { name: "020 7946 0000" })).toHaveAttribute("href", "tel:02079460000");
});

test("a live restaurant shows no notice", () => {
  renderWith(live, <NotTakingOrders />);
  expect(screen.queryByTestId("not-taking-orders")).toBeNull();
});

test("a paused restaurant's items can't be added to the basket", () => {
  renderWith(paused, <ItemDetails item={{ name: "Pepsi Max", price: 1.2, extras: [], protein: [] }} titleId="t" />);
  const button = screen.getByRole("button", { name: "Not taking orders" });
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(JSON.parse(localStorage.getItem("cartItems") || "[]")).toEqual([]);
});
