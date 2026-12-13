// What a customer can choose on a menu item, worked out once so the item sheet, the
// basket and the tests agree. Modelled on how Uber Eats and Deliveroo show options:
// each group is labelled "Required · Choose 1" or "Optional · Choose any", required
// groups come first, and the price on the add button updates as choices change.

const offers = (list) => Array.isArray(list) && list.length > 0;

const CHOICE_KEYS = ["protein", "secondProtein", "thirdProtein"];

/** The item's option groups, required choices first, then extras. */
export function optionGroups(item) {
  const choiceGroups = CHOICE_KEYS.filter((key) => offers(item[key]));
  const several = choiceGroups.length > 1;
  const titles = {
    protein: several ? "Choose your first protein" : "Choose your protein",
    secondProtein: "Choose your second protein",
    thirdProtein: "Choose your third protein",
  };
  const groups = choiceGroups.map((key) => ({
    key,
    title: titles[key],
    required: true,
    multiple: false,
    options: item[key].map((o) => ({ type: o.type, price: Number(o.price) || 0 })),
  }));
  if (offers(item.extras)) {
    groups.push({
      key: "extras",
      title: "Extras",
      required: false,
      multiple: true,
      options: item.extras.map((o) => ({ type: o.type, price: Number(o.price) || 0 })),
    });
  }
  return groups;
}

/** An empty selection for the item: no choice made in any group. */
export const emptySelection = (groups) =>
  Object.fromEntries(groups.map((g) => [g.key, g.multiple ? [] : null]));

/** Required groups with nothing chosen yet. */
export const missingGroups = (groups, selection) =>
  groups.filter((g) => g.required && !selection[g.key]);

/** Price of one item with the chosen options, in pounds. */
export function unitPrice(item, groups, selection) {
  let pence = Math.round((Number(item.price) || 0) * 100);
  for (const g of groups) {
    const chosen = g.multiple ? selection[g.key] || [] : [selection[g.key]].filter(Boolean);
    for (const type of chosen) {
      const option = g.options.find((o) => o.type === type);
      if (option) pence += Math.round(option.price * 100);
    }
  }
  return pence / 100;
}

/**
 * The basket line for this item and selection. Extras are kept in menu order, so
 * ticking Sour Cream then Onions makes the same line as Onions then Sour Cream.
 */
export function toCartLine(item, groups, selection) {
  const extrasGroup = groups.find((g) => g.key === "extras");
  const chosenExtras = selection.extras || [];
  return {
    name: item.name,
    description: item.description || "",
    image: item.imageUrl || null,
    price: unitPrice(item, groups, selection),
    extras: extrasGroup ? extrasGroup.options.filter((o) => chosenExtras.includes(o.type)) : [],
    protein: selection.protein || null,
    secondProtein: selection.secondProtein || null,
    thirdProtein: selection.thirdProtein || null,
  };
}

/** One line describing a basket line's choices, e.g. "Chicken · Sour Cream, Crispy Onions". */
export function describeChoices(line) {
  const proteins = [line.protein, line.secondProtein, line.thirdProtein].filter(Boolean).join(" + ");
  const extras = (line.extras || []).filter(Boolean).map((e) => e.type).join(", ");
  return [proteins, extras].filter(Boolean).join(" · ");
}

export const formatPounds = (pounds) => `£${(Number(pounds) || 0).toFixed(2)}`;
