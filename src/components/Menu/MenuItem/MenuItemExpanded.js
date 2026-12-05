// The item sheet: a centred dialog on larger screens, a sheet rising from the bottom
// on phones. The options scroll; the quantity and add button stay pinned at the
// bottom, so they're always in reach.
import React, { useEffect, useId } from "react";
import styled from "styled-components";
import ItemDetails from "./ItemDetails";
import ItemPhoto from "./ItemPhoto";
import { useRestaurant } from "../../../restaurant/RestaurantContext";
import { defaultTheme } from "../../../restaurant/defaultTheme";

export const PHONE = "@media (max-width: 599px)";

const MenuItemExpanded = ({ item, onClose, onAdded }) => {
  const { restaurant } = useRestaurant();
  const noImageUrl = restaurant?.theme?.noImageUrl || defaultTheme.noImageUrl;
  const titleId = `item-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  useLockPageScroll();
  useCloseOnEscape(onClose);

  return (
    <Sheet role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()}>
      <TopBar>
        <TopName aria-hidden="true">{item.name}</TopName>
        <CloseButton type="button" onClick={onClose} aria-label="Close">×</CloseButton>
      </TopBar>
      <ItemDetails
        key={item.name}
        item={item}
        titleId={titleId}
        onAdded={onAdded}
        photo={<Photo src={item.imageUrl} fallback={noImageUrl} alt={item.name} />}
      />
    </Sheet>
  );
};

// While the sheet is open, the page behind it mustn't scroll; swipes scroll the
// sheet instead. Pinning the body (position: fixed) is what works on iOS Safari,
// where overflow: hidden on the body alone is ignored for touch scrolling.
function useLockPageScroll() {
  useEffect(() => {
    const { body } = document;
    const scrollY = window.scrollY;
    const previous = { position: body.style.position, top: body.style.top, width: body.style.width, overflow: body.style.overflow };
    Object.assign(body.style, { position: "fixed", top: `-${scrollY}px`, width: "100%", overflow: "hidden" });
    return () => {
      Object.assign(body.style, previous);
      window.scrollTo(0, scrollY);
    };
  }, []);
}

function useCloseOnEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}

const Sheet = styled.div({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  width: "min(560px, calc(100% - 32px))",
  maxHeight: "88vh",
  "@supports (max-height: 88dvh)": { maxHeight: "88dvh" },
  background: "#ffffff",
  borderRadius: 16,
  overflow: "hidden",
  boxShadow: "0 12px 40px rgba(0, 0, 0, 0.25)",
  [PHONE]: {
    width: "100%",
    alignSelf: "flex-end",
    maxHeight: "92vh",
    "@supports (max-height: 92dvh)": { maxHeight: "92dvh" },
    borderRadius: "16px 16px 0 0",
  },
});

// A bar of its own, so the close button never covers the options as they scroll.
const TopBar = styled.div({
  flexShrink: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "8px 8px 8px 20px",
  borderBottom: "1px solid #ececec",
});

const TopName = styled.span({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontWeight: 600,
  color: "#5c5c5c",
});

const CloseButton = styled.button({
  flexShrink: 0,
  width: 40,
  height: 40,
  padding: 0,
  border: "none",
  borderRadius: "50%",
  background: "#f2f2f2",
  color: "#171717",
  fontSize: "1.6rem",
  lineHeight: 1,
  cursor: "pointer",
});

const Photo = styled(ItemPhoto)({
  display: "block",
  width: "100%",
  height: 220,
  objectFit: "contain",
  background: "#ffffff",
  padding: "12px 20px 0",
  boxSizing: "border-box",
  [PHONE]: { height: 180 },
});

export default MenuItemExpanded;
