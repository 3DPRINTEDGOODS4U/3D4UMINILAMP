
"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";

import { Canvas, useLoader } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";

import * as THREE from "three";

import {
  Brush,
  Evaluator,
  SUBTRACTION,
} from "three-bvh-csg";

import { TTFLoader } from "three/examples/jsm/loaders/TTFLoader.js";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";

// =====================================
// 3D4U MODEL FILES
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

// CONE gets cone cover.
// CYLINDER and CLOUD share the other cover.
const COVER_FILES = [
  "/models/cone-cover.glb",
  "/models/cylinder-cloud-cover.glb",
  "/models/cylinder-cloud-cover.glb",
];

// =====================================
// MODEL ALIGNMENT
// =====================================

const BASE_HEIGHTS = [0.3551, 0.345, 0.3449];

const SHADE_OVERLAP = 0.10;

// Rotate cover into a horizontal position.
const COVER_ROTATION: [number, number, number] = [
  Math.PI / 2,
  0,
  0,
];

const COVER_VERTICAL_OFFSET = 0;

// =====================================
// PERSONALIZATION SETTINGS
// =====================================

// Your uploaded font.
const FONT_URL = "/fonts/UniNeue-Trial-Bold.ttf";

// All measurements below assume GLB units are meters.

// Actual recessed depth: 2 mm.
const DEBOSS_DEPTH = 0.002;

// Extra cutter travel outside the surface.
const CUTTER_OVERLAP = 0.001;

// Maximum lettering widths.
// CONE = 43 mm
// CYLINDER/CLOUD = 36 mm
const NAME_WIDTHS = [0.043, 0.036, 0.036];

// Maximum lettering height = 10 mm.
const NAME_MAX_HEIGHT = 0.010;

// =====================================
// TRANSLUCENT COLORS
// =====================================

const TRANSLUCENT_OPACITY: Record<string, number> = {
  "#F5F5F5": 0.65,
  "#929497": 0.78,
  "#61B0FF": 0.75,
  "#FF911A": 0.75,
};

function opacityFor(hex: string): number {
  return TRANSLUCENT_OPACITY[hex.toUpperCase()] ?? 1;
}

// =====================================
// MATERIALS
// =====================================

type MaterialType = "base" | "shade" | "cover";

function makeMaterial(
  color: string,
  type: MaterialType
): THREE.MeshPhysicalMaterial {
  const opacity = opacityFor(color);
  const translucent = opacity < 1;

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: type === "shade" ? 0.76 : 0.84,
    metalness: 0,
    side: THREE.DoubleSide,
    transparent: translucent,
    opacity,
    depthWrite: !translucent,
    emissive: new THREE.Color("#000000"),
    emissiveIntensity: 0,
  });
}

// =====================================
// TYPES
// =====================================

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
  type: "base" | "shade";
};

// =====================================
// STANDARD SHADE AND BASE
// =====================================

