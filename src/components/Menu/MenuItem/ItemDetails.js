// The item sheet's contents: photo, name, description, the option groups and a
// footer with a quantity stepper and an "Add 2 to basket · £5.10" button.
//
// Follows the pattern customers know from Uber Eats and Deliveroo:
// - each group says whether it's required ("Required · Choose 1") or optional
//   ("Optional · Choose any"), and required choices come first;
// - every option row is one big tap target, with its extra cost on the right;
// - the button shows the live total, and a missing required choice is pointed out
//   in the sheet itself (no pop-up alerts);
// - adding closes the sheet and confirms with a short message, so each tap adds
//   exactly what's on screen and a new choice always starts from a clean sheet.
import React, { useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { useCart } from "../../AddToCart/CartContext";
import { useRestaurant } from "../../../restaurant/RestaurantContext";
import { isTakingOrders } from "../../../restaurant/ordering";
import {
  emptySelection, formatPounds, missingGroups, optionGroups, toCartLine, unitPrice,
} from "./itemOptions";

const MAX_QUANTITY = 50; // the server refuses more than this per line

const ItemDetails = ({ item, photo, titleId, onAdded = () => {} }) => {
  const groups = useMemo(() => optionGroups(item), [item]);
  const [selection, setSelection] = useState(() => emptySelection(groups));
  const [quantity, setQuantity] = useState(1);
  const [showMissing, setShowMissing] = useState(false);
  const groupRefs = useRef({});
  const { addToCart } = useCart();
  const { restaurant } = useRestaurant();
  const takingOrders = isTakingOrders(restaurant);

  const missing = missingGroups(groups, selection);
  const total = unitPrice(item, groups, selection) * quantity;

  const choose = (group, type) =>
    setSelection((prev) => {
      if (!group.multiple) return { ...prev, [group.key]: type };
      const list = prev[group.key] || [];
      return { ...prev, [group.key]: list.includes(type) ? list.filter((t) => t !== type) : [...list, type] };
    });

  const handleAdd = () => {
    if (missing.length > 0) {
      setShowMissing(true);
      const first = groupRefs.current[missing[0].key];
      if (first && first.scrollIntoView) first.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const line = toCartLine(item, groups, selection);
    addToCart(line, quantity);
    onAdded({ line, quantity });
  };

  return (
    <>
      <Body>
        {photo}
        <Header>
          <Title id={titleId}>{item.name}</Title>
          <BasePrice>{formatPounds(item.price)}</BasePrice>
          {item.description && <Description>{item.description}</Description>}
        </Header>

        {groups.map((group) => {
          const unanswered = showMissing && missing.includes(group);
          const done = group.required && !!selection[group.key];
          return (
            <Group
              key={group.key}
              ref={(el) => { groupRefs.current[group.key] = el; }}
              role={group.multiple ? "group" : "radiogroup"}
              aria-labelledby={`${titleId}-${group.key}`}
            >
              <GroupHeader $alert={unanswered}>
                <div>
                  <GroupTitle id={`${titleId}-${group.key}`}>{group.title}</GroupTitle>
                  <GroupRule>{group.required ? "Choose 1" : "Choose any"}</GroupRule>
                </div>
                <Badge $kind={done ? "done" : unanswered ? "alert" : group.required ? "required" : "optional"}>
                  {done ? "✓ Chosen" : group.required ? "Required" : "Optional"}
                </Badge>
              </GroupHeader>
              {unanswered && <Hint role="alert">Please choose one to continue.</Hint>}
              {group.options.map((option) => {
                const checked = group.multiple
                  ? (selection[group.key] || []).includes(option.type)
                  : selection[group.key] === option.type;
                const inputId = `${titleId}-${group.key}-${option.type}`.replace(/[^A-Za-z0-9_-]/g, "-");
                return (
                  <Option key={option.type} htmlFor={inputId} $checked={checked}>
                    <input
                      id={inputId}
                      type={group.multiple ? "checkbox" : "radio"}
                      name={`${titleId}-${group.key}`}
                      value={option.type}
                      checked={checked}
                      onChange={() => choose(group, option.type)}
                    />
                    <OptionName>{option.type}</OptionName>
                    {option.price > 0 && <OptionPrice>+{formatPounds(option.price)}</OptionPrice>}
                  </Option>
                );
              })}
            </Group>
          );
        })}
      </Body>

      <Footer>
        <Stepper aria-label="Quantity">
          <StepButton type="button" aria-label="One fewer" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1}>−</StepButton>
          <Count aria-live="polite" data-testid="item-quantity">{quantity}</Count>
          <StepButton type="button" aria-label="One more" onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))} disabled={quantity >= MAX_QUANTITY}>+</StepButton>
        </Stepper>
        <AddButton type="button" onClick={handleAdd} disabled={!takingOrders}>
          {takingOrders ? (
            <>
              <span>Add {quantity} to basket</span>
              <span>{formatPounds(total)}</span>
            </>
          ) : (
            <span>Not taking orders</span>
          )}
        </AddButton>
      </Footer>
    </>
  );
};

