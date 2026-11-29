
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

// ======================================
// 3D4U MODEL FILES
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

const COVER_FILES = [
  "/models/cone-cover.glb",
  "/models/cylinder-cloud-cover.glb",
  "/models/cylinder-cloud-cover.glb",
];

// ======================================
// MODEL ALIGNMENT
// ======================================

const BASE_HEIGHTS = [
  0.3551,
  0.345,
  0.3449,
];

const SHADE_OVERLAP = 0.10;

// Keep covers horizontal.
const COVER_ROTATION: [number, number, number] = [
  Math.PI / 2,
  0,
  0,
];

const COVER_VERTICAL_OFFSET = 0;

// ======================================
// PERSONALIZATION SETTINGS
// ======================================

const FONT_URL =
  "/fonts/UniNeue-Trial-Bold.ttf";

// Assumes model units are meters.
// 0.002 = 2 mm recessed depth.
const DEBOSS_DEPTH = 0.002;

// Extend cutter through the outer surface.
const CUTTER_OVERLAP = 0.001;

// Keep the currently approved name sizing.
const NAME_WIDTH_RATIO = 0.70;
const NAME_HEIGHT_RATIO = 0.20;

// ======================================
// TRANSLUCENT FILAMENTS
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
// MATERIAL SETTINGS
// ======================================

type MaterialType =
  | "base"
  | "shade"
  | "cover";

function makeMaterial(
  color: string,
  type: MaterialType
) {
  const opacity = opacityFor(color);

  const translucent = opacity < 1;

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),

    roughness:
      type === "shade"
        ? 0.76
        : 0.84,

    metalness: 0,

    side: THREE.DoubleSide,

    transparent: translucent,
    opacity,
    depthWrite: !translucent,

    emissive: "#000000",
    emissiveIntensity: 0,

    clearcoat: 0,
  });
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
  type: "base" | "shade";
};

// ======================================
// STANDARD BASE AND SHADE
// ======================================

