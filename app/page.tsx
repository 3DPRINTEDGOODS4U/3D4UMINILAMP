
"use client";

import { useState } from "react";
import LampViewer from "../components/LampViewer";

// ======================================
// 3D4U FILAMENT COLORS
// ======================================

const COMMON_COLORS = [
  { name: "Translucent Light Blue", hex: "#61B0FF" },
  { name: "Translucent Orange", hex: "#FF911A" },
  { name: "Translucent Clear", hex: "#F5F5F5" },
  { name: "Translucent Gray", hex: "#929497" },
  { name: "White", hex: "#E3E4D4" },
  { name: "Fire Engine Red", hex: "#912835" },
  { name: "Yellow", hex: "#FCE300" },
  { name: "Orange", hex: "#FF821B" },
  { name: "Blue", hex: "#001489" },
  { name: "Very Peri", hex: "#6667AB" },
  { name: "Sakura Pink", hex: "#E8AFCF" },
  { name: "Hot Pink", hex: "#FF38A0" },
  { name: "Peak Green", hex: "#38D844" },
  { name: "Pine Green", hex: "#43634E" },
  { name: "Raspberry Blue", hex: "#5472D0" },
  { name: "Arctic Teal", hex: "#61BCC3" },
  { name: "Bone White", hex: "#C7B494" },
];

const BASE_ONLY_COLORS = [
  { name: "Light Brown", hex: "#C99367" },
  { name: "Gold", hex: "#EDA10F" },
  { name: "Black", hex: "#272729" },
  { name: "Muted Terracotta", hex: "#C06443" },
];

const SHADE_COLORS = COMMON_COLORS;
const BASE_COLORS = [...COMMON_COLORS, ...BASE_ONLY_COLORS];

const BASES = ["CONE", "CYLINDER", "CLOUD"];

const SHADES = [
  "3TREE",
  "2TREE",
  "2TOTEM",
  "3TOTEM",
  "HONEYCOMB",
];

const INSTAGRAM_DM = "https://ig.me/m/3d___4u";

// ======================================
// CLIPBOARD
// ======================================

async function copyToClipboard(
  text: string
): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Try fallback below.
    }
  }

  const textarea = document.createElement("textarea");

  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  textarea.style.opacity = "0";

  document.body.appendChild(textarea);

  textarea.focus();
  textarea.select();

  let copied = false;

  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  textarea.remove();

  return copied;
}

// ======================================
// FIELD STYLES
// ======================================

const fieldStyle = {
  boxSizing: "border-box" as const,
  width: "100%",
  padding: "15px",
  fontSize: "14px",
  fontFamily: "inherit",
  background: "#141414",
  color: "#FFFFFF",
  border: "1px solid #444444",
  borderRadius: "4px",
};

const labelStyle = {
  display: "block",
  fontSize: "12px",
  color: "#BBBBBB",
  marginBottom: "9px",
};

const fieldGroupStyle = {
  marginBottom: "18px",
};

// ======================================
// MAIN CONFIGURATOR
// ======================================

