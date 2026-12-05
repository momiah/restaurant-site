import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "styled-components";
import ItemDetails from "./ItemDetails";
import { CartProvider, useCart } from "../../AddToCart/CartContext";
import { buildTheme } from "../../../restaurant/defaultTheme";

const proteins = [{ type: "Chicken" }, { type: "Beef" }];
let basket;
const Basket = () => {
  basket = useCart().cartItems;
  return null;
};
const renderItem = (props) =>
  render(
    <ThemeProvider theme={buildTheme()}>
      <CartProvider>
        <ItemDetails price={2} extras={[]} {...props} />
        <Basket />
      </CartProvider>
    </ThemeProvider>
  );

beforeEach(() => {
  localStorage.clear();
  window.alert = jest.fn();
});

test("adds an item that offers no protein (menus store that as an empty list)", () => {
  renderItem({ name: "Pepsi Max", protein: [], secondProtein: [], thirdProtein: [] });
  fireEvent.click(screen.getByText("Add To Cart"));
  fireEvent.click(screen.getByText("Add To Cart"));
  expect(window.alert).not.toHaveBeenCalled();
  expect(basket).toEqual([expect.objectContaining({ name: "Pepsi Max", quantity: 2 })]);
});

test("still asks for a protein when the item offers one", () => {
  renderItem({ name: "Soft Taco", protein: proteins });
  fireEvent.click(screen.getByText("Add To Cart"));
  expect(window.alert).toHaveBeenCalledWith("Please select a protein");
  expect(basket).toEqual([]);
});

test("a Beef taco and a Chicken taco are separate lines in the basket", () => {
  renderItem({ name: "Soft Taco", protein: proteins });
  const [chicken, beef] = screen.getAllByRole("radio");
  fireEvent.click(beef);
  fireEvent.click(screen.getByText("Add To Cart"));
  fireEvent.click(chicken);
  fireEvent.click(screen.getByText("Add To Cart"));
  fireEvent.click(screen.getByText("Add To Cart"));
  expect(basket).toEqual([
    expect.objectContaining({ name: "Soft Taco", protein: "Beef", quantity: 1 }),
    expect.objectContaining({ name: "Soft Taco", protein: "Chicken", quantity: 2 }),
  ]);
});
