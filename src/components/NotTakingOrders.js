import React from "react";
import styled from "styled-components";
import { useRestaurant } from "../restaurant/RestaurantContext";
import { isTakingOrders } from "../restaurant/ordering";

// Shown on every page while the restaurant isn't taking online orders (paused in the
// MenuDock admin console). Customers can still browse the menu.
const NotTakingOrders = () => {
  const { restaurant } = useRestaurant();
  if (!restaurant || isTakingOrders(restaurant)) return null;
  const phone = restaurant.contact?.phone;
  return (
    <Banner role="status" data-testid="not-taking-orders">
      <strong>We're not taking online orders right now.</strong>{" "}
      You can still browse the menu.
      {phone && (
        <> To order, call us on <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>.</>
      )}
    </Banner>
  );
};

const Banner = styled.div({
  backgroundColor: "#FFF4E5",
  color: "#5C3B00",
  borderBottom: "1px solid #F2C27B",
  padding: "12px 16px",
  textAlign: "center",
  fontSize: "1rem",
  lineHeight: 1.4,
});

export default NotTakingOrders;