const Body = styled.div({
  flex: "1 1 auto",
  minHeight: 0,
  overflowY: "auto",
  overscrollBehavior: "contain",
  WebkitOverflowScrolling: "touch",
  paddingBottom: 8,
});

const Header = styled.div({ padding: "16px 20px 8px" });

const Title = styled.h2({ margin: 0, fontSize: "1.4rem", lineHeight: 1.25 });

const BasePrice = styled.p({ margin: "6px 0 0", fontWeight: 600, fontSize: "1rem" });

const Description = styled.p({ margin: "8px 0 0", color: "#5c5c5c", fontSize: "0.95rem", lineHeight: 1.5 });

const Group = styled.section({ marginTop: 8, scrollMarginTop: 8 });

const GroupHeader = styled.div(({ $alert }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "12px 20px",
  background: $alert ? "#fdecec" : "#f5f5f5",
  transition: "background-color 120ms ease",
}));

const GroupTitle = styled.h3({ margin: 0, fontSize: "1rem" });

const GroupRule = styled.p({ margin: "2px 0 0", fontSize: "0.85rem", color: "#5c5c5c" });

const badgeColours = {
  required: { background: "#171717", color: "#ffffff" },
  optional: { background: "transparent", color: "#5c5c5c" },
  done: { background: "#e3f3e3", color: "#1d6b1d" },
  alert: { background: "#c62828", color: "#ffffff" },
};

const Badge = styled.span(({ $kind }) => ({
  flexShrink: 0,
  fontSize: "0.78rem",
  fontWeight: 600,
  padding: "4px 10px",
  borderRadius: 999,
  ...badgeColours[$kind],
}));

const Hint = styled.p({ margin: "8px 20px 0", color: "#c62828", fontSize: "0.9rem", fontWeight: 600 });

const Option = styled.label(({ theme, $checked }) => ({
  display: "flex",
  alignItems: "center",
  gap: 14,
  minHeight: 52,
  padding: "10px 20px",
  borderBottom: "1px solid #ececec",
  cursor: "pointer",
  background: $checked ? `color-mix(in srgb, ${theme?.colors?.primary || "#FF8C00"} 8%, #ffffff)` : "#ffffff",
  transition: "background-color 120ms ease",
  input: {
    width: 22,
    height: 22,
    margin: 0,
    flexShrink: 0,
    cursor: "pointer",
    accentColor: theme?.colors?.primary || "#171717",
  },
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
}));

const OptionName = styled.span({ flex: 1, fontSize: "1rem" });

const OptionPrice = styled.span({ color: "#5c5c5c", fontSize: "0.95rem", fontVariantNumeric: "tabular-nums" });

const Footer = styled.div({
  flexShrink: 0,
  display: "flex",
  gap: 12,
  alignItems: "center",
  padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))",
  borderTop: "1px solid #ececec",
  background: "#ffffff",
});

const Stepper = styled.div({
  display: "flex",
  alignItems: "center",
  border: "1px solid #d9d9d9",
  borderRadius: 999,
  flexShrink: 0,
});

const StepButton = styled.button({
  width: 44,
  height: 44,
  border: "none",
  background: "transparent",
  fontSize: "1.3rem",
  cursor: "pointer",
  borderRadius: 999,
  "&:disabled": { color: "#bdbdbd", cursor: "default" },
});

const Count = styled.span({ minWidth: 20, textAlign: "center", fontWeight: 600, fontVariantNumeric: "tabular-nums" });

const AddButton = styled.button({
  flex: 1,
  minHeight: 48,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "0 18px",
  border: "none",
  borderRadius: 999,
  background: "#171717",
  color: "#ffffff",
  fontSize: "1rem",
  fontWeight: 700,
  cursor: "pointer",
  fontVariantNumeric: "tabular-nums",
  "&:disabled": { background: "#8a8a8a", cursor: "not-allowed", justifyContent: "center" },
  "&:active:not(:disabled)": { transform: "scale(0.98)" },
});

export default ItemDetails;
