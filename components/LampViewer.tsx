
"use client";

import { Suspense, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";

// ======================================
// 3D4U LAMP MODELS
// ======================================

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

// Model alignment
const BASE_HEIGHTS = [0.3551, 0.345, 0.3449];

// Smaller number raises the shade
const SHADE_OVERLAP = 0.10;

// ======================================
// TRANSLUCENT FILAMENT SETTINGS
// ======================================

// Approximate visual transparency
// 1.00 = completely opaque

const TRANSLUCENT_OPACITY: Record<string, number> = {
  "#F5F5F5": 0.65, // Translucent Clear
  "#929497": 0.78, // Translucent Gray
  "#61B0FF": 0.75, // Translucent Light Blue
  "#FF911A": 0.75, // Translucent Orange
};

function getOpacity(hex: string): number {
  return TRANSLUCENT_OPACITY[hex.toUpperCase()] ?? 1;
}

// ======================================
// TYPES
// ======================================

type LampProps = {
  base: number;
  shade: number;
  baseColor: string;
  shadeColor: string;
};

type PartProps = {
  url: string;
  color: string;
  type: "base" | "shade";
};

// ======================================
// NEUTRAL 3D-PRINTED MATERIALS
// ======================================

function Part({ url, color, type }: PartProps) {
  const { scene } = useGLTF(url);

  const model = useMemo(() => {
    const copy = scene.clone(true);

    const opacity = getOpacity(color);
    const isTranslucent = opacity < 1;

    copy.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      // Keep each component's geometry independent.
      const geometry = object.geometry.clone();

      // Preserve imported surface normals when present.
      // These may contain important fluted details.
      if (!geometry.hasAttribute("normal")) {
        geometry.computeVertexNormals();
      }

      object.geometry = geometry;

      const material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),

        // Matte 3D-printed filament finish
        roughness: type === "shade" ? 0.76 : 0.84,
        metalness: 0,

        // Both sides of the printed shell
        side: THREE.DoubleSide,

        // Transparency for translucent colors only
        transparent: isTranslucent,
        opacity,
        depthWrite: !isTranslucent,

        // No warm glow or simulated bulb
        emissive: new THREE.Color("#000000"),
        emissiveIntensity: 0,

        clearcoat: 0,
      });

      object.material = material;

      // No strong directional shadows
      object.castShadow = false;
      object.receiveShadow = false;

      // Helpful for transparent part ordering
      object.renderOrder = isTranslucent
        ? type === "shade" ? 2 : 1
        : 0;
    });

    return copy;
  }, [scene, color, type]);

  // Dispose only cloned resources.
  useEffect(() => {
    return () => {
      model.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;

        object.geometry.dispose();

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => material.dispose());
      });
    };
  }, [model]);

  return <primitive object={model} />;
}

// ======================================
// ASSEMBLE LAMP
// ======================================

function Assembly({
  base,
  shade,
  baseColor,
  shadeColor,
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

      {/* NEUTRAL AMBIENT FILL */}
      <ambientLight
        color="#ffffff"
        intensity={0.5}
      />

      <hemisphereLight
        args={["#ffffff", "#c8c8c8", 0.45]}
      />

      {/* BALANCED WHITE STUDIO LIGHTING */}
      {/* These lights reveal geometry without */}
      {/* producing strong cast shadows. */}

      <directionalLight
        position={[3, 2.5, 2]}
        color="#ffffff"
        intensity={1.25}
        castShadow={false}
      />

      <directionalLight
        position={[-3, 2, -1]}
        color="#ffffff"
        intensity={0.95}
        castShadow={false}
      />

      <directionalLight
        position={[0, 2.5, -3]}
        color="#ffffff"
        intensity={0.65}
        castShadow={false}
      />

      {/* NO INTERNAL BULB */}
      {/* NO WARM EMISSIVE LIGHT */}
      {/* NO FLOOR OR VISIBLE HORIZON */}

      <Suspense fallback={null}>
        <Assembly
          base={base}
          shade={shade}
          baseColor={baseColor}
          shadeColor={shadeColor}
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

// PRELOAD MODELS
BASE_FILES.forEach((url) => useGLTF.preload(url));
SHADE_FILES.forEach((url) => useGLTF.preload(url));
