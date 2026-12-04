import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "styled-components";
import Cart from "./Cart";
import { buildTheme } from "../../restaurant/defaultTheme";

jest.mock("./CartContext", () => ({
  useCart: () => ({
    cartItems: [{ name: "Pepsi Max", price: 1.2, quantity: 1, extras: [] }],
    isCartOpen: true,
    toggleCart: jest.fn(),
    increaseQuantity: jest.fn(),
    decreaseQuantity: jest.fn(),
  }),
}));
jest.mock("../../restaurant/RestaurantContext", () => ({
  useRestaurant: () => ({ restaurantId: "demo", restaurant: { status: "paused", ordering: {} } }),
}));

test("a paused restaurant's basket can't go to checkout", () => {
  global.fetch = jest.fn();
  render(
    <ThemeProvider theme={buildTheme()}>
      <Cart />
    </ThemeProvider>
  );
  const button = screen.getAllByRole("button", { name: "Not taking orders right now" })[0];
  expect(button).toBeDisabled();
  fireEvent.change(screen.getAllByPlaceholderText("Contact Number")[0], { target: { name: "contactNumber", value: "07700900123" } });
  fireEvent.click(button);
  expect(global.fetch).not.toHaveBeenCalled();
});
