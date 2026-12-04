// Layout pieces shared by the menu page and its sections.
import styled from "styled-components";

export const DESKTOP = "@media (min-width: 1024px)";

export const CardGrid = styled.div({
  display: "grid",
  // Two columns only once each card can be at least 340px wide; otherwise one.
  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 340px), 1fr))",
  gap: 12,
  [DESKTOP]: { gap: 16 },
});
