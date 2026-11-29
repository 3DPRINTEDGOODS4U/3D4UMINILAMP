
"use client";

import { useState } from "react";
import LampViewer from "../components/LampViewer";

// =====================================
// FILAMENT COLORS
// =====================================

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
const INSTAGRAM_PROFILE = "https://www.instagram.com/3d___4u/";

// =====================================
// MAIN PAGE
// =====================================

export default function Home() {
  const [base, setBase] = useState(0);
  const [shade, setShade] = useState(0);
  const [baseColor, setBaseColor] = useState(16);
  const [shadeColor, setShadeColor] = useState(2);

  const [personalizationEnabled, setPersonalizationEnabled] =
    useState(false);

  const [personalizedName, setPersonalizedName] =
    useState("");

  const [preparing, setPreparing] = useState(false);
  const [orderReady, setOrderReady] = useState(false);
  const [orderMessage, setOrderMessage] = useState("");
  const [orderError, setOrderError] = useState("");

  const selectedBaseColor = BASE_COLORS[baseColor];
  const selectedShadeColor = SHADE_COLORS[shadeColor];

  const activeName = personalizationEnabled
    ? personalizedName.trim()
    : "";

  function configurationChanged() {
    setOrderReady(false);
    setOrderError("");
    setOrderMessage("");
  }

  function getOrderDetails() {
    return [
      "3D4U PRINTED GOODS",
      "CUSTOM MINI LAMP ORDER",
      "",
      `Shade: ${SHADES[shade]}`,
      `Shade Color: ${selectedShadeColor.name}`,
      `Shade HEX: ${selectedShadeColor.hex}`,
      "",
      `Base: ${BASES[base]}`,
      `Base Color: ${selectedBaseColor.name}`,
      `Base HEX: ${selectedBaseColor.hex}`,
      "",
      `Personalization: ${activeName || "None"}`,
      `Deboss Depth: ${activeName ? "2 mm" : "N/A"}`,
      "",
      "Please confirm the price and availability.",
    ].join("\n");
  }

  // =====================================
  // GENERATE ORDER IMAGE
  // =====================================

  async function sendMyOrder() {
    if (preparing) return;

    setPreparing(true);
    setOrderReady(false);
    setOrderError("");

    try {
      // The viewer is the WebGL canvas.
      const viewer = document.querySelector<HTMLCanvasElement>(
        ".canvas canvas"
      );

      if (!viewer) {
        throw new Error("The 3D lamp viewer is not available.");
      }

      const details = getOrderDetails();

      const width = 1200;
      const height = 1450;

      const image = document.createElement("canvas");
      image.width = width;
      image.height = height;

      const ctx = image.getContext("2d");

      if (!ctx) {
        throw new Error("Unable to create order image.");
      }

      // Background
      ctx.fillStyle = "#080808";
      ctx.fillRect(0, 0, width, height);

      // Header
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 46px Arial";
      ctx.fillText("3D4U PRINTED GOODS", 64, 85);

      ctx.fillStyle = "#BCA681";
      ctx.font = "22px Arial";
      ctx.fillText("YOUR CUSTOM MINI LAMP", 65, 127);

      // Capture the current camera angle.
      const imageX = 65;
      const imageY = 160;
      const imageWidth = 1070;
      const imageHeight = 790;

      ctx.fillStyle = "#000000";
      ctx.fillRect(
        imageX,
        imageY,
        imageWidth,
        imageHeight
      );

      // Fit the viewer without distortion.
      const scale = Math.min(
        imageWidth / viewer.width,
        imageHeight / viewer.height
      );

      const drawWidth = viewer.width * scale;
      const drawHeight = viewer.height * scale;

      ctx.drawImage(
        viewer,
        imageX + (imageWidth - drawWidth) / 2,
        imageY + (imageHeight - drawHeight) / 2,
        drawWidth,
        drawHeight
      );

      // Separator
      ctx.fillStyle = "#333333";
      ctx.fillRect(65, 980, 1070, 2);

      // Order details in two columns.
      const leftX = 65;
      const rightX = 655;

      function label(
        text: string,
        x: number,
        y: number
      ) {
        ctx!.font = "20px Arial";
        ctx!.fillStyle = "#999999";
        ctx!.fillText(text, x, y);
      }

      function value(
        text: string,
        x: number,
        y: number
      ) {
        ctx!.font = "bold 30px Arial";
        ctx!.fillStyle = "#FFFFFF";
        ctx!.fillText(text, x, y);
      }

      label("SHADE", leftX, 1035);
      value(SHADES[shade], leftX, 1075);

      label("SHADE COLOR", rightX, 1035);
      value(selectedShadeColor.name, rightX, 1075);

      label("BASE", leftX, 1145);
      value(BASES[base], leftX, 1185);

      label("BASE COLOR", rightX, 1145);
      value(selectedBaseColor.name, rightX, 1185);

      label("PERSONALIZATION", leftX, 1255);
      value(activeName || "NONE", leftX, 1295);

      label("LETTERING", rightX, 1255);
      value(
        activeName ? "2 MM DEBOSSED" : "NONE",
        rightX,
        1295
      );

      ctx.fillStyle = "#333333";
      ctx.fillRect(65, 1340, 1070, 2);

      ctx.fillStyle = "#BCA681";
      ctx.font = "23px Arial";
      ctx.fillText(
        "DESIGNED BY YOU. MADE BY 3D4U.",
        65,
        1395
      );

      // Convert image into a downloadable PNG.
      const blob = await new Promise<Blob>(
        (resolve, reject) => {
          image.toBlob((result) => {
            if (result) {
              resolve(result);
            } else {
              reject(new Error("Unable to export PNG."));
            }
          }, "image/png");
        }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `3D4U-${SHADES[shade]}-${BASES[base]}-ORDER.png`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 15000);

      // Copy the detailed order text.
      let copied = false;

      try {
        await navigator.clipboard.writeText(details);
        copied = true;
      } catch {
        copied = false;
      }

      setOrderMessage(
        copied
          ? "Your order image has been downloaded and the details copied. Open Instagram, attach the image, paste your details, and send."
          : "Your order image has been downloaded. Copy the details below, then attach the image and send both through Instagram."
      );

      setOrderReady(true);
    } catch (error) {
      console.error(error);

      setOrderError(
        "Could not capture your lamp. Please refresh the page and try again."
      );
    } finally {
      setPreparing(false);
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

        {/* CONFIGURATION PANEL */}
        <section className="panel">
          <div className="eyebrow">
            3D4U PRINTED GOODS
          </div>

          <h1>Make it yours.</h1>

          <p className="intro">
            Mix shapes, combine colors, and create
            a lamp that feels like you.
          </p>

          {/* 01 SHADE */}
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
                    configurationChanged();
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

          {/* 02 SHADE COLOR */}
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
                    configurationChanged();
                  }}
                  title={color.name}
                  aria-label={`Shade color ${color.name}`}
                  aria-pressed={shadeColor === index}
                  style={{ flexShrink: 0 }}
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

          {/* 03 BASE */}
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
                    configurationChanged();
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

          {/* 04 BASE COLOR */}
          <div className="section">
            <div className="sectionHeader">
              <b>04 / BASE COLOR</b>
              <span>{selectedBaseColor.name}</span>
            </div>

            <div
              className="swatches"
              style={{
                display: "flex",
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
                    configurationChanged();
                  }}
                  title={color.name}
                  aria-label={`Base color ${color.name}`}
                  aria-pressed={baseColor === index}
                  style={{ flexShrink: 0 }}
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

          {/* 05 PERSONALIZATION */}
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
                color: "#eeeeee",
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
                  configurationChanged();
                }}
                style={{
                  width: "22px",
                  height: "22px",
                  accentColor: "#eeeeee",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              />
            </label>

            {personalizationEnabled && (
              <div style={{ marginTop: "20px" }}>
                <label
                  htmlFor="lamp-name"
                  style={{
                    display: "block",
                    fontSize: "12px",
                    color: "#999999",
                    marginBottom: "10px",
                  }}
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
                    setPersonalizedName(event.target.value);
                    configurationChanged();
                  }}
                  style={{
                    boxSizing: "border-box",
                    width: "100%",
                    padding: "16px",
                    fontSize: "15px",
                    fontFamily: "inherit",
                    background: "#141414",
                    color: "#ffffff",
                    border: "1px solid #444444",
                    borderRadius: "4px",
                    outlineOffset: "3px",
                  }}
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
                  Debossed name: {activeName}
                </small>
              )}
            </div>

            {/* NEW ORDER BUTTON */}
            <button
              type="button"
              className="primary"
              onClick={sendMyOrder}
              disabled={preparing}
            >
              {preparing
                ? "PREPARING YOUR ORDER..."
                : "SEND MY ORDER"}
            </button>

            {orderError && (
              <p
                role="alert"
                style={{
                  color: "#FF7777",
                  fontSize: "12px",
                  marginTop: "14px",
                }}
              >
                {orderError}
              </p>
            )}

            {orderReady && (
              <div
                style={{
                  marginTop: "20px",
                  padding: "18px",
                  border: "1px solid #444444",
                  borderRadius: "5px",
                }}
              >
                <p
                  style={{
                    fontSize: "13px",
                    lineHeight: 1.6,
                    color: "#eeeeee",
                    marginBottom: "16px",
                  }}
                >
                  {orderMessage}
                </p>

                <a
                  href={INSTAGRAM_DM}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "block",
                    padding: "15px",
                    background: "#eeeeee",
                    color: "#111111",
                    textAlign: "center",
                    textDecoration: "none",
                    fontWeight: "bold",
                    fontSize: "12px",
                    letterSpacing: "1px",
                  }}
                >
                  OPEN INSTAGRAM DM
                </a>

                <a
                  href={INSTAGRAM_PROFILE}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "block",
                    color: "#aaaaaa",
                    textAlign: "center",
                    marginTop: "12px",
                    fontSize: "12px",
                  }}
                >
                  Visit @3d___4u profile
                </a>

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        getOrderDetails()
                      );
                      setOrderMessage(
                        "Order details copied! Attach the downloaded image and paste the text into Instagram."
                      );
                    } catch {
                      setOrderMessage(
                        "Please copy the order details shown below manually."
                      );
                    }
                  }}
                  style={{
                    display: "block",
                    marginTop: "14px",
                    width: "100%",
                    padding: "12px",
                    color: "#FFFFFF",
                    background: "transparent",
                    border: "1px solid #555555",
                    cursor: "pointer",
                  }}
                >
                  COPY ORDER DETAILS AGAIN
                </button>

                <pre
                  style={{
                    color: "#aaaaaa",
                    fontFamily: "monospace",
                    fontSize: "11px",
                    lineHeight: 1.7,
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                    marginTop: "16px",
                  }}
                >
                  {getOrderDetails()}
                </pre>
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
