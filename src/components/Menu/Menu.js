// The menu page. A minimal layout for reading and ordering:
//  - desktop (1024px+): a sticky category column on the left, the menu on the right;
//  - phones and tablets: a sticky row of category tabs above the menu.
// The category you're scrolling through is highlighted (scroll-spy), and choosing one
// scrolls to it. Motion is short and is switched off for people who ask for less.
import React, { useCallback, useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import MenuItem from "./MenuItem/MenuItem";
import { useRestaurant } from "../../restaurant/RestaurantContext";
import { useMenu } from "../../restaurant/useMenu";
import { CardGrid, DESKTOP } from "./menuLayout";
const sectionId = (category) => `menu-${String(category).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
const atPageBottom = () =>
  window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const Menu = () => {
  const { restaurant, restaurantId } = useRestaurant();
  const { menu, loading, error } = useMenu(restaurantId);
  const logoUrl = restaurant?.theme?.logoUrl;
  const [active, setActive] = useState(null);
  const clickScrolling = useRef(false);
  const chipRefs = useRef({});

  // Scroll-spy: the section whose heading sits in the top part of the screen is active.
  useEffect(() => {
    if (!menu.length || typeof IntersectionObserver === "undefined") return undefined;
    const visible = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => visible.set(e.target.dataset.category, e.isIntersecting));
        if (clickScrolling.current) return;
        if (atPageBottom()) return setActive(menu[menu.length - 1].category);
        const first = menu.find((c) => visible.get(c.category));
        if (first) setActive(first.category);
      },
      // A thin line about a third of the way down the screen: the section crossing it is
      // the one being read.
      { rootMargin: "-35% 0px -60% 0px" }
    );
    menu.forEach((c) => {
      const el = document.getElementById(sectionId(c.category));
      if (el) observer.observe(el);
    });
    // The last sections can be too short to reach that line: at the bottom of the
    // page, the last category is the one being read.
    const atBottom = () => {
      if (clickScrolling.current) return;
      if (atPageBottom()) {
        setActive(menu[menu.length - 1].category);
      }
    };
    window.addEventListener("scroll", atBottom, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", atBottom);
    };
  }, [menu]);

  useEffect(() => {
    if (!active && menu.length) setActive(menu[0].category);
  }, [menu, active]);

  // Keep the active tab in view in the horizontal tab row (phones and tablets).
  useEffect(() => {
    const chip = active && chipRefs.current[active];
    if (chip && chip.offsetParent && chip.parentElement.scrollWidth > chip.parentElement.clientWidth) {
      chip.parentElement.scrollTo({
        left: chip.offsetLeft - chip.parentElement.clientWidth / 2 + chip.clientWidth / 2,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  }, [active]);

  const goTo = useCallback((category) => {
    const el = document.getElementById(sectionId(category));
    if (!el) return;
    setActive(category);
    clickScrolling.current = true;
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => { clickScrolling.current = false; }, 700);
  }, []);

  return (
    <Page>
      {logoUrl && <Logo src={logoUrl} alt={restaurant?.name || "Menu"} />}
      <Layout>
        {menu.length > 0 && (
          <CategoryNav aria-label="Menu categories">
            {menu.map((c) => (
              <CategoryLink
                key={c.id || c.category}
                href={`#${sectionId(c.category)}`}
                ref={(el) => { chipRefs.current[c.category] = el; }}
                aria-current={active === c.category ? "true" : undefined}
                onClick={(e) => { e.preventDefault(); goTo(c.category); }}
              >
                {c.category}
              </CategoryLink>
            ))}
          </CategoryNav>
        )}

        <Content>
          {loading && <Skeleton />}
          {!loading && error && <Status>Menu is unavailable right now.</Status>}
          {!loading && !error && menu.length === 0 && <Status>No menu items yet.</Status>}
          {menu.map((menuItem, index) => (
            <MenuItem
              menuItem={menuItem}
              key={menuItem.id || index}
              sectionId={sectionId(menuItem.category)}
            />
          ))}
        </Content>
      </Layout>
    </Page>
  );
};

