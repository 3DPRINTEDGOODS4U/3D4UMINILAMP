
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

const BASE_COLORS = [
  ...COMMON_COLORS,
  ...BASE_ONLY_COLORS,
];

// ======================================
// YOUR EXISTING SHAPES
// ======================================

const BASES = [
  "CONE",
  "CYLINDER",
  "CLOUD",
];

const SHADES = [
  "3TREE",
  "2TREE",
  "2TOTEM",
  "3TOTEM",
  "HONEYCOMB",
];

// ======================================
// MAIN CONFIGURATOR
// ======================================

export default function Home() {
  const [base, setBase] = useState(0);
  const [shade, setShade] = useState(0);

  const [baseColor, setBaseColor] = useState(16);
  const [shadeColor, setShadeColor] = useState(2);

  // PERSONALIZATION OFF BY DEFAULT
  const [
    personalizationEnabled,
    setPersonalizationEnabled,
  ] = useState(false);

  const [
    personalizedName,
    setPersonalizedName,
  ] = useState("");

  const [copied, setCopied] = useState(false);

  const selectedBaseColor = BASE_COLORS[baseColor];
  const selectedShadeColor = SHADE_COLORS[shadeColor];

  // The 3D viewer only receives the name
  // when personalization is switched ON.
  const activeName = personalizationEnabled
    ? personalizedName.trim()
    : "";

  // ======================================
  // COPY CONFIGURATION
  // ======================================

  async function copyConfiguration() {
    const summary = [
      "3D4U PRINTED GOODS",
      "MY CUSTOM LAMP",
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
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      alert("Unable to copy configuration.");
    }
  }

  return (
    <main>

      {/* =================================
          WEBSITE HEADER
      ================================= */}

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

        {/* =================================
            INTERACTIVE 3D VIEWER
        ================================= */}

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

            <span>
              3D4U / PRODUCT PREVIEW
            </span>
          </div>

        </section>

        {/* =================================
            CONFIGURATOR PANEL
        ================================= */}

        <section className="panel">

          <div className="eyebrow">
            3D4U PRINTED GOODS
          </div>

          <h1>Make it yours.</h1>

          <p className="intro">
            Mix shapes, combine colors, and create
            a lamp that feels like you.
          </p>

          {/* 01 - CHOOSE SHADE */}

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
                    setCopied(false);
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
                    setCopied(false);
                  }}
                  title={color.name}
                  aria-label={`Shade color ${color.name}`}
                  aria-pressed={shadeColor === index}
                  style={{
                    flexShrink: 0,
                  }}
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

          {/* 03 - CHOOSE BASE */}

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
                    setCopied(false);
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
                    setCopied(false);
                  }}
                  title={color.name}
                  aria-label={`Base color ${color.name}`}
                  aria-pressed={baseColor === index}
                  style={{
                    flexShrink: 0,
                  }}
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

          {/* =================================
              05 - PERSONALIZATION
          ================================= */}

          <div className="section">

            <div className="sectionHeader">
              <b>05 / PERSONALIZE YOUR LAMP</b>

              <span>
                {personalizationEnabled
                  ? "ON"
                  : "OFF"}
              </span>
            </div>

            {/* ON/OFF TOGGLE */}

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
              <span>
                Add a personalized name
              </span>

              <input
                type="checkbox"
                checked={personalizationEnabled}
                onChange={(event) => {
                  setPersonalizationEnabled(
                    event.target.checked
                  );

                  setCopied(false);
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

            {/* NAME INPUT ONLY WHEN ON */}

            {personalizationEnabled && (
              <div
                style={{
                  marginTop: "20px",
                }}
              >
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
                    setPersonalizedName(
                      event.target.value
                    );

                    setCopied(false);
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

                <p
                  style={{
                    fontSize: "11px",
                    color: "#999999",
                    lineHeight: 1.7,
                    marginTop: "6px",
                  }}
                >
                  Your lettering automatically adjusts
                  to fit your selected cover.
                  Rotate the lamp underneath to view it.
                </p>

              </div>
            )}
          </div>

          {/* =================================
              CONFIGURATION SUMMARY
          ================================= */}

          <div className="section">
            <div className="sectionHeader">
              <b>YOUR CREATION</b>
              <span>3D4U</span>
            </div>

            <div className="summary">
              <strong>
                {SHADES[shade]}
                {" + "}
                {BASES[base]}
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

            <button
              type="button"
              className="primary"
              onClick={copyConfiguration}
            >
              {copied
                ? "CONFIGURATION COPIED ✓"
                : "COPY MY CONFIGURATION"}
            </button>

            <p className="fineprint">
              Designed by you. Made by 3D4U.
            </p>
          </div>

        </section>

      </div>
    </main>
  );
}