function Part({
  url,
  color,
  type,
}: PartProps) {
  const { scene } = useGLTF(url);

  const model = useMemo(() => {
    const copy = scene.clone(true);

    copy.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const geometry = object.geometry.clone();

      if (!geometry.getAttribute("normal")) {
        geometry.computeVertexNormals();
      }

      object.geometry = geometry;
      object.material = makeMaterial(color, type);

      object.castShadow = false;
      object.receiveShadow = false;

      object.renderOrder =
        opacityFor(color) < 1
          ? type === "shade" ? 2 : 1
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

// =====================================
// CREATE 3D LETTER CUTTER
// =====================================

function createNameCutter(
  name: string,
  font: Font,
  base: number,
  coverBounds: THREE.Box3
): THREE.BufferGeometry | null {
  const cutterDepth =
    DEBOSS_DEPTH + CUTTER_OVERLAP;

  const geometry = new TextGeometry(name, {
    font,
    size: NAME_MAX_HEIGHT,
    depth: cutterDepth,
    curveSegments: 6,
    bevelEnabled: false,
  });

  geometry.computeBoundingBox();

  if (!geometry.boundingBox) {
    geometry.dispose();
    return null;
  }

  const bounds = geometry.boundingBox;

  const textWidth =
    bounds.max.x - bounds.min.x;

  const textHeight =
    bounds.max.y - bounds.min.y;

  // Automatically reduce font size when necessary.
  const widthScale =
    NAME_WIDTHS[base] /
    Math.max(textWidth, 0.000001);

  const heightScale =
    NAME_MAX_HEIGHT /
    Math.max(textHeight, 0.000001);

  const scale = Math.min(
    1,
    widthScale,
    heightScale
  );

  // Scale X and Y only.
  // Keep the cutter depth at 3 mm,
  // giving a 2 mm recess with 1 mm overrun.
  geometry.scale(scale, scale, 1);

  geometry.computeBoundingBox();

  const fittedBounds = geometry.boundingBox!;

  // Center of cover.
  const coverCenterX =
    (coverBounds.min.x + coverBounds.max.x) / 2;

  const coverCenterY =
    (coverBounds.min.y + coverBounds.max.y) / 2;

  // Center of lettering.
  const nameCenterX =
    (fittedBounds.min.x + fittedBounds.max.x) / 2;

  const nameCenterY =
    (fittedBounds.min.y + fittedBounds.max.y) / 2;

  // In the original cover coordinates,
  // positive Z points toward the underside
  // after the X-axis rotation.
  //
  // Start 2 mm below the surface.
  const cutterStartZ =
    coverBounds.max.z - DEBOSS_DEPTH;

  geometry.translate(
    coverCenterX - nameCenterX,
    coverCenterY - nameCenterY,
    cutterStartZ
  );

  geometry.computeVertexNormals();

  return geometry;
}

// =====================================
// BUILD ACTUAL DEBOSSED COVER GEOMETRY
// =====================================

function createCarvedCover(
  sourceScene: THREE.Group,
  name: string,
  font: Font,
  base: number
) {
  const original = sourceScene.clone(true);
  original.updateMatrixWorld(true);

  const meshes: THREE.Mesh[] = [];

  original.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      meshes.push(object);
    }
  });

  const coverBounds = new THREE.Box3();

  // Measure the actual cover geometry.
  for (const mesh of meshes) {
    const geometry = mesh.geometry.clone();

    geometry.applyMatrix4(mesh.matrixWorld);
    geometry.computeBoundingBox();

    if (geometry.boundingBox) {
      coverBounds.union(geometry.boundingBox);
    }

    geometry.dispose();
  }

  const output = new THREE.Group();

  const generatedGeometries: THREE.BufferGeometry[] = [];

  const cutterGeometry =
    name.length > 0 && !coverBounds.isEmpty()
      ? createNameCutter(
          name,
          font,
          base,
          coverBounds
        )
      : null;

  const evaluator = new Evaluator();

  evaluator.attributes = [
    "position",
    "normal",
  ];

  evaluator.useGroups = false;

  for (const mesh of meshes) {
    const sourceGeometry = mesh.geometry.clone();

    sourceGeometry.applyMatrix4(mesh.matrixWorld);

    if (!sourceGeometry.getAttribute("normal")) {
      sourceGeometry.computeVertexNormals();
    }

    // Boolean evaluation only needs these
    // attributes for the cover.
    for (
      const attributeName of
      Object.keys(sourceGeometry.attributes)
    ) {
      if (
        attributeName !== "position" &&
        attributeName !== "normal"
      ) {
        sourceGeometry.deleteAttribute(attributeName);
      }
    }

    sourceGeometry.clearGroups();

    let finalGeometry: THREE.BufferGeometry =
      sourceGeometry;

    if (cutterGeometry) {
      try {
        const sourceBrush = new Brush(
          sourceGeometry
        );

        const cutterBrush = new Brush(
          cutterGeometry
        );

        sourceBrush.updateMatrixWorld(true);
        cutterBrush.updateMatrixWorld(true);

        // Subtract name-shaped solid from cover.
        const result = evaluator.evaluate(
          sourceBrush,
          cutterBrush,
          SUBTRACTION
        );

        finalGeometry = result.geometry.clone();

        if (finalGeometry !== sourceGeometry) {
          sourceGeometry.dispose();
        }
      } catch (error) {
        console.error(
          "Unable to carve cover:",
          error
        );

        // Keep the original cover visible
        // rather than hiding the lamp.
        finalGeometry = sourceGeometry;
      }
    }

    generatedGeometries.push(finalGeometry);

    // Keep each generated mesh in its
    // own coordinate space.
    const outputMesh = new THREE.Mesh(
      finalGeometry
    );

    output.add(outputMesh);
  }

  cutterGeometry?.dispose();

  return {
    group: output,

    dispose: () => {
      generatedGeometries.forEach((geometry) => {
        geometry.dispose();
      });
    },
  };
}

