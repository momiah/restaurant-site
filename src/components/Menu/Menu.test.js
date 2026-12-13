import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "styled-components";
import Menu from "./Menu";
import { buildTheme } from "../../restaurant/defaultTheme";

jest.mock("../../restaurant/RestaurantContext", () => ({
  useRestaurant: () => ({ restaurantId: "demo", restaurant: { name: "Demo", theme: {} } }),
}));
jest.mock("../../restaurant/useMenu", () => ({
  useMenu: () => ({
    loading: false,
    error: null,
    menu: [
      { id: "tacos", category: "Tacos", items: [{ name: "Soft Taco", description: "Snack sized wrap", price: 2.15 }] },
      { id: "drinks", category: "Drinks", items: [{ name: "Pepsi Max", price: 1.2 }] },
    ],
  }),
}));
jest.mock("./MenuItem/MenuItemExpanded", () => ({ item }) => <div role="dialog">{item.name} options</div>);

const renderMenu = () => render(<ThemeProvider theme={buildTheme()}><Menu /></ThemeProvider>);

beforeEach(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

test("lists the categories as navigation, the first one current", () => {
  renderMenu();
  const nav = screen.getByRole("navigation", { name: "Menu categories" });
  const links = Array.from(nav.querySelectorAll("a")).map((a) => a.textContent);
  expect(links).toEqual(["Tacos", "Drinks"]);
  expect(screen.getByRole("link", { name: "Tacos" })).toHaveAttribute("aria-current", "true");
});

test("choosing a category scrolls to its section and marks it current", () => {
  renderMenu();
  fireEvent.click(screen.getByRole("link", { name: "Drinks" }));
  expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: "start" }));
  expect(Element.prototype.scrollIntoView.mock.instances[0]).toBe(document.getElementById("menu-drinks"));
  expect(screen.getByRole("link", { name: "Drinks" })).toHaveAttribute("aria-current", "true");
});

test("each item card shows its name as a heading, description and price, and opens the item", () => {
  renderMenu();
  expect(screen.getByRole("heading", { level: 3, name: "Soft Taco" })).toBeInTheDocument();
  expect(screen.getByText("Snack sized wrap")).toBeInTheDocument();
  expect(screen.getByText("£2.15")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Soft Taco" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Soft Taco options");
});
