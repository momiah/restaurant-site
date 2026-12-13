import { fireEvent, render, screen, within } from "@testing-library/react";
import { ThemeProvider } from "styled-components";
import ItemDetails from "./ItemDetails";
import { CartProvider, useCart } from "../../AddToCart/CartContext";
import { buildTheme } from "../../../restaurant/defaultTheme";

jest.mock("../../../restaurant/RestaurantContext", () => ({
  useRestaurant: () => ({ restaurant: { status: "active" } }),
}));

const softTaco = {
  name: "Soft Taco", price: 2.15, description: "Snack sized wrap",
  extras: [{ type: "Sour Cream", price: 0.4 }, { type: "Crispy Onions", price: 0.4 }, { type: "Double protein", price: 1 }],
  protein: [{ type: "Chicken", price: null }, { type: "Beef", price: null }, { type: "Spicy Bean", price: null }],
};

let basket;
const Basket = () => {
  basket = useCart().cartItems;
  return null;
};

// The sheet as the menu uses it: it closes after adding, and opens fresh next time.
function Harness({ item }) {
  const [open, setOpen] = require("react").useState(1);
  return (
    <>
      <button type="button" onClick={() => setOpen((n) => n + 1)}>Open {item.name}</button>
      {open > 0 && <ItemDetails key={open} item={item} titleId="t" onAdded={() => setOpen(0)} />}
    </>
  );
}
const renderSheet = (item) =>
  render(
    <ThemeProvider theme={buildTheme()}>
      <CartProvider>
        <Harness item={item} />
        <Basket />
      </CartProvider>
    </ThemeProvider>
  );
const reopen = () => fireEvent.click(screen.getByText(/^Open /));
const addButton = () => screen.getByRole("button", { name: /Add \d+ to basket/ });

beforeEach(() => {
  localStorage.clear();
  window.alert = jest.fn();
});

test("the customer's steps: 2 Chicken then 2 Beef, same extras, become two lines", () => {
  renderSheet(softTaco);
  fireEvent.click(screen.getByRole("checkbox", { name: /^Sour Cream/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /^Crispy Onions/ }));
  fireEvent.click(screen.getByRole("radio", { name: /^Chicken/ }));
  fireEvent.click(screen.getByRole("button", { name: "One more" }));
  expect(addButton()).toHaveTextContent("Add 2 to basket£5.90");
  fireEvent.click(addButton());

  reopen();
  // A fresh sheet: nothing carried over from the last one.
  expect(screen.getByRole("radio", { name: /^Chicken/ })).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: /^Sour Cream/ })).not.toBeChecked();
  fireEvent.click(screen.getByRole("checkbox", { name: /^Crispy Onions/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /^Sour Cream/ }));
  fireEvent.click(screen.getByRole("radio", { name: /^Beef/ }));
  fireEvent.click(screen.getByRole("button", { name: "One more" }));
  fireEvent.click(addButton());

  expect(basket).toEqual([
    expect.objectContaining({ name: "Soft Taco", protein: "Chicken", quantity: 2, price: 2.95 }),
    expect.objectContaining({ name: "Soft Taco", protein: "Beef", quantity: 2, price: 2.95 }),
  ]);
  expect(basket[1].extras.map((e) => e.type)).toEqual(["Sour Cream", "Crispy Onions"]);
  expect(window.alert).not.toHaveBeenCalled();
});

test("a missing protein is pointed out in the sheet, with no pop-up and nothing added", () => {
  renderSheet(softTaco);
  const proteinGroup = screen.getByRole("radiogroup", { name: "Choose your protein" });
  expect(within(proteinGroup).getByText("Required")).toBeInTheDocument();
  expect(within(proteinGroup).getByText("Choose 1")).toBeInTheDocument();
  expect(within(screen.getByRole("group", { name: "Extras" })).getByText("Optional")).toBeInTheDocument();

  fireEvent.click(addButton());
  expect(screen.getByRole("alert")).toHaveTextContent("Please choose one to continue.");
  expect(window.alert).not.toHaveBeenCalled();
  expect(basket).toEqual([]);

  fireEvent.click(screen.getByRole("radio", { name: /^Beef/ }));
  expect(within(proteinGroup).getByText("✓ Chosen")).toBeInTheDocument();
  fireEvent.click(addButton());
  expect(basket).toEqual([expect.objectContaining({ protein: "Beef", quantity: 1, price: 2.15 })]);
});

test("items with no choices (drinks, fries) add straight away", () => {
  renderSheet({ name: "Pepsi Max", price: 2.99, extras: [], protein: [], secondProtein: [], thirdProtein: [] });
  expect(screen.queryByRole("radiogroup")).toBeNull();
  fireEvent.click(addButton());
  reopen();
  fireEvent.click(addButton());
  expect(basket).toEqual([expect.objectContaining({ name: "Pepsi Max", quantity: 2 })]);
});

test("the quantity stays between 1 and 50", () => {
  renderSheet({ name: "Pepsi Max", price: 1, extras: [], protein: [] });
  expect(screen.getByRole("button", { name: "One fewer" })).toBeDisabled();
  for (let i = 0; i < 60; i++) fireEvent.click(screen.getByRole("button", { name: "One more" }));
  expect(screen.getByTestId("item-quantity")).toHaveTextContent("50");
  expect(screen.getByRole("button", { name: "One more" })).toBeDisabled();
});
