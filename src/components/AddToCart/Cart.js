import React, { useState, useEffect } from "react";
import { describeChoices } from "../Menu/MenuItem/itemOptions";
import styled from "styled-components";
import { useCart } from "./CartContext";
import CustomerForm from "./CustomerForm";
import {
  getUserLocation,
  isWithinRadius,
} from "../../LocationVerifier/LocationVerifier";
import { useRestaurant } from "../../restaurant/RestaurantContext";
import Popup from "../Modals/Popup";
import { paymentsUrl } from "../../config/emulators";
import { isTakingOrders } from "../../restaurant/ordering";
import { IoMdCloseCircleOutline } from "react-icons/io";
import { CiSquareMinus, CiSquarePlus } from "react-icons/ci";

const Cart = () => {
  const {
    cartItems,
    isCartOpen,
    toggleCart,
    increaseQuantity,
    decreaseQuantity,
  } = useCart();
  const { restaurant, restaurantId } = useRestaurant();
  const ordering = restaurant?.ordering || {};
  const takingOrders = isTakingOrders(restaurant);
  const [isCartExpanded, setIsCartExpanded] = useState(false);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPopupVisible, setIsPopupVisible] = useState(false);
  const [popupTitle, setPopupTitle] = useState("");
  const [popupMessage, setPopupMessage] = useState("");
  const [popupIcon, setPopupIcon] = useState("");
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 767);

  const [total, setTotal] = useState(0);
  const [formData, setFormData] = useState({
    name: "",
    contactNumber: "",
    address: "",
    postCode: "",
    notes: "",
    total: total,
    orderType: "Collection",
  });

  useEffect(() => {
    const newTotal = cartItems.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0
    );
    setTotal(newTotal); // Update the total state
  }, [cartItems]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 767);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const handleClose = (e) => {
    toggleCart(false);
    e.stopPropagation();

  };

  const toggleCartItems = () => {
    setIsCartExpanded(!isCartExpanded);
  };

  const handleDeliverySubmit = async () => {
    if (!formData.contactNumber && !formData.address) {
      setPopup(
        "⚠️",
        "No Address and Contact number",
        "Please add an address and Contact number"
      );
      return;
    } else if (!formData.address) {
      setPopup("📍", "No Address", "Please add an address");
      return;
    } else if (!formData.contactNumber) {
      setPopup("📞", "No Contact Number", "Please add a contact number");
      return;
    } else if (formData.contactNumber.split("").length < 11) {
      setPopup("📞", "Invalid contact number", "Your number must be 11 digits");
      return;
    }

    if (!formData.postCode || formData.postCode.split("").length < 5) {
      setPopup(
        "⚠️",
        "No Postcode or invalid post code",
        "Please add a valid postcode"
      );
      return;
    } else if (formData.postCode) {
      // Postcode allow-list comes from the restaurant's ordering config.
      const validPrefixes = ordering.allowedPostcodePrefixes || [];
      const normalisedPostcode = formData.postCode
        .toUpperCase()
        .replace(/\s/g, "");
      if (
        validPrefixes.length > 0 &&
        !validPrefixes.some((prefix) =>
          normalisedPostcode.startsWith(prefix.toUpperCase().replace(/\s/g, ""))
        )
      ) {
        // Display the popup if the condition is not met
        setPopup(
          "⚠️",
          "Not in Delivery Location",
          "You are not within the delivery location, please try collection instead"
        );
        return;
      }
    }

    // setIsProcessing(true);

    // We check the customer is within the delivery radius using their location. If the
    // browser can't or won't share it, say so rather than doing nothing.
    const locationNeeded = () =>
      setPopup(
        "📍",
        "We need your location for delivery",
        "Allow this site to use your location so we can check we deliver to you, or choose Collection."
      );
    try {
      // Check if delivery is available
      const location = await getUserLocation();
      if (!location) {
        locationNeeded();
      } else {
        const { latitude, longitude } = location;
        const radiusMiles = ordering.deliveryRadiusMiles ?? 2;
        const restaurantLocation = restaurant?.location || {};
        const withinRadius = isWithinRadius(
          latitude,
          longitude,
          restaurantLocation.lat,
          restaurantLocation.lng,
          radiusMiles
        );

        if (withinRadius) {
          handlePaymentProcessing();
        } else {
          setPopup(
            "⚠️",
            "Not in Delivery Location",
            "You are not within the delivery location, please try collection instead"
          );
        }
      }
    } catch (error) {
      console.error(error);
      locationNeeded();
      setIsProcessing(false);
    }
  };

  const handlePickupSubmit = async () => {
    if (!formData.contactNumber) {
      setPopup("📞", "No Contact number", "Please add Contact number");
      return;
    }

    if (formData.contactNumber.split("").length < 11) {
      setPopup("📞", "Invalid contact number", "Your number must be 11 digits");
      return;
    }

    // setIsProcessing(true);

    try {
      handlePaymentProcessing();
    } catch (error) {
      console.error(error);
      setIsProcessing(false);
    }
  };

  // Sends what the customer wants and their details; the checkout function prices
  // everything from the menu and records the order, then we hand over to Stripe.
  const handlePaymentProcessing = async () => {
    setIsProcessing(true);
    try {
      const functionsBaseUrl = paymentsUrl(process.env);
      const res = await fetch(`${functionsBaseUrl}/stripe-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          orderType: formData.orderType,
          cartItems: cartItems.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            extras: (item.extras || []).filter(Boolean).map((e) => e.type),
            protein: item.protein || null,
            secondProtein: item.secondProtein || null,
            thirdProtein: item.thirdProtein || null,
          })),
          customer: {
            name: formData.name,
            contactNumber: formData.contactNumber,
            address: formData.address,
            postCode: formData.postCode,
            notes: formData.notes,
          },
        }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.url) {
        window.location.href = data.url;
        return;
      }
      setPopup(
        "⚠️",
        "We couldn't start your payment",
        typeof data === "string" ? data : "Please try again in a moment."
      );
    } catch (error) {
      console.error(error);
      setPopup("⚠️", "We couldn't start your payment", "Check your connection and try again.");
    }
    setIsProcessing(false);
  };

  const setPopup = (icon, title, message) => {
    setPopupIcon(icon);
    setPopupTitle(title);
    setPopupMessage(message);
    setIsPopupVisible(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!takingOrders) return;

    if (formData.orderType === "Delivery") {
      handleDeliverySubmit();
    } else {
      handlePickupSubmit();
    }

  };

  const itemQuantity = cartItems.map(item => item.quantity).reduce((acc, currentVal) => acc + currentVal, 0)


  if (!isCartOpen) return null;

  return (
    <OuterWrapper onClick={handleClose}>
      {isPopupVisible && (
        <Popup
          icon={popupIcon}
          heading={popupTitle}
          text={popupMessage}
          setIsPopupVisible={setIsPopupVisible}
        />
      )}
      <CartContainer onClick={(e) => e.stopPropagation()}>
        <IoMdCloseCircleOutline
          onClick={handleClose}
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            fontSize: "2rem",
            color: "#949494",
          }}
        />
        <OrderExpand>
          <h2 style={{ textAlign: "left", fontSize: "1.5rem" }}>Your Order</h2>
          <h5 style={{ position: "initial" }}>{itemQuantity} Items</h5>
          {isMobile && ( // Display toggle button only on mobile
            <button
              onClick={toggleCartItems}
              style={{
                fontSize: "2.5rem",
                backgroundColor: "transparent",
                border: "none",
                marginTop: 10,
                color: "#212121",
              }}
            >
              {isCartExpanded ? <CiSquareMinus /> : <CiSquarePlus />}
            </button>
          )}
        </OrderExpand>
        <InnerContainer>
          {(isMobile ? isCartExpanded : true) && (
            <CartDetails>
              {cartItems.length > 0 ? (
                cartItems.map((item, index) => {
                  const choices = describeChoices(item);
                  return (
                  <CartItem key={index} data-testid="basket-line">
                    <LineTop>
                      <LineName>
                        <LineCount>{item.quantity} ×</LineCount> {item.name}
                      </LineName>
                      <LineTotal>£{(item.price * item.quantity).toFixed(2)}</LineTotal>
                    </LineTop>
                    {choices && <LineChoices>{choices}</LineChoices>}
                    <LineStepper>
                      <LineStepButton type="button" aria-label={`One fewer ${item.name}`} onClick={() => decreaseQuantity(item)}>−</LineStepButton>
                      <span>{item.quantity}</span>
                      <LineStepButton type="button" aria-label={`One more ${item.name}`} onClick={() => increaseQuantity(item)}>+</LineStepButton>
                    </LineStepper>
                  </CartItem>
                )})
              ) : (
                <div style={{ textAlign: "center", marginTop: "20px" }}>
                  No items in your cart
                </div>
              )}
            </CartDetails>
          )}
          <CheckoutInfo onSubmit={handleSubmit}>
            <CustomerDetailsContainer>
              <h2
                style={{
                  textAlign: "left",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginLeft: 15,
                  fontSize: "1.5rem",
                }}
              >
                Your Details
                {!isMobile && (
                  <OrderTypeOption>
                    <input
                      type="radio"
                      id="collection"
                      name="orderType"
                      value="Collection"
                      defaultChecked
                      onChange={(e) =>
                        setFormData((prevData) => ({
                          ...prevData,
                          orderType: e.target.value,
                        }))
                      }
                    />
                    <label htmlFor="collection">Collection</label>
                    <input
                      type="radio"
                      id="delivery"
                      name="orderType"
                      value="Delivery"
                      onChange={(e) =>
                        setFormData((prevData) => ({
                          ...prevData,
                          orderType: e.target.value,
                        }))
                      }
                    />
                    <label htmlFor="delivery">Delivery</label>
                  </OrderTypeOption>
                )}
                {isMobile && (
                  <button
                    type="button"
                    onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
                    style={{
                      fontSize: "2.5rem",
                      backgroundColor: "transparent",
                      border: "none",
                      marginTop: 10,
                      color: "#212121",
                    }}
                  >
                    {isDetailsExpanded ? <CiSquareMinus /> : <CiSquarePlus />}
                  </button>
                )}
              </h2>
              {isMobile && (
                <div
                  style={{
                    textAlign: "left",
                    marginLeft: 15,
                    marginBottom: 15,
                  }}
                >
                  <input
                    type="radio"
                    id="collection"
                    name="orderType"
                    value="Collection"
                    defaultChecked
                    onChange={(e) =>
                      setFormData((prevData) => ({
                        ...prevData,
                        orderType: e.target.value,
                      }))
                    }
                  />
                  <label style={{ marginRight: 20 }} htmlFor="collection">
                    Collection
                  </label>
                  <input
                    type="radio"
                    id="delivery"
                    name="orderType"
                    value="Delivery"
                    onChange={(e) =>
                      setFormData((prevData) => ({
                        ...prevData,
                        orderType: e.target.value,
                      }))
                    }
                  />
                  <label htmlFor="delivery">Delivery</label>
                </div>
              )}
              {(isMobile ? isDetailsExpanded : true) && (
                <CustomerForm formData={formData} setFormData={setFormData} />
              )}
            </CustomerDetailsContainer>

            <Total>Total: £{total.toFixed(2)}</Total>
            <CheckoutButton type="submit" disabled={isProcessing || !takingOrders}>
              {!takingOrders ? "Not taking orders right now" : isProcessing ? "Processing..." : "Go To Checkout"}
            </CheckoutButton>
          </CheckoutInfo>
        </InnerContainer>
      </CartContainer>
    </OuterWrapper>
  );
};

const Total = styled.h3({
  fontSize: "25px",
  "@media (max-width: 767px)": {
    margin: "40px 10px",
    fontSize: "20px",
  },
});

const OuterWrapper = styled.div({
  position: "fixed",
  top: 0,
  left: 0,
  width: "100vw",
  height: "100vh",
  backgroundColor: "rgba(0, 0, 0, 0.5)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 9999,
  overflowY: "scroll",
});

const OrderExpand = styled.div({
  display: "flex",
  width: "46.5%",
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",

  "@media (max-width: 767px)": {
    margin: "50px 10px 20px 0",
    border: "1px solid #ccc",
    padding: "0 10px",
    borderRadius: 10,
    width: "93.5%",
  },
  "@media (min-width: 768px) and (max-width: 1024px)": {
    margin: "50px 10px 20px",
    border: "1px solid #ccc",
    padding: "0 10px",
    width: "90%",
    borderRadius: 10,
  },
  "@media (min-width: 1025px) and (max-width: 1920px)": {
    margin: "50px 10px 20px",
    border: "1px solid #ccc",
    padding: "0 10px",
    borderRadius: 10,
    width: "90%",
  },
});

const OrderTypeOption = styled.div({
  display: "flex",
  alignItems: "center",
  fontSize: "1rem" /* Adjust the font size as needed */,
  label: {
    margin: "0 10px",
  },
  "@media (max-width: 767px)": {
    marginBottom: 10,
  },
});

const CartContainer = styled.div({
  backgroundColor: "white",
  padding: "60px 20px 20px 20px",
  borderRadius: "10px",
  boxShadow: "0px 0px 15px rgba(0, 0, 0, 0.2)",
  position: "fixed",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "50%",
  height: "750px",
  maxHeight: "80vh",
  overflowY: "visible",
  zIndex: 1000,
  "@media (max-width: 767px)": {
    width: "90%",
    padding: "10px",
    height: "auto",
    maxHeight: "90vh",
    overflowY: "scroll",
    overflowX: "hidden",
  },
  "@media (min-width: 768px) and (max-width: 1024px)": {
    width: "75%",
    padding: "15px",
    height: "auto",
    maxHeight: "85vh",
    overflowY: "scroll",
  },
  "@media (min-width: 1025px) and (max-width: 1920px)": {
    width: "50%",
    padding: "20px",
    height: "auto",
    maxHeight: "80vh",
    overflowY: "scroll",
  },
});

const CartItem = styled.div({
  borderBottom: "1px solid #DDDDDD",
  marginBottom: "10px",
  paddingBottom: "10px",
  width: "93%",
  textAlign: "left",
  "@media (max-width: 767px)": {
    fontSize: "0.8rem",
    margin: "0 10px",
  },
  "@media (min-width: 768px) and (max-width: 1024px)": {
    fontSize: "0.9rem",
    width: "90%",
  },
  "@media (min-width: 1025px) and (max-width: 1920px)": {
    fontSize: "0.7rem",
    width: "90%",
    marginLeft: 20,
  },
});

const InnerContainer = styled.div({
  display: "flex",
  flexDirection: "row",
  width: "100%",
  gap: "20px",
  height: "650px",
  "@media (max-width: 767px)": {
    flexDirection: "column",
    height: "auto",
  },
  "@media (min-width: 768px) and (max-width: 1024px)": {
    flexDirection: "column",
    height: "auto",
  },
  "@media (min-width: 1025px) and (max-width: 1920px)": {
    flexDirection: "column",
    height: "auto",
  },
});

const CartDetails = styled.div({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  overflowY: "auto",
  "@media (max-width: 767px)": {
    marginBottom: "10px",
  },
  "@media (min-width: 768px) and (max-width: 1024px)": {
    alignItems: "center",
  },
  "@media (min-width: 1025px) and (max-width: 1920px)": {
    flexDirection: "column",
    height: "auto",
  },
});

const CheckoutInfo = styled.form({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  textAlign: "right",
  marginBottom: 30,
  justifyContent: "flex-start", // Align content to the top
  overflow: "none",
  "@media (max-width: 767px)": {
    fontSize: "0.8rem",
  },
  "@media (min-width: 768px) and (max-width: 1024px)": {
    fontSize: "0.9rem",
  },
});

const CustomerDetailsContainer = styled.div({
  flex: 1,
  padding: "0 10px 0 0",
  marginTop: "-70px", // Adjust the top margin
  borderRadius: 10,
  border: "1px solid #ccc",
  "@media (max-width: 767px)": {
    borderRadius: 10,
    border: "1px solid #ccc",
    marginTop: "10px", // Adjust the top margin
  },
  "@media (min-width: 768px) and (max-width: 1024px)": {
    margin: "20px 10px 20px", // Adjusted margin
    padding: "0 10px",
    width: "90%",
    borderRadius: 10,
    border: "1px solid #ccc",
  },
  "@media (min-width: 1025px) and (max-width: 1920px)": {
    paddingRight: 80,
    margin: "30px 10px 20px", // Adjusted margin
    padding: "0 10px",
    width: "90%",
  },
});

const CheckoutButton = styled.button({
  cursor: "pointer",
  "&:disabled": { backgroundColor: "#8a8a8a", cursor: "not-allowed" },
  backgroundColor: "#171717",
  borderRadius: 7,
  height: 20,
  padding: 20,
  color: "white",
  fontWeight: "bold",
  "@media (max-width: 767px)": {
    height: "50px",
    fontSize: "0.8rem",
  },
  "@media (min-width: 768px) and (max-width: 1024px)": {
    height: "55px",
    fontSize: "0.9rem",
  },
  "@media (min-width: 1025px)": {
    height: "60px", // Explicitly setting the height for screens larger than 1025px
  },
  "&:active": {
    backgroundColor: "#333", // Darker color when the button is clicked
    transform: "scale(0.98)", // Slightly scale down the button when clicked
  },
});


// One basket line: "2 × Soft Taco  £5.90", its choices underneath, then − / +.
const LineTop = styled.div({ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 });
const LineName = styled.h3({ margin: 0, fontSize: "1rem" });
const LineCount = styled.span({ fontVariantNumeric: "tabular-nums" });
const LineTotal = styled.span({ fontWeight: 700, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" });
const LineChoices = styled.p({ margin: "4px 0 0", color: "#5c5c5c", fontSize: "0.9rem" });
const LineStepper = styled.div({ display: "inline-flex", alignItems: "center", gap: 12, marginTop: 8, border: "1px solid #d9d9d9", borderRadius: 999 });
const LineStepButton = styled.button({ width: 36, height: 36, border: "none", background: "transparent", fontSize: "1.2rem", cursor: "pointer", borderRadius: 999 });

export default Cart;
