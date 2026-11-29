
"use client";

import { Suspense, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import {
  OrbitControls,
  Text,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";

// ======================================
// 3D4U BASE MODELS
// ======================================

const BASE_FILES = [
  "/models/base-01.glb",
  "/models/base-02.glb",
  "/models/base-03.glb",
];

// ======================================
// 3D4U SHADE MODELS
// ======================================

const SHADE_FILES = [
  "/models/shade-01.glb",
  "/models/shade-02.glb",
  "/models/shade-03.glb",
  "/models/shade-04.glb",
  "/models/shade-05.glb",
];

// ======================================
// AUTOMATIC BOTTOM COVERS
// ======================================

const COVER_FILES = [
  "/models/cone-cover.glb",
  "/models/cylinder-cloud-cover.glb",
  "/models/cylinder-cloud-cover.glb",
];

// ======================================
// MODEL ALIGNMENT
// ======================================

const BASE_HEIGHTS = [0.3551, 0.345, 0.3449];

const SHADE_OVERLAP = 0.10;

// Bottom cover horizontal orientation
const COVER_ROTATION: [number, number, number] = [
  Math.PI / 2,
  0,
  0,
];

const COVER_VERTICAL_OFFSET = 0;

// Text positioning relative to the cover
const COVER_THICKNESS = [
  0.00432,
  0.00851,
  0.00851,
];

// Your uploaded font
const FONT_URL = "/fonts/UniNeue-Trial-Bold.ttf";

// ======================================
// TRANSLUCENT FILAMENT COLORS
// ======================================

const TRANSLUCENT_OPACITY: Record<string, number> = {
  "#F5F5F5": 0.65,
  "#929497": 0.78,
  "#61B0FF": 0.75,
  "#FF911A": 0.75,
};

function opacityFor(hex: string): number {
  return TRANSLUCENT_OPACITY[hex.toUpperCase()] ?? 1;
}

// Choose contrasting lettering color
function letteringColor(hex: string): string {
  const color = new THREE.Color(hex);

  const brightness =
    color.r * 0.2126 +
    color.g * 0.7152 +
    color.b * 0.0722;

  return brightness < 0.35
    ? "#FFFFFF"
    : "#252525";
}

// ======================================
// TYPES
// ======================================

type LampProps = {
  base: number;
  shade: number;
  baseColor: string;
  shadeColor: string;
  personalizedName: string;
};

type PartProps = {
  url: string;
  color: string;
  type: "base" | "shade" | "cover";
};

// ======================================
// REALISTIC 3D PRINTED MATERIALS
// ======================================

function Part({
  url,
  color,
  type,
}: PartProps) {
  const { scene } = useGLTF(url);

  const model = useMemo(() => {
    const copy = scene.clone(true);

    const opacity = opacityFor(color);
    const translucent = opacity < 1;

    copy.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const geometry = object.geometry.clone();

      if (!geometry.getAttribute("normal")) {
        geometry.computeVertexNormals();
      }

      object.geometry = geometry;

      object.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),

        roughness: type === "shade" ? 0.76 : 0.84,
        metalness: 0,

        side: THREE.DoubleSide,

        transparent: translucent,
        opacity: opacity,
        depthWrite: !translucent,

        emissive: new THREE.Color("#000000"),
        emissiveIntensity: 0,
      });

      object.castShadow = false;
      object.receiveShadow = false;

      object.renderOrder = translucent
        ? type === "shade"
          ? 2
          : 1
        : 0;
    });

    return copy;
  }, [scene, color, type]);

  useEffect(() => {
    return () => {
      model.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;

        object.geometry.dispose();

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => {
          material.dispose();
        });
      });
    };
  }, [model]);

  return <primitive object={model} />;
}

// ======================================
// PERSONALIZED BOTTOM COVER
// ======================================