export default function Home() {
  const [base, setBase] = useState(0);
  const [shade, setShade] = useState(0);

  const [baseColor, setBaseColor] = useState(16);
  const [shadeColor, setShadeColor] = useState(2);

  // PERSONALIZED NAME
  const [
    personalizationEnabled,
    setPersonalizationEnabled,
  ] = useState(false);

  const [
    personalizedName,
    setPersonalizedName,
  ] = useState("");

  // CUSTOMER ORDER INFORMATION
  const [orderName, setOrderName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [shippingAddress, setShippingAddress] =
    useState("");
  const [notes, setNotes] = useState("");

  // SUBMISSION STATUS
  const [sending, setSending] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderCopied, setOrderCopied] = useState(false);

  const selectedBaseColor = BASE_COLORS[baseColor];
  const selectedShadeColor = SHADE_COLORS[shadeColor];

  const activeName = personalizationEnabled
    ? personalizedName.trim()
    : "";

  function resetOrderStatus() {
    setOrderError("");
    setOrderCopied(false);
  }

  // ======================================
  // PREPARE ORDER MESSAGE
  // ======================================

  function getOrderDetails() {
    return [
      "3D4U PRINTED GOODS",
      "CUSTOM MINI LAMP ORDER",
      "",
      "CUSTOMER DETAILS",
      `Order Name: ${orderName.trim()}`,
      `Contact Number: ${contactNumber.trim()}`,
      `Shipping Address: ${shippingAddress.trim()}`,
      `Notes: ${notes.trim() || "None"}`,
      "",
      "LAMP CONFIGURATION",
      "",
      "SHADE",
      `Shape: ${SHADES[shade]}`,
      `Color: ${selectedShadeColor.name}`,
      `HEX: ${selectedShadeColor.hex}`,
      "",
      "BASE",
      `Shape: ${BASES[base]}`,
      `Color: ${selectedBaseColor.name}`,
      `HEX: ${selectedBaseColor.hex}`,
      "",
      "PERSONALIZATION",
      `Enabled: ${personalizationEnabled ? "Yes" : "No"}`,
      `Name: ${activeName || "None"}`,
      "",
      "Please confirm the total price,",
      "shipping fee, and availability.",
      "",
      "Created using the 3D4U Mini Lamp Configurator.",
    ].join("\n");
  }

  // ======================================
  // SEND MY ORDER
  // ======================================

  async function sendMyOrder() {
    if (sending) return;

    setOrderError("");
    setOrderCopied(false);

    // Validate customer details.
    if (!orderName.trim()) {
      setOrderError("Please enter your order name.");
      document.getElementById("order-name")?.focus();
      return;
    }

    if (!contactNumber.trim()) {
      setOrderError("Please enter your contact number.");
      document.getElementById("contact-number")?.focus();
      return;
    }

    if (!shippingAddress.trim()) {
      setOrderError("Please enter your shipping address.");
      document.getElementById("shipping-address")?.focus();
      return;
    }

    if (
      personalizationEnabled &&
      !personalizedName.trim()
    ) {
      setOrderError(
        "Please enter a personalized name or turn personalization OFF."
      );
      document.getElementById("lamp-name")?.focus();
      return;
    }

    setSending(true);

    const order = getOrderDetails();

    // Open a temporary tab while the
    // clipboard operation is performed.
    // This helps avoid popup blockers.
    const instagramWindow = window.open(
      "about:blank",
      "_blank"
    );

    try {
      const copied = await copyToClipboard(order);

      if (!copied) {
        if (instagramWindow && !instagramWindow.closed) {
          instagramWindow.close();
        }

        setOrderError(
          "We couldn't copy your order automatically. Please allow clipboard access and try again."
        );
        return;
      }

      setOrderCopied(true);

      // After successful copying, open Instagram DM.
      if (instagramWindow && !instagramWindow.closed) {
        instagramWindow.location.replace(INSTAGRAM_DM);
      } else {
        window.location.assign(INSTAGRAM_DM);
      }
    } catch (error) {
      console.error("Order preparation error:", error);

      if (instagramWindow && !instagramWindow.closed) {
        instagramWindow.close();
      }

      setOrderError(
        "Something went wrong. Please try again."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <main>
      {/* HEADER */}
      <header className="header">
        <div className="brand">
          <img
            src="/3d4u-logo.png"
            alt="3D4U Printed Goods"
            style={{
              display: "block",
              width: "110px",
              height: "55px",
              objectFit: "contain",
              objectPosition: "left center",
            }}
          />
        </div>

        <div className="headerRight">
          DESIGN YOUR LIGHT
        </div>
      </header>

      <div className="workspace">
        {/* 3D VIEWER */}
        <section className="visual">
          <div className="visualLabel eyebrow">
            01 / INTERACTIVE VIEW
          </div>

          <div className="canvas">
            <LampViewer
              base={base}
              shade={shade}
              baseColor={selectedBaseColor.hex}
              shadeColor={selectedShadeColor.hex}
              personalizedName={activeName}
            />
          </div>

          <div className="visualBottom">
            <span>
              DRAG TO ROTATE · SCROLL TO ZOOM
            </span>
            <span>3D4U / PRODUCT PREVIEW</span>
          </div>
        </section>

        {/* CONFIGURATOR PANEL */}
        <section className="panel">
          <div className="eyebrow">
            3D4U PRINTED GOODS
          </div>

          <h1>Make it yours.</h1>

          <p className="intro">
            Mix shapes, combine colors, and create
            a lamp that feels like you.
          </p>

          {/* 01 - SHADE */}
          <div className="section">
            <div className="sectionHeader">
              <b>01 / CHOOSE YOUR SHADE</b>
              <span>{SHADES[shade]}</span>
            </div>

            <div className="optionGrid">
              {SHADES.map((name, index) => (
                <button
                  key={name}
                  type="button"
                  className={
                    "option" +
                    (shade === index ? " active" : "")
                  }
                  onClick={() => {
                    setShade(index);
                    resetOrderStatus();
                  }}
                  aria-pressed={shade === index}
                >
                  <span className="optionNum">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 02 - SHADE COLOR */}
          <div className="section">
            <div className="sectionHeader">
              <b>02 / SHADE COLOR</b>
              <span>{selectedShadeColor.name}</span>
            </div>

            <div
              className="swatches"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              {SHADE_COLORS.map((color, index) => (
                <button
                  key={color.name}
                  type="button"
                  className={
                    "swatch" +
                    (shadeColor === index ? " active" : "")
                  }
                  onClick={() => {
                    setShadeColor(index);
                    resetOrderStatus();
                  }}
                  title={color.name}
                  aria-label={`Shade color ${color.name}`}
                  aria-pressed={shadeColor === index}
                >
                  <span
                    style={{
                      backgroundColor: color.hex,
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* 03 - BASE */}
          <div className="section">
            <div className="sectionHeader">
              <b>03 / CHOOSE YOUR BASE</b>
              <span>{BASES[base]}</span>
            </div>

            <div className="optionGrid">
              {BASES.map((name, index) => (
                <button
                  key={name}
                  type="button"
                  className={
                    "option" +
                    (base === index ? " active" : "")
                  }
                  onClick={() => {
                    setBase(index);
                    resetOrderStatus();
                  }}
                  aria-pressed={base === index}
                >
                  <span className="optionNum">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 04 - BASE COLOR */}
          <div className="section">
            <div className="sectionHeader">
              <b>04 / BASE COLOR</b>
              <span>{selectedBaseColor.name}</span>
            </div>

            <div
              className="swatches"
              style={{
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              {BASE_COLORS.map((color, index) => (
                <button
                  key={color.name}
                  type="button"
                  className={
                    "swatch" +
                    (baseColor === index ? " active" : "")
                  }
                  onClick={() => {
                    setBaseColor(index);
                    resetOrderStatus();
                  }}
                  title={color.name}
                  aria-label={`Base color ${color.name}`}
                  aria-pressed={baseColor === index}
                >
                  <span
                    style={{
                      backgroundColor: color.hex,
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* 05 - PERSONALIZATION */}
          <div className="section">
            <div className="sectionHeader">
              <b>05 / PERSONALIZE YOUR LAMP</b>
              <span>
                {personalizationEnabled ? "ON" : "OFF"}
              </span>
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
                cursor: "pointer",
                color: "#EEEEEE",
                fontSize: "13px",
              }}
            >
              <span>Add a personalized name</span>

              <input
                type="checkbox"
                checked={personalizationEnabled}
                onChange={(event) => {
                  setPersonalizationEnabled(
                    event.target.checked
                  );
                  resetOrderStatus();
                }}
                style={{
                  width: "22px",
                  height: "22px",
                  accentColor: "#EEEEEE",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              />
            </label>

            {personalizationEnabled && (
              <div style={{ marginTop: "20px" }}>
                <label
                  htmlFor="lamp-name"
                  style={labelStyle}
                >
                  Enter your name
                </label>

                <input
                  id="lamp-name"
                  type="text"
                  value={personalizedName}
                  maxLength={14}
                  placeholder="Your name"
                  onChange={(event) => {
                    setPersonalizedName(
                      event.target.value
                    );
                    resetOrderStatus();
                  }}
                  style={fieldStyle}
                />

                <p
                  style={{
                    fontSize: "11px",
                    color: "#999999",
                    lineHeight: 1.7,
                    marginTop: "10px",
                  }}
                >
                  {personalizedName.length}/14 characters
                  {" · "}
                  Uni Neue Bold
                  {" · "}
                  2 mm debossed
                </p>
              </div>
            )}
          </div>

          {/* 06 - CUSTOMER DETAILS */}
          <div className="section">
            <div className="sectionHeader">
              <b>06 / ORDER DETAILS</b>
              <span>Required</span>
            </div>

            {/* ORDER NAME */}
            <div style={fieldGroupStyle}>
              <label
                htmlFor="order-name"
                style={labelStyle}
              >
                Order Name *
              </label>

              <input
                id="order-name"
                type="text"
                value={orderName}
                maxLength={100}
                placeholder="Full name"
                autoComplete="name"
                required
                onChange={(event) => {
                  setOrderName(event.target.value);
                  resetOrderStatus();
                }}
                style={fieldStyle}
              />
            </div>

            {/* CONTACT NUMBER */}
            <div style={fieldGroupStyle}>
              <label
                htmlFor="contact-number"
                style={labelStyle}
              >
                Contact Number *
              </label>

              <input
                id="contact-number"
                type="tel"
                value={contactNumber}
                maxLength={30}
                placeholder="09XX XXX XXXX"
                autoComplete="tel"
                required
                onChange={(event) => {
                  setContactNumber(event.target.value);
                  resetOrderStatus();
                }}
                style={fieldStyle}
              />
            </div>

            {/* SHIPPING ADDRESS */}
            <div style={fieldGroupStyle}>
              <label
                htmlFor="shipping-address"
                style={labelStyle}
              >
                Shipping Address *
              </label>

              <textarea
                id="shipping-address"
                value={shippingAddress}
                placeholder="House/Unit No., Street, Barangay, City, Province, ZIP Code"
                autoComplete="street-address"
                required
                rows={3}
                maxLength={500}
                onChange={(event) => {
                  setShippingAddress(
                    event.target.value
                  );
                  resetOrderStatus();
                }}
                style={{
                  ...fieldStyle,
                  resize: "vertical",
                  lineHeight: 1.6,
                }}
              />
            </div>

            {/* NOTES */}
            <div style={fieldGroupStyle}>
              <label
                htmlFor="order-notes"
                style={labelStyle}
              >
                Notes (Optional)
              </label>

              <textarea
                id="order-notes"
                value={notes}
                placeholder="Additional requests or delivery instructions"
                rows={3}
                maxLength={1000}
                onChange={(event) => {
                  setNotes(event.target.value);
                  resetOrderStatus();
                }}
                style={{
                  ...fieldStyle,
                  resize: "vertical",
                  lineHeight: 1.6,
                }}
              />
            </div>
          </div>

          {/* ORDER SUMMARY */}
          <div className="section">
            <div className="sectionHeader">
              <b>YOUR CREATION</b>
              <span>3D4U</span>
            </div>

            <div className="summary">
              <strong>
                {SHADES[shade]} + {BASES[base]}
              </strong>

              <small>
                Shade: {selectedShadeColor.name}
                {" · "}
                Base: {selectedBaseColor.name}
              </small>

              {activeName && (
                <small>
                  Personalized: {activeName}
                </small>
              )}
            </div>

            <button
              type="button"
              className="primary"
              disabled={sending}
              onClick={sendMyOrder}
            >
              {sending
                ? "PREPARING ORDER..."
                : "SEND MY ORDER"}
            </button>

            <p
              style={{
                fontSize: "12px",
                color: "#999999",
                marginTop: "12px",
                lineHeight: 1.7,
              }}
            >
              Your order details will be copied
              automatically before Instagram opens.
              Paste the message and press Send.
              Your order is not submitted until
              you send the Instagram message.
            </p>

            {orderCopied && (
              <p
                role="status"
                style={{
                  fontSize: "12px",
                  color: "#A5D6A7",
                  marginTop: "12px",
                  lineHeight: 1.7,
                }}
              >
                Order copied! Paste it into your
                Instagram conversation with @3d___4u.
              </p>
            )}

            {orderError && (
              <div
                role="alert"
                style={{
                  marginTop: "15px",
                  padding: "14px",
                  border: "1px solid #774444",
                  color: "#FF9999",
                  fontSize: "12px",
                  lineHeight: 1.7,
                }}
              >
                {orderError}
              </div>
            )}

            <p className="fineprint">
              Designed by you. Made by 3D4U.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
