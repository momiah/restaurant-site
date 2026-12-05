// One menu category: its heading and a grid of item cards. Choosing a card opens the
// item (MenuItemExpanded) to pick options and add it to the basket.
//
// Card layout: the text takes the flexible width and the photo is a fixed square on
// the right, so names and descriptions are never squeezed into a narrow strip.
import React, { useEffect, useState } from "react";
import styled from "styled-components";
import MenuItemExpanded from "./MenuItemExpanded";
import { useRestaurant } from "../../../restaurant/RestaurantContext";
import { defaultTheme } from "../../../restaurant/defaultTheme";
import ItemPhoto from "./ItemPhoto";
import { CardGrid, DESKTOP } from "../menuLayout";
import { useCart } from "../../AddToCart/CartContext";

const formatPrice = (price) => `£${Number(price || 0).toFixed(2)}`;

const MenuItem = ({ menuItem, sectionId }) => {
  const { restaurant } = useRestaurant();
  const noImageUrl = restaurant?.theme?.noImageUrl || defaultTheme.noImageUrl;
  const [selectedItem, setSelectedItem] = useState(null);
  const [added, setAdded] = useState(null);
  const { openCart = () => {}, isCartOpen = false } = useCart() || {};

  // "Added to basket" shows for a few seconds after the sheet closes.
  useEffect(() => {
    if (!added) return undefined;
    const timer = setTimeout(() => setAdded(null), 4000);
    return () => clearTimeout(timer);
  }, [added]);


  return (
    <Section id={sectionId} data-category={menuItem.category} aria-labelledby={`${sectionId}-title`}>
      <SectionTitle id={`${sectionId}-title`}>{menuItem.category}</SectionTitle>
      <CardGrid>
        {(menuItem.items || []).map((item, index) => (
          <Card key={index}>
            <Text>
              {/* The button's click area covers the whole card (OpenButton::after). */}
              <Name>
                <OpenButton type="button" onClick={() => setSelectedItem(item)}>{item.name}</OpenButton>
              </Name>
              {item.description && <Description>{item.description}</Description>}
              <Price>{formatPrice(item.price)}</Price>
            </Text>
            <PhotoWrap>
              <Photo src={item.imageUrl} fallback={noImageUrl} alt={item.name} />
              <AddBadge aria-hidden="true">+</AddBadge>
            </PhotoWrap>
          </Card>
        ))}
      </CardGrid>
      {selectedItem && (
        <ExpandedWrapper onClick={() => setSelectedItem(null)}>
          <MenuItemExpanded
            item={selectedItem}
            onClose={() => setSelectedItem(null)}
            onAdded={({ line, quantity }) => {
              setSelectedItem(null);
              setAdded({ name: line.name, quantity, at: Date.now() });
            }}
          />
        </ExpandedWrapper>
      )}
      {added && !isCartOpen && (
        <Toast key={added.at} role="status">
          <span>Added {added.quantity} × {added.name} to your basket</span>
          <ToastButton type="button" onClick={() => { setAdded(null); openCart(); }}>View basket</ToastButton>
        </Toast>
      )}
    </Section>
  );
};

const Section = styled.section({
  // Clear the sticky tab row when jumping to a category.
  scrollMarginTop: 72,
  marginTop: 24,
  "&:first-of-type": { marginTop: 16 },
  [DESKTOP]: { scrollMarginTop: 24, marginTop: 40, "&:first-of-type": { marginTop: 0 } },
});

const SectionTitle = styled.h2(({ theme }) => ({
  fontFamily: theme.fonts?.heading,
  fontSize: 22,
  fontWeight: 700,
  lineHeight: 1.25,
  letterSpacing: "-0.01em",
  margin: "0 0 12px",
  [DESKTOP]: { fontSize: 24, margin: "0 0 16px" },
}));

const Card = styled.article({
  "--photo": "112px",
  position: "relative",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  gap: 16,
  alignItems: "stretch",
  padding: 16,
  background: "#ffffff",
  border: "1px solid #ececec",
  borderRadius: 12,
  cursor: "pointer",
  textAlign: "left",
  transition: "border-color 120ms ease-out, box-shadow 120ms ease-out",
  "&:hover": { borderColor: "#d6d6d6", boxShadow: "0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.04)" },
  "&:active": { background: "#fafafa" },
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  [DESKTOP]: { "--photo": "128px" },
});

const OpenButton = styled.button(({ theme }) => ({
  all: "unset",
  cursor: "pointer",
  "&::after": { content: '""', position: "absolute", inset: 0, borderRadius: 12 },
  "&:focus-visible::after": { outline: `2px solid ${theme.colors.primary}`, outlineOffset: 2 },
}));

const Text = styled.div({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
});

const Name = styled.h3(({ theme }) => ({
  fontFamily: theme.fonts?.heading,
  fontSize: 17,
  fontWeight: 600,
  lineHeight: 1.3,
  margin: 0,
  color: theme.colors.text,
}));

const Description = styled.p({
  fontSize: 15,
  lineHeight: 1.5,
  color: "#5f5f5f", // 6.4:1 on white
  margin: "6px 0 0",
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
  [DESKTOP]: { WebkitLineClamp: 3 },
});

const Price = styled.p(({ theme }) => ({
  fontSize: 16,
  fontWeight: 600,
  margin: "auto 0 0",
  paddingTop: 12,
  color: theme.colors.text,
}));

const PhotoWrap = styled.div({
  position: "relative",
  width: "var(--photo)",
  height: "var(--photo)",
  flexShrink: 0,
});

const Photo = styled(ItemPhoto)({
  width: "100%",
  height: "100%",
  aspectRatio: "1 / 1",
  objectFit: "cover",
  borderRadius: 10,
  display: "flex",
  span: { fontSize: "2rem" },
});

const AddBadge = styled.span(({ theme }) => ({
  position: "absolute",
  right: -6,
  bottom: -6,
  width: 36,
  height: 36,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "#ffffff",
  color: theme.colors.text,
  fontSize: 22,
  fontWeight: 500,
  lineHeight: 1,
  boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
}));

const ExpandedWrapper = styled.div({
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  backgroundColor: "rgba(0, 0, 0, 0.5)",
  overscrollBehavior: "contain",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
});

const Toast = styled.div({
  position: "fixed",
  left: "50%",
  bottom: "calc(20px + env(safe-area-inset-bottom, 0px))",
  transform: "translateX(-50%)",
  zIndex: 1100,
  width: "min(520px, calc(100% - 32px))",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "12px 12px 12px 18px",
  borderRadius: 12,
  background: "#171717",
  color: "#ffffff",
  fontSize: "0.95rem",
  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
});

const ToastButton = styled.button({
  flexShrink: 0,
  border: "none",
  borderRadius: 999,
  padding: "8px 14px",
  background: "#ffffff",
  color: "#171717",
  fontWeight: 700,
  cursor: "pointer",
});

export default MenuItem;
