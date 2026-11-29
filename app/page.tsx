
"use client";

import { useState } from "react";
import LampViewer from "../components/LampViewer";

// ======================================
// SHADE COLORS — 17 AVAILABLE
// ======================================

const SHADE_COLORS = [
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

// ======================================
// BASE COLORS — 21 AVAILABLE
// ======================================

const BASE_COLORS = [
  { name: "Translucent Clear", hex: "#F5F5F5" },
  { name: "Very Peri", hex: "#6667AB" },
  { name: "Fire Engine Red", hex: "#912835" },
  { name: "Orange", hex: "#FF821B" },
  { name: "Light Brown", hex: "#C99367" },
  { name: "Gold", hex: "#EDA10F" },
  { name: "Peak Green", hex: "#38D844" },
  { name: "Pine Green", hex: "#43634E" },
  { name: "Bone White", hex: "#C7B494" },
  { name: "White", hex: "#E3E4D4" },
  { name: "Black", hex: "#272729" },
  { name: "Translucent Gray", hex: "#929497" },
  { name: "Raspberry Blue", hex: "#5472D0" },
  { name: "Muted Terracotta", hex: "#C06443" },
  { name: "Hot Pink", hex: "#FF38A0" },
  { name: "Arctic Teal", hex: "#61BCC3" },
  { name: "Sakura Pink", hex: "#E8AFCF" },
  { name: "Yellow", hex: "#FCE300" },
  { name: "Blue", hex: "#001489" },
  { name: "Translucent Light Blue", hex: "#61B0FF" },
  { name: "Translucent Orange", hex: "#FF911A" },
];

// ======================================
// YOUR CUSTOM SHAPE NAMES
// ======================================

const BASES = [
  { name: "CONE" },
  { name: "CYLINDER" },
  { name: "CLOUD" },
];

const SHADES = [
  { name: "3TREE" },
  { name: "2TREE" },
  { name: "2TOTEM" },
  { name: "3TOTEM" },
  { name: "HONEYCOMB" },
];

// ======================================
// MAIN CONFIGURATOR
// ======================================

export default function Home() {
  const [base, setBase] = useState(0);
  const [shade, setShade] = useState(0);

  const [baseColor, setBaseColor] = useState(8);
  const [shadeColor, setShadeColor] = useState(2);

  const [lit, setLit] = useState(true);
  const [copied, setCopied] = useState(false);

  const selectedBaseColor = BASE_COLORS[baseColor];
  const selectedShadeColor = SHADE_COLORS[shadeColor];

  async function copyConfiguration() {
    const summary = [
      "3D4U Printed Goods",
      "My Custom Lamp",
      "",
      `Shade: ${SHADES[shade].name}`,
      `Shade Color: ${selectedShadeColor.name}`,
      `Shade HEX: ${selectedShadeColor.hex}`,
      "",
      `Base: ${BASES[base].name}`,
      `Base Color: ${selectedBaseColor.name}`,
      `Base HEX: ${selectedBaseColor.hex}`,
      "",
      `Light: ${lit ? "ON" : "OFF"}`,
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
              lit={lit}
            />
          </div>

          <div className="visualBottom">
            <span>
              DRAG TO ROTATE · SCROLL TO ZOOM
            </span>

            <button
              type="button"
              className="textButton"
              onClick={() => setLit(!lit)}
            >
              LIGHT {lit ? "ON ●" : "OFF ○"}
            </button>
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

          {/* 01 — SHADE SHAPE */}
          <div className="section">
            <div className="sectionHeader">
              <b>01 / CHOOSE YOUR SHADE</b>
              <span>{SHADES[shade].name}</span>
            </div>

            <div className="optionGrid">
              {SHADES.map((item, index) => (
                <button
                  key={item.name}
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
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 02 — SHADE COLOR */}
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

          {/* 03 — BASE SHAPE */}
          <div className="section">
            <div className="sectionHeader">
              <b>03 / CHOOSE YOUR BASE</b>
              <span>{BASES[base].name}</span>
            </div>

            <div className="optionGrid">
              {BASES.map((item, index) => (
                <button
                  key={item.name}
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
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 04 — BASE COLOR */}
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

          {/* CONFIGURATION SUMMARY */}
          <div className="section">
            <div className="sectionHeader">
              <b>YOUR CREATION</b>
              <span>3D4U</span>
            </div>

            <div className="summary">
              <strong>
                {SHADES[shade].name}
                {" + "}
                {BASES[base].name}
              </strong>

              <small>
                Shade: {selectedShadeColor.name}
                {" · "}
                Base: {selectedBaseColor.name}
              </small>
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
