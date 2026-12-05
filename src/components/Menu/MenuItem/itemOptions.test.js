import { describeChoices, emptySelection, missingGroups, optionGroups, toCartLine, unitPrice } from "./itemOptions";

const taco = {
  name: "Soft Taco", price: 2.15, imageUrl: "x.jpg",
  extras: [{ type: "Sour Cream", price: 0.4 }, { type: "Crispy Onions", price: 0.4 }],
  protein: [{ type: "Chicken", price: null }, { type: "Beef", price: null }],
  secondProtein: [], thirdProtein: [],
};

test("required choices come first, extras last; empty lists offer nothing", () => {
  const groups = optionGroups(taco);
  expect(groups.map((g) => [g.key, g.title, g.required, g.multiple])).toEqual([
    ["protein", "Choose your protein", true, false],
    ["extras", "Extras", false, true],
  ]);
  expect(optionGroups({ name: "Pepsi Max", price: 1.2, extras: [], protein: [] })).toEqual([]);
});

test("several protein choices are numbered", () => {
  const combo = { name: "Griller Combo", price: 10.55, protein: taco.protein, secondProtein: taco.protein, thirdProtein: taco.protein };
  expect(optionGroups(combo).map((g) => g.title)).toEqual(["Choose your first protein", "Choose your second protein", "Choose your third protein"]);
});

test("price, missing choices and the basket line follow the selection", () => {
  const groups = optionGroups(taco);
  const none = emptySelection(groups);
  expect(missingGroups(groups, none).map((g) => g.key)).toEqual(["protein"]);
  // Ticked in the opposite order to the menu: the line still lists them in menu order.
  const sel = { protein: "Chicken", extras: ["Crispy Onions", "Sour Cream"] };
  expect(missingGroups(groups, sel)).toEqual([]);
  expect(unitPrice(taco, groups, sel)).toBe(2.95);
  const line = toCartLine(taco, groups, sel);
  expect(line).toMatchObject({ name: "Soft Taco", price: 2.95, protein: "Chicken", secondProtein: null, image: "x.jpg" });
  expect(line.extras.map((e) => e.type)).toEqual(["Sour Cream", "Crispy Onions"]);
  expect(describeChoices(line)).toBe("Chicken · Sour Cream, Crispy Onions");
});
