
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
// 3D4U MODELS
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
// ALIGNMENT
// ======================================

const BASE_HEIGHTS = [
  0.3551,
  0.345,
  0.3449,
];

const SHADE_OVERLAP = 0.10;

const COVER_ROTATION: [number, number, number] = [
  Math.PI / 2,
  0,
  0,
];

const COVER_VERTICAL_OFFSET = 0;

// ======================================
// PERSONALIZATION
// ======================================

const FONT_URL =
  "/fonts/UniNeue-Trial-Bold.ttf";

// Intended recess depth in meters.
// Verify model scale before manufacturing.
const DEBOSS_DEPTH = 0.002;

const CUTTER_OVERLAP = 0.001;

// NEW: Text size is now relative
// to the actual cover dimensions.
//
// Name may occupy up to 70%
// of the cover diameter.
const NAME_WIDTH_RATIO = 0.70;

// Maximum text height:
// 20% of the cover diameter.
const NAME_HEIGHT_RATIO = 0.20;

// ======================================
// MATERIALS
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
      type === "shade" ? 0.76 : 0.84,
    metalness: 0,
    side: THREE.DoubleSide,
    transparent: translucent,
    opacity,
    depthWrite: !translucent,
    emissive: "#000000",
    emissiveIntensity: 0,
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
// BASE AND SHADE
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
          ? type === "shade" ? 2 : 1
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
// AUTO-FITTING NAME CUTTER
// ======================================

function createNameCutter(
  name: string,
  font: Font,
  coverBounds: THREE.Box3
): THREE.BufferGeometry | null {
  if (!name) return null;

  // Measure actual cover dimensions.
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

  // Start with lettering large enough
  // for the actual cover geometry.
  const initialFontSize =
    maximumTextHeight;

  const geometry = new TextGeometry(name, {
    font,
    size: initialFontSize,
    depth:
      DEBOSS_DEPTH + CUTTER_OVERLAP,
    curveSegments: 6,
    bevelEnabled: false,
  });

  geometry.computeBoundingBox();

  if (!geometry.boundingBox) {
    geometry.dispose();
    return null;
  }

  const originalBounds = geometry.boundingBox;

  const originalWidth =
    originalBounds.max.x -
    originalBounds.min.x;

  const originalHeight =
    originalBounds.max.y -
    originalBounds.min.y;

  // Fit the name inside both maximum
  // width and maximum height.
  //
  // Short names stay large.
  // Long names automatically shrink.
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

  // Only scale lettering width and height.
  // Preserve cutter depth.
  geometry.scale(
    textScale,
    textScale,
    1
  );

  geometry.computeBoundingBox();

  const fittedBounds =
    geometry.boundingBox!;

  // Center text on cover.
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

  // Recess into the outer underside face.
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
// CARVE NAME INTO COVER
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

  // Calculate bounds using the real
  // imported GLB model scale.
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

    // Keep only attributes used by
    // the Boolean operation.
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
          "Cover debossing error:",
          error
        );

        // Keep plain cover visible
        // if carving fails.
        finalGeometry = sourceGeometry;
      }
    }

    generatedGeometries.push(
      finalGeometry
    );

    const outputMesh = new THREE.Mesh(
      finalGeometry
    );

    outputMesh.castShadow = false;
    outputMesh.receiveShadow = false;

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
// LIVE BOTTOM COVER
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

  // Allow rapid typing without
  // performing heavy Boolean operations
  // for every keystroke.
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

  // The cover and recessed letters
  // are one continuous mesh material.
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
              castShadow={false}
              receiveShadow={false}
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
// LAMP ASSEMBLY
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

      {/* COVER + DEBOSSED NAME */}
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
// MAIN VIEWER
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
      <color
        attach="background"
        args={["#000000"]}
      />

      {/* NEUTRAL LIGHTING */}
      <ambientLight
        intensity={0.5}
      />

      <hemisphereLight
        args={[
          "#FFFFFF",
          "#C8C8C8",
          0.45,
        ]}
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

      {/* UNDERSIDE LIGHTING */}
      <directionalLight
        position={[0, -3, 1]}
        color="#FFFFFF"
        intensity={0.8}
        castShadow={false}
      />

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