// Loading placeholders shaped like the real cards, so nothing jumps when they arrive.
const Skeleton = () => (
  <div aria-busy="true" aria-label="Loading menu">
    <Bone style={{ width: 140, height: 24, margin: "8px 0 20px" }} />
    <SkeletonGrid>
      {[0, 1, 2, 3].map((i) => (
        <SkeletonCard key={i}>
          <div>
            <Bone style={{ width: "60%", height: 18 }} />
            <Bone style={{ width: "90%", height: 14, marginTop: 12 }} />
            <Bone style={{ width: "70%", height: 14, marginTop: 8 }} />
            <Bone style={{ width: 48, height: 16, marginTop: 18 }} />
          </div>
          <Bone style={{ width: "var(--photo)", height: "var(--photo)", borderRadius: 10 }} />
        </SkeletonCard>
      ))}
    </SkeletonGrid>
  </div>
);

const Page = styled.main({
  maxWidth: 1200,
  margin: "0 auto",
  padding: "8px 16px 64px",
  boxSizing: "border-box",
  textAlign: "left",
  [DESKTOP]: { padding: "32px 32px 96px" },
});

const Logo = styled.img({
  display: "block",
  width: 96,
  height: 96,
  objectFit: "contain",
  margin: "8px auto 16px",
});

const Layout = styled.div({
  [DESKTOP]: {
    display: "grid",
    gridTemplateColumns: "220px minmax(0, 1fr)",
    gap: 40,
    alignItems: "start",
  },
});

const CategoryNav = styled.nav(({ theme }) => ({
  // Phones and tablets: a sticky row of tabs that scrolls sideways.
  position: "sticky",
  top: 0,
  zIndex: 20,
  display: "flex",
  gap: 8,
  overflowX: "auto",
  scrollSnapType: "x proximity",
  scrollbarWidth: "none",
  "&::-webkit-scrollbar": { display: "none" },
  margin: "0 -16px",
  padding: "12px 16px",
  background: theme.colors.background || "#ffffff",
  borderBottom: "1px solid #ececec",

  // Desktop: a sticky column of links on the left.
  [DESKTOP]: {
    top: 24,
    flexDirection: "column",
    gap: 2,
    overflow: "visible",
    margin: 0,
    padding: 0,
    border: "none",
    maxHeight: "calc(100vh - 48px)",
    overflowY: "auto",
  },
}));

const CategoryLink = styled.a(({ theme }) => ({
  flex: "0 0 auto",
  scrollSnapAlign: "start",
  padding: "8px 14px",
  borderRadius: 999,
  border: "1px solid #e3e3e3",
  color: theme.colors.text || "#0a0a0a",
  fontSize: 15,
  fontWeight: 500,
  lineHeight: 1.3,
  textDecoration: "none",
  whiteSpace: "nowrap",
  cursor: "pointer",
  transition: "background-color 120ms ease-out, color 120ms ease-out, border-color 120ms ease-out",
  "&:hover": { borderColor: "#c9c9c9" },
  "&:focus-visible": { outline: `2px solid ${theme.colors.primary}`, outlineOffset: 2 },
  "&[aria-current='true']": {
    background: theme.colors.text || "#0a0a0a",
    borderColor: theme.colors.text || "#0a0a0a",
    color: theme.colors.background || "#ffffff",
  },

  [DESKTOP]: {
    border: "none",
    borderRadius: 8,
    padding: "10px 14px",
    whiteSpace: "normal",
    boxShadow: "inset 3px 0 0 transparent",
    "&:hover": { background: "#f5f5f5" },
    "&[aria-current='true']": {
      background: `color-mix(in srgb, ${theme.colors.primary} 10%, #ffffff)`,
      color: theme.colors.text || "#0a0a0a",
      fontWeight: 600,
      boxShadow: `inset 3px 0 0 ${theme.colors.primary}`,
    },
  },
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
}));

const Content = styled.div({ minWidth: 0 });

const Status = styled.p({ fontSize: 16, color: "#5f5f5f", margin: "24px 0" });

const SkeletonGrid = styled(CardGrid)({});

const SkeletonCard = styled.div({
  "--photo": "112px",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  gap: 16,
  padding: 16,
  border: "1px solid #ececec",
  borderRadius: 12,
  [DESKTOP]: { "--photo": "128px" },
});

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
`;

const Bone = styled.div`
  background: #f0f0f0;
  border-radius: 6px;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${pulse} 1.4s ease-in-out infinite;
  }
`;

export default Menu;
