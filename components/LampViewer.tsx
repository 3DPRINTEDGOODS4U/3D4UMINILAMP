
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

// AUTOMATIC BOTTOM COVER ASSIGNMENT
// CONE gets its own cover.
// CYLINDER and CLOUD share the same cover.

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

// Cover is aligned to the bottom of the base.
const COVER_VERTICAL_OFFSET = 0;
const COVER_ROTATION: [number, number, number] = [
  Math.PI / 2,
  0,
  0,
];

// ======================================
// TRANSLUCENT FILAMENT SETTINGS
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
  type: "base" | "shade" | "cover";
};

// ======================================
// 3D PRINTED MATERIALS
// ======================================

function Part({ url, color, type }: PartProps) {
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
        opacity,
        depthWrite: !translucent,
        emissive: new THREE.Color("#000000"),
        emissiveIntensity: 0,
        clearcoat: 0,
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

        materials.forEach((material) => material.dispose());
      });
    };
  }, [model]);

  return <primitive object={model} />;
}

// ======================================
// ASSEMBLE SHADE + BASE + BOTTOM COVER
// ======================================

function Assembly({
  base,
  shade,
  baseColor,
  shadeColor,
}: LampProps) {
  return (
    <group>
      {/* BASE */}
      <Part
        url={BASE_FILES[base]}
        color={baseColor}
        type="base"
      />

      {/* BOTTOM COVER — ALWAYS INCLUDED */}
      <group position={[0, COVER_VERTICAL_OFFSET, 0]}>
        <Part
          url={COVER_FILES[base]}
          color={baseColor}
          type="cover"
        />
      </group>

      {/* SHADE */}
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
        color="#ffffff"
        intensity={0.5}
      />

      <hemisphereLight
        args={["#ffffff", "#c8c8c8", 0.45]}
      />

      {/* LIGHTS TO REVEAL FLUTED DETAILS */}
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

      {/* COMPLETE ASSEMBLED LAMP */}
      <Suspense fallback={null}>
        <Assembly
          base={base}
          shade={shade}
          baseColor={baseColor}
          shadeColor={shadeColor}
        />
      </Suspense>

      {/* ROTATION AND ZOOM */}
    <OrbitControls
  target={[0, 0.35, 0]}
  minDistance={1.35}
  maxDistance={5}
  enablePan={false}
  minPolarAngle={0.01}
  maxPolarAngle={Math.PI - 0.01}
  enableDamping={true}
  dampingFactor={0.08}
/>
    </Canvas>
  );
}

// PRELOAD MODELS
BASE_FILES.forEach((url) => useGLTF.preload(url));
SHADE_FILES.forEach((url) => useGLTF.preload(url));

[...new Set(COVER_FILES)].forEach((url) =>
  useGLTF.preload(url)
);