function Part({
  url,
  color,
  type,
}: PartProps) {
  const { scene } = useGLTF(url);

  const model = useMemo(() => {
    const copy = scene.clone(true);

    copy.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) {
        return;
      }

      const geometry = object.geometry.clone();

      if (!geometry.getAttribute("normal")) {
        geometry.computeVertexNormals();
      }

      object.geometry = geometry;

      object.material = makeMaterial(
        color,
        type
      );

      object.castShadow = false;
      object.receiveShadow = false;

      object.renderOrder =
        opacityFor(color) < 1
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
        if (!(object instanceof THREE.Mesh)) {
          return;
        }

        object.geometry.dispose();

        const materials =
          Array.isArray(object.material)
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
// CREATE AUTO-SIZED NAME CUTTER
// ======================================

function createNameCutter(
  name: string,
  font: Font,
  coverBounds: THREE.Box3
): THREE.BufferGeometry | null {
  if (!name) {
    return null;
  }

  const coverSize = new THREE.Vector3();

  coverBounds.getSize(coverSize);

  const coverDiameter = Math.min(
    coverSize.x,
    coverSize.y
  );

  if (coverDiameter <= 0) {
    return null;
  }

  const maximumTextWidth =
    coverDiameter * NAME_WIDTH_RATIO;

  const maximumTextHeight =
    coverDiameter * NAME_HEIGHT_RATIO;

  const geometry = new TextGeometry(name, {
    font,
    size: maximumTextHeight,
    depth:
      DEBOSS_DEPTH + CUTTER_OVERLAP,
    curveSegments: 8,
    bevelEnabled: false,
  });

  geometry.computeBoundingBox();

  if (!geometry.boundingBox) {
    geometry.dispose();
    return null;
  }

  const originalBounds =
    geometry.boundingBox;

  const originalWidth =
    originalBounds.max.x -
    originalBounds.min.x;

  const originalHeight =
    originalBounds.max.y -
    originalBounds.min.y;

  // Automatically fit longer names.
  const widthScale =
    maximumTextWidth /
    Math.max(originalWidth, 0.000001);

  const heightScale =
    maximumTextHeight /
    Math.max(originalHeight, 0.000001);

  const textScale = Math.min(
    1,
    widthScale,
    heightScale
  );

  // Preserve exact recess depth.
  geometry.scale(
    textScale,
    textScale,
    1
  );

  geometry.computeBoundingBox();

  const fittedBounds =
    geometry.boundingBox!;

  const coverCenterX =
    (coverBounds.min.x +
      coverBounds.max.x) / 2;

  const coverCenterY =
    (coverBounds.min.y +
      coverBounds.max.y) / 2;

  const textCenterX =
    (fittedBounds.min.x +
      fittedBounds.max.x) / 2;

  const textCenterY =
    (fittedBounds.min.y +
      fittedBounds.max.y) / 2;

  // Recess into outer underside.
  const cutterStartZ =
    coverBounds.max.z -
    DEBOSS_DEPTH;

  geometry.translate(
    coverCenterX - textCenterX,
    coverCenterY - textCenterY,
    cutterStartZ
  );

  geometry.computeVertexNormals();

  return geometry;
}

// ======================================
// CARVE NAME INTO THE COVER
// ======================================

function createCarvedCover(
  sourceScene: THREE.Group,
  name: string,
  font: Font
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

  // Read actual geometry dimensions.
  for (const mesh of meshes) {
    const geometry = mesh.geometry.clone();

    geometry.applyMatrix4(mesh.matrixWorld);

    geometry.computeBoundingBox();

    if (geometry.boundingBox) {
      coverBounds.union(
        geometry.boundingBox
      );
    }

    geometry.dispose();
  }

  const output = new THREE.Group();

  const generatedGeometries:
    THREE.BufferGeometry[] = [];

  const cutterGeometry =
    name && !coverBounds.isEmpty()
      ? createNameCutter(
          name,
          font,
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
    const sourceGeometry =
      mesh.geometry.clone();

    sourceGeometry.applyMatrix4(
      mesh.matrixWorld
    );

    if (
      !sourceGeometry.getAttribute(
        "normal"
      )
    ) {
      sourceGeometry.computeVertexNormals();
    }

    // CSG only requires positions and normals.
    for (
      const attributeName of
      Object.keys(sourceGeometry.attributes)
    ) {
      if (
        attributeName !== "position" &&
        attributeName !== "normal"
      ) {
        sourceGeometry.deleteAttribute(
          attributeName
        );
      }
    }

    sourceGeometry.clearGroups();

    let finalGeometry:
      THREE.BufferGeometry =
        sourceGeometry;

    if (cutterGeometry) {
      try {
        const sourceBrush = new Brush(
          sourceGeometry
        );

        const cutterBrush = new Brush(
          cutterGeometry
        );

        sourceBrush.updateMatrixWorld(
          true
        );

        cutterBrush.updateMatrixWorld(
          true
        );

        const result = evaluator.evaluate(
          sourceBrush,
          cutterBrush,
          SUBTRACTION
        );

        finalGeometry =
          result.geometry.clone();

        sourceGeometry.dispose();
      } catch (error) {
        console.error(
          "Debossing operation failed:",
          error
        );

        // Preserve the cover if carving fails.
        finalGeometry = sourceGeometry;
      }
    }

    // Recalculate normals for the resulting
    // recessed surfaces and walls.
    if (
      !finalGeometry.getAttribute(
        "normal"
      )
    ) {
      finalGeometry.computeVertexNormals();
    }

    generatedGeometries.push(
      finalGeometry
    );

    const outputMesh = new THREE.Mesh(
      finalGeometry
    );

    outputMesh.castShadow = true;
    outputMesh.receiveShadow = true;

    output.add(outputMesh);
  }

  cutterGeometry?.dispose();

  return {
    group: output,

    dispose: () => {
      generatedGeometries.forEach(
        (geometry) => {
          geometry.dispose();
        }
      );
    },
  };
}

// ======================================
// LIVE DEBOSSED COVER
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
  const { scene } = useGLTF(
    COVER_FILES[base]
  );

  const fontData = useLoader(
    TTFLoader,
    FONT_URL
  );

  const font = useMemo(
    () => new Font(fontData),
    [fontData]
  );

  const name = personalizedName
    .trim()
    .slice(0, 14);

  const [carvedName, setCarvedName] =
    useState(name);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => {
        setCarvedName(name);
      },
      180
    );

    return () => {
      window.clearTimeout(timeout);
    };
  }, [name]);

  const carvedCover = useMemo(() => {
    return createCarvedCover(
      scene,
      carvedName,
      font
    );
  }, [scene, carvedName, font]);

  useEffect(() => {
    return () => {
      carvedCover.dispose();
    };
  }, [carvedCover]);

  // Cover and lettering use the same material.
  const material = useMemo(
    () => makeMaterial(
      baseColor,
      "cover"
    ),
    [baseColor]
  );

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <group
      position={[
        0,
        COVER_VERTICAL_OFFSET,
        0,
      ]}
      rotation={COVER_ROTATION}
    >
      {carvedCover.group.children.map(
        (child, index) => {
          const mesh = child as THREE.Mesh;

          return (
            <mesh
              key={index}
              geometry={mesh.geometry}
              material={material}
              castShadow={true}
              receiveShadow={true}
              renderOrder={
                opacityFor(baseColor) < 1
                  ? 1
                  : 0
              }
            />
          );
        }
      )}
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

      {/* AUTOMATIC MATCHING COVER */}
      <BottomCover
        base={base}
        baseColor={baseColor}
        personalizedName={personalizedName}
      />

      {/* SHADE */}
      <group
        position={[
          0,
          BASE_HEIGHTS[base] -
            SHADE_OVERLAP,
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
      shadows
      camera={{
        position: [
          2.4,
          1.65,
          2.85,
        ],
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

      {/* SOFTER AMBIENT FILL */}
      <ambientLight
        color="#FFFFFF"
        intensity={0.3}
      />

      <hemisphereLight
        args={[
          "#FFFFFF",
          "#C8C8C8",
          0.3,
        ]}
      />

      {/* MAIN TOP STUDIO LIGHT */}
      <directionalLight
        position={[3, 2.5, 2]}
        color="#FFFFFF"
        intensity={1.25}
        castShadow={false}
      />

      {/* SIDE FILL */}
      <directionalLight
        position={[-3, 2, -1]}
        color="#FFFFFF"
        intensity={0.95}
        castShadow={false}
      />

      {/* REAR RIM LIGHT */}
      <directionalLight
        position={[0, 2.5, -3]}
        color="#FFFFFF"
        intensity={0.65}
        castShadow={false}
      />

      {/* =================================
          DEBOSSED LETTERING LIGHT
          ANGLED TO REVEAL RECESSED WALLS
      ================================= */}

      <directionalLight
        position={[2.5, -3, 1.5]}
        color="#FFFFFF"
        intensity={2.0}
        castShadow={true}
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.00001}
        shadow-normalBias={0.00005}
        shadow-camera-left={-0.7}
        shadow-camera-right={0.7}
        shadow-camera-top={0.7}
        shadow-camera-bottom={-0.7}
        shadow-camera-near={0.1}
        shadow-camera-far={10}
      />

      {/* GENTLE OPPOSITE UNDERSIDE FILL */}
      <directionalLight
        position={[-2, -2, -1.5]}
        color="#FFFFFF"
        intensity={0.25}
        castShadow={false}
      />

      {/* COMPLETE LAMP */}
      <Suspense fallback={null}>
        <Assembly
          base={base}
          shade={shade}
          baseColor={baseColor}
          shadeColor={shadeColor}
          personalizedName={
            personalizedName
          }
        />
      </Suspense>

      {/* FULL ROTATION INCLUDING BOTTOM */}
      <OrbitControls
        target={[0, 0.35, 0]}
        minDistance={1.35}
        maxDistance={5}
        enablePan={false}
        minPolarAngle={0.01}
        maxPolarAngle={
          Math.PI - 0.01
        }
        enableDamping
        dampingFactor={0.08}
      />
    </Canvas>
  );
}

// ======================================
// PRELOAD MODELS
// ======================================

BASE_FILES.forEach((url) => {
  useGLTF.preload(url);
});

SHADE_FILES.forEach((url) => {
  useGLTF.preload(url);
});

[...new Set(COVER_FILES)].forEach(
  (url) => {
    useGLTF.preload(url);
  }
);