function BottomCover({
  base,
  baseColor,
  personalizedName,
}: {
  base: number;
  baseColor: string;
  personalizedName: string;
}) {
  const name = personalizedName.trim();

  return (
    <group
      position={[0, COVER_VERTICAL_OFFSET, 0]}
    >
      <group rotation={COVER_ROTATION}>

        {/* MATCHING BOTTOM COVER */}
        <Part
          url={COVER_FILES[base]}
          color={baseColor}
          type="cover"
        />

        {/* CUSTOM NAME ON UNDERSIDE */}
        {name.length > 0 && (
          <Text
            font={FONT_URL}
            position={[
              0,
              0,
              COVER_THICKNESS[base] + 0.002,
            ]}
            fontSize={0.045}
            maxWidth={base === 0 ? 0.40 : 0.33}
            anchorX="center"
            anchorY="middle"
            textAlign="center"
            color={letteringColor(baseColor)}
            material-toneMapped={false}
            material-depthTest={false}
            renderOrder={10}
          >
            {name}
          </Text>
        )}

      </group>
    </group>
  );
}

// ======================================
// COMPLETE LAMP ASSEMBLY
// ======================================

function Assembly({
  base,
  shade,
  baseColor,
  shadeColor,
  personalizedName,
}: LampProps) {
  return (
    <group>

      {/* BASE */}
      <Part
        url={BASE_FILES[base]}
        color={baseColor}
        type="base"
      />

      {/* PERMANENT BOTTOM COVER AND NAME */}
      <BottomCover
        base={base}
        baseColor={baseColor}
        personalizedName={personalizedName}
      />

      {/* INTERCHANGEABLE SHADE */}
      <group
        position={[
          0,
          BASE_HEIGHTS[base] - SHADE_OVERLAP,
          0,
        ]}
      >
        <Part
          url={SHADE_FILES[shade]}
          color={shadeColor}
          type="shade"
        />
      </group>

    </group>
  );
}

// ======================================
// MAIN 3D VIEWER
// ======================================

export default function LampViewer({
  base,
  shade,
  baseColor,
  shadeColor,
  personalizedName,
}: LampProps) {
  return (
    <Canvas
      camera={{
        position: [2.4, 1.65, 2.85],
        fov: 35,
        near: 0.01,
        far: 100,
      }}
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        alpha: false,
      }}
    >

      {/* SEAMLESS BLACK BACKGROUND */}
      <color
        attach="background"
        args={["#000000"]}
      />

      {/* NEUTRAL STUDIO LIGHTING */}
      <ambientLight
        color="#FFFFFF"
        intensity={0.5}
      />

      <hemisphereLight
        args={["#FFFFFF", "#C8C8C8", 0.45]}
      />

      {/* LIGHTING TO REVEAL RIBS */}
      <directionalLight
        position={[3, 2.5, 2]}
        color="#FFFFFF"
        intensity={1.25}
      />

      <directionalLight
        position={[-3, 2, -1]}
        color="#FFFFFF"
        intensity={0.95}
      />

      <directionalLight
        position={[0, 2.5, -3]}
        color="#FFFFFF"
        intensity={0.65}
      />

      {/* LIGHT THE UNDERSIDE */}
      <directionalLight
        position={[0, -3, 1]}
        color="#FFFFFF"
        intensity={0.5}
      />

      {/* COMPLETE 3D LAMP */}
      <Suspense fallback={null}>
        <Assembly
          base={base}
          shade={shade}
          baseColor={baseColor}
          shadeColor={shadeColor}
          personalizedName={personalizedName}
        />
      </Suspense>

      {/* ROTATE ABOVE AND BELOW */}
      <OrbitControls
        target={[0, 0.35, 0]}
        minDistance={1.35}
        maxDistance={5}
        enablePan={false}
        minPolarAngle={0.01}
        maxPolarAngle={Math.PI - 0.01}
        enableDamping
        dampingFactor={0.08}
      />

    </Canvas>
  );
}

// ======================================
// PRELOAD MODELS
// ======================================

BASE_FILES.forEach((url) => useGLTF.preload(url));

SHADE_FILES.forEach((url) => useGLTF.preload(url));

[...new Set(COVER_FILES)].forEach((url) => {
  useGLTF.preload(url);
});