// =====================================
// LIVE PERSONALIZED BOTTOM COVER
// =====================================

function BottomCover({
  base,
  baseColor,
  personalizedName,
}: {
  base: number;
  baseColor: string;
  personalizedName: string;
}) {
  const { scene } = useGLTF(COVER_FILES[base]);

  // TTFLoader returns font data.
  const fontData = useLoader(
    TTFLoader,
    FONT_URL
  );

  // Convert TTF data to Three.js Font.
  const font = useMemo(
    () => new Font(fontData),
    [fontData]
  );

  const name = personalizedName
    .trim()
    .slice(0, 14);

  // Debounce heavy geometry work slightly.
  const [carvedName, setCarvedName] =
    useState(name);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setCarvedName(name);
    }, 180);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [name]);

  // Rebuild geometry when name or base changes.
  const carvedCover = useMemo(() => {
    return createCarvedCover(
      scene,
      carvedName,
      font,
      base
    );
  }, [scene, carvedName, font, base]);

  useEffect(() => {
    return () => {
      carvedCover.dispose();
    };
  }, [carvedCover]);

  // Same material for the entire cover,
  // including the recessed letter walls.
  const material = useMemo(
    () => makeMaterial(baseColor, "cover"),
    [baseColor]
  );

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <group
      position={[0, COVER_VERTICAL_OFFSET, 0]}
      rotation={COVER_ROTATION}
    >
      <group>
        {carvedCover.group.children.map(
          (child, index) => {
            const mesh = child as THREE.Mesh;

            return (
              <mesh
                key={index}
                geometry={mesh.geometry}
                material={material}
                castShadow={false}
                receiveShadow={false}
                renderOrder={
                  opacityFor(baseColor) < 1 ? 1 : 0
                }
              />
            );
          }
        )}
      </group>
    </group>
  );
}

// =====================================
// COMPLETE LAMP ASSEMBLY
// =====================================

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

      {/* ALWAYS-ATTACHED BOTTOM COVER */}
      <BottomCover
        base={base}
        baseColor={baseColor}
        personalizedName={personalizedName}
      />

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

// =====================================
// MAIN 3D VIEWER
// =====================================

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
      {/* BLACK BACKGROUND */}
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

      <directionalLight
        position={[3, 2.5, 2]}
        color="#FFFFFF"
        intensity={1.25}
        castShadow={false}
      />

      <directionalLight
        position={[-3, 2, -1]}
        color="#FFFFFF"
        intensity={0.95}
        castShadow={false}
      />

      <directionalLight
        position={[0, 2.5, -3]}
        color="#FFFFFF"
        intensity={0.65}
        castShadow={false}
      />

      <directionalLight
        position={[0, -3, 1]}
        color="#FFFFFF"
        intensity={0.8}
        castShadow={false}
      />

      {/* 3D ASSEMBLY */}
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

// =====================================
// PRELOAD MODELS
// =====================================

BASE_FILES.forEach((url) => {
  useGLTF.preload(url);
});

SHADE_FILES.forEach((url) => {
  useGLTF.preload(url);
});

[...new Set(COVER_FILES)].forEach((url) => {
  useGLTF.preload(url);
});
