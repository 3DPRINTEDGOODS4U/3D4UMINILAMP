
"use client";

import { Suspense, useMemo, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";

// =====================================
// 3D4U MODELS
// =====================================

const BASE_FILES = [
  "/models/base-01.glb",
  "/models/base-02.glb",
  "/models/base-03.glb",
];

const SHADE_FILES = [
  "/models/shade-01.glb",
  "/models/shade-02.glb",
  "/models/shade-03.glb",
  "/models/shade-04.glb",
  "/models/shade-05.glb",
];

const BASE_HEIGHTS = [0.3551, 0.345, 0.3449];

// Smaller value raises the shade
const SHADE_OVERLAP = 0.10;

// =====================================
// TRANSLUCENT FILAMENT SETTINGS
// =====================================

// Colors are identified using your exact HEX codes.
// This works with your existing app/page.tsx.

const TRANSLUCENT_COLORS: Record<string, number> = {
  "#F5F5F5": 0.65, // Translucent Clear
  "#929497": 0.78, // Translucent Gray
  "#61B0FF": 0.75, // Translucent Light Blue
  "#FF911A": 0.75, // Translucent Orange
};

function getOpacity(hex: string) {
  return TRANSLUCENT_COLORS[hex.toUpperCase()] ?? 1;
}

type LampProps = {
  base: number;
  shade: number;
  baseColor: string;
  shadeColor: string;
  lit: boolean;
};

type PartProps = {
  url: string;
  color: string;
  glow?: boolean;
  type: "base" | "shade";
};

// =====================================
// 3D PRINTED LAMP MATERIALS
// =====================================

function Part({
  url,
  color,
  glow = false,
  type,
}: PartProps) {
  const { scene } = useGLTF(url);

  const model = useMemo(() => {
    const copy = scene.clone(true);

    const isShade = type === "shade";
    const opacity = getOpacity(color);
    const translucent = opacity < 1;

    copy.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;

      const geometry = item.geometry.clone();
      geometry.computeVertexNormals();

      item.geometry = geometry;

      const material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),

        roughness: isShade ? 0.78 : 0.86,
        metalness: 0,

        side: THREE.DoubleSide,

        // Transparency only for translucent colors
        transparent: translucent,
        opacity: opacity,

        // Helps avoid some rendering artifacts
        depthWrite: !translucent,

        // Subtle warm glow for illuminated shades
        emissive: new THREE.Color("#FFC98C"),
        emissiveIntensity:
          isShade && glow ? 0.18 : 0,

        clearcoat: 0,
      });

      item.material = material;

      item.castShadow = false;
      item.receiveShadow = false;

      // Helps overlapping transparent surfaces
      if (translucent) {
        item.renderOrder = isShade ? 2 : 1;
      }
    });

    return copy;
  }, [scene, color, glow, type]);

  useEffect(() => {
    return () => {
      model.traverse((item) => {
        if (item instanceof THREE.Mesh) {
          item.geometry.dispose();

          const materials = Array.isArray(item.material)
            ? item.material
            : [item.material];

          materials.forEach((material) => {
            material.dispose();
          });
        }
      });
    };
  }, [model]);

  return <primitive object={model} />;
}

// =====================================
// ASSEMBLE BASE AND SHADE
// =====================================

function Assembly({
  base,
  shade,
  baseColor,
  shadeColor,
  lit,
}: LampProps) {
  const baseHeight = BASE_HEIGHTS[base];

  return (
    <group>
      <Part
        url={BASE_FILES[base]}
        color={baseColor}
        type="base"
      />

      <group
        position={[
          0,
          baseHeight - SHADE_OVERLAP,
          0,
        ]}
      >
        <Part
          url={SHADE_FILES[shade]}
          color={shadeColor}
          glow={lit}
          type="shade"
        />

        {/* INTERNAL WARM LAMP LIGHT */}
        {lit && (
          <pointLight
            position={[0, 0.32, 0]}
            color="#FFD5A0"
            intensity={2.5}
            distance={1.8}
            decay={2}
            castShadow={false}
          />
        )}
      </group>
    </group>
  );
}

// =====================================
// MAIN 3D VIEWER
// =====================================

export default function LampViewer({
  base,
  shade,
  baseColor,
  shadeColor,
  lit,
}: LampProps) {
  return (
    <Canvas
      camera={{
        position: [2.4, 1.65, 2.85],
        fov: 35,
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

      {/* SOFT, BALANCED STUDIO LIGHTING */}
      <ambientLight intensity={0.45} />

      <hemisphereLight
        args={["#FFFFFF", "#A8A8A8", 0.55]}
      />

      {/* GRAZING LIGHTS FOR FLUTED DETAILS */}
      <directionalLight
        position={[3, 2, 1]}
        intensity={1.5}
        castShadow={false}
      />

      <directionalLight
        position={[-3, 2, -1]}
        intensity={1.1}
        castShadow={false}
      />

      <directionalLight
        position={[0, 2, -3]}
        intensity={0.7}
        castShadow={false}
      />

      {/* NO VISIBLE FLOOR OR BACKGROUND EDGES */}

      <Suspense fallback={null}>
        <Assembly
          base={base}
          shade={shade}
          baseColor={baseColor}
          shadeColor={shadeColor}
          lit={lit}
        />
      </Suspense>

      <OrbitControls
        target={[0, 0.53, 0]}
        minDistance={1.35}
        maxDistance={5}
        enablePan={false}
        maxPolarAngle={Math.PI / 2}
      />
    </Canvas>
  );
}

// PRELOAD YOUR MODELS
BASE_FILES.forEach((url) => useGLTF.preload(url));
SHADE_FILES.forEach((url) => useGLTF.preload(url));
