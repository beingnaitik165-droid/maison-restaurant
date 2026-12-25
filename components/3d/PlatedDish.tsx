"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { color } from "@/lib/tokens";

type DishVariant = "main" | "dessert";

type PlatedDishProps = {
  variant?: DishVariant;
  className?: string;
  /** Accessible description of the dish. */
  label: string;
};

/* Food colours. Everything else comes from the design tokens. */
const CRUST = "#2a120b";
const JUS = "#2b070c";
const CHERRY = "#4a0a14";
const HERB = "#55652f";
const CREAM = "#efe3cb";
const CHOCOLATE = "#1f0f0a";

const FOV = 28;
/* Half-width of the plate plus a margin: the camera always keeps this in frame. */
const FRAME_RADIUS = 1.3;
const VIEW_DIRECTION = new THREE.Vector3(0, 0.74, 1).normalize();

/**
 * Procedural 3D plated dish: no external models or textures are downloaded.
 * Rendering pauses off screen; reduced motion renders a still.
 */
export default function PlatedDish({ variant = "main", className, label }: PlatedDishProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  // Read after mount so the server markup stays stable.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    const frame = requestAnimationFrame(() => {
      setWebgl(supportsWebGL());
      update();
    });
    query.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      query.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "120px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapperRef} role="img" aria-label={label} className={className}>
      {webgl && (
        <Canvas
          shadows="percentage"
          dpr={[1, 1.5]}
          frameloop={!visible ? "never" : reduceMotion ? "demand" : "always"}
          camera={{ position: [0, 3, 4], fov: FOV }}
          scene={{ environmentIntensity: 0.32 }}
          gl={{ alpha: true, antialias: true }}
        >
          <Scene variant={variant} animated={!reduceMotion} />
        </Canvas>
      )}
    </div>
  );
}

function supportsWebGL() {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

function Scene({ variant, animated }: { variant: DishVariant; animated: boolean }) {
  const group = useRef<THREE.Group>(null);
  const gl = useThree((state) => state.gl);

  const environment = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    return texture;
  }, [gl]);

  useEffect(() => () => environment.dispose(), [environment]);

  useFrame((state) => {
    // Fit the whole plate to whatever shape the container is.
    const aspect = state.size.width / state.size.height;
    const distance = FRAME_RADIUS / (Math.tan((FOV * Math.PI) / 360) * Math.min(aspect, 1.25)) + 0.6;
    state.camera.position.copy(VIEW_DIRECTION).multiplyScalar(distance);
    state.camera.lookAt(0, 0.08, 0);

    const object = group.current;
    if (!object) return;
    if (animated) {
      // A slow sway keeps the best side of the plate towards the viewer.
      const targetY = Math.sin(state.clock.elapsedTime * 0.22) * 0.3 + state.pointer.x * 0.35;
      object.rotation.y += (targetY - object.rotation.y) * 0.04;
      object.rotation.x += (-state.pointer.y * 0.06 - object.rotation.x) * 0.04;
    } else {
      object.rotation.set(0, 0, 0);
    }
  });

  return (
    <>
      <primitive attach="environment" object={environment} />
      <spotLight
        position={[-2.6, 4.2, 1.2]}
        angle={0.5}
        penumbra={1}
        intensity={95}
        color="#ffe3b8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={6}
      />
      <pointLight position={[2.6, 1.4, -2]} intensity={14} color={color.gold300} />
      <group ref={group}>{variant === "main" ? <DuckDish /> : <ChocolateDish />}</group>
    </>
  );
}

/* ---------------------------------------------------------------- Plate */

const PLATE_PROFILE = [
  [0, 0],
  [0.62, 0],
  [0.72, 0.012],
  [0.8, 0.045],
  [0.9, 0.062],
  [1.12, 0.085],
  [1.15, 0.083],
  [1.14, 0.066],
  [0.86, 0.02],
  [0.66, -0.035],
  [0, -0.035],
].map(([x, y]) => new THREE.Vector2(x, y));

function Plate({ tone, roughness }: { tone: string; roughness: number }) {
  return (
    <>
      <mesh receiveShadow>
        <latheGeometry args={[PLATE_PROFILE, 128]} />
        <meshPhysicalMaterial color={tone} roughness={roughness} clearcoat={0.5} clearcoatRoughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.084, 0]}>
        <torusGeometry args={[1.137, 0.009, 12, 160]} />
        <meshStandardMaterial color={color.gold300} metalness={1} roughness={0.25} />
      </mesh>
    </>
  );
}

/* ---------------------------------------------------------------- Shared garnish */

type Vec3 = [number, number, number];

/** A flat pool of sauce with an uneven, natural edge. */
function Pool({ radius, tone, position, seed = 0 }: { radius: number; tone: string; position: Vec3; seed?: number }) {
  const geometry = useMemo(() => {
    const points = Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      const r = radius * (1 + 0.11 * Math.sin(a * 2 + seed) + 0.07 * Math.sin(a * 3 + seed * 2.3) + 0.03 * Math.sin(a * 7));
      return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
    });
    const shape = new THREE.Shape();
    shape.setFromPoints(points);
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.014,
      bevelSegments: 5,
    });
  }, [radius, seed]);

  return (
    <mesh geometry={geometry} position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <meshPhysicalMaterial color={tone} roughness={0.12} clearcoat={1} clearcoatRoughness={0.06} />
    </mesh>
  );
}

function Drop({ position, size, tone }: { position: Vec3; size: number; tone: string }) {
  return (
    <mesh position={position} scale={[1, 0.45, 1]} castShadow receiveShadow>
      <sphereGeometry args={[size, 28, 20]} />
      <meshPhysicalMaterial color={tone} roughness={0.12} clearcoat={1} clearcoatRoughness={0.06} />
    </mesh>
  );
}

/** Three-sided spoon shape used for creams and purées. */
function Quenelle({ position, rotation, tone }: { position: Vec3; rotation: number; tone: string }) {
  const geometry = useMemo(() => {
    const profile = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return new THREE.Vector2(0.085 * Math.pow(Math.sin(Math.PI * t), 0.75), (t - 0.5) * 0.36);
    });
    return new THREE.LatheGeometry(profile, 40);
  }, []);
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={geometry} rotation={[0, 0, Math.PI / 2]} scale={[0.85, 1, 1]} castShadow receiveShadow>
        <meshPhysicalMaterial color={tone} roughness={0.5} clearcoat={0.25} clearcoatRoughness={0.5} />
      </mesh>
    </group>
  );
}

function Leaf({ position, rotation, scale = 1 }: { position: Vec3; rotation: Vec3; scale?: number }) {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(0.09, 0.17, 8, 12);
    const p = plane.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / 0.17 + 0.5;
      const x = p.getX(i) * Math.pow(Math.sin(Math.PI * Math.min(Math.max(t, 0.02), 0.98)), 0.7);
      p.setX(i, x);
      p.setZ(i, Math.abs(x) * 0.5 + 0.05 * t * t);
    }
    plane.computeVertexNormals();
    return plane;
  }, []);
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} scale={scale} castShadow>
      <meshStandardMaterial color={HERB} roughness={0.6} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Crumpled flake of gold leaf. */
function GoldFlake({ position, rotation, size = 0.08 }: { position: Vec3; rotation: number; size?: number }) {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(size, size * 0.8, 5, 5);
    const p = plane.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setX(i, p.getX(i) + Math.sin(i * 12.9) * size * 0.1);
      p.setY(i, p.getY(i) + Math.sin(i * 7.7) * size * 0.1);
      p.setZ(i, Math.sin(i * 4.3) * size * 0.12);
    }
    plane.computeVertexNormals();
    return plane;
  }, [size]);
  return (
    <mesh geometry={geometry} position={position} rotation={[-Math.PI / 2, 0, rotation]}>
      <meshStandardMaterial color="#e0b45c" metalness={1} roughness={0.28} side={THREE.DoubleSide} flatShading />
    </mesh>
  );
}

/* ---------------------------------------------------------------- Duck, cherry, smoked jus */

const SLICE_WIDTH = 0.46;
const SLICE_HEIGHT = 0.25;

function makeSliceShape() {
  const w = SLICE_WIDTH / 2;
  const h = SLICE_HEIGHT;
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.86, 0);
  shape.lineTo(w * 0.86, 0);
  shape.bezierCurveTo(w * 1.08, 0.02, w * 1.04, h * 0.6, w * 0.6, h * 0.88);
  shape.bezierCurveTo(w * 0.25, h * 1.05, -w * 0.3, h * 1.05, -w * 0.62, h * 0.86);
  shape.bezierCurveTo(-w * 1.05, h * 0.58, -w * 1.08, 0.02, -w * 0.86, 0);
  return shape;
}

/** Rosy centre fading to a browned edge, with fine grain. */
function makeMeatTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.save();
    context.scale(1, 0.92);
    const gradient = context.createRadialGradient(128, 145, 10, 128, 145, 138);
    gradient.addColorStop(0, "#b5615c");
    gradient.addColorStop(0.55, "#a2524b");
    gradient.addColorStop(0.8, "#84483a");
    gradient.addColorStop(1, "#5a2c1e");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size / 0.92);
    context.restore();
    // Deterministic grain: every load looks identical.
    for (let i = 0; i < 420; i++) {
      const x = (i * 73.7) % size;
      const y = (i * 151.3) % size;
      context.fillStyle = i % 2 ? "rgb(255 205 190 / 0.10)" : "rgb(60 8 12 / 0.13)";
      context.fillRect(x, y, 2 + (i % 5) * 3, 1.5);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // ExtrudeGeometry uses raw x/y as UVs, so map the slice's extent onto 0–1.
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(1 / SLICE_WIDTH, 1 / SLICE_HEIGHT);
  texture.offset.set(0.5, 0);
  return texture;
}

const SLICES = Array.from({ length: 7 }, (_, i) => {
  const t = i - 3;
  return {
    position: [t * 0.125 - 0.03, 0.035, 0.02 - 0.012 * t * t] as Vec3,
    rotation: [0, 1.02 - t * 0.075, 0] as Vec3,
    scale: 1 - Math.abs(t) * 0.035,
  };
});

function DuckDish() {
  const slice = useMemo(
    () =>
      new THREE.ExtrudeGeometry(makeSliceShape(), {
        depth: 0.062,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 3,
        curveSegments: 24,
      }),
    [],
  );
  const meat = useMemo(() => makeMeatTexture(), []);
  useEffect(() => () => meat.dispose(), [meat]);

  return (
    <>
      <Plate tone={color.ivory200} roughness={0.42} />
      <Pool radius={0.44} tone={JUS} position={[0.08, 0.006, 0.12]} seed={1.4} />

      {SLICES.map((item, i) => (
        <group key={i} position={item.position} rotation={item.rotation} scale={item.scale}>
          <mesh geometry={slice} rotation={[-0.42, 0, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial attach="material-0" map={meat} roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.35} />
            <meshPhysicalMaterial attach="material-1" color={CRUST} roughness={0.45} clearcoat={0.5} clearcoatRoughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Glazed cherries */}
      {(
        [
          [0.5, 0.075, 0.27, 0.075],
          [0.36, 0.07, 0.4, 0.068],
          [-0.44, 0.07, 0.3, 0.07],
        ] as const
      ).map(([x, y, z, r]) => (
        <mesh key={x} position={[x, y, z]} castShadow receiveShadow>
          <sphereGeometry args={[r, 40, 30]} />
          <meshPhysicalMaterial color={CHERRY} roughness={0.16} clearcoat={1} clearcoatRoughness={0.05} />
        </mesh>
      ))}

      <Quenelle position={[-0.3, 0.075, 0.42]} rotation={0.5} tone={CREAM} />

      <Drop position={[0.62, 0.012, 0.06]} size={0.034} tone={JUS} />
      <Drop position={[0.64, 0.012, -0.08]} size={0.024} tone={JUS} />
      <Drop position={[0.61, 0.01, -0.19]} size={0.016} tone={JUS} />

      <Leaf position={[0.02, 0.31, 0.04]} rotation={[-0.9, 0.3, 0.5]} />
      <Leaf position={[-0.07, 0.3, 0.06]} rotation={[-1.1, -0.3, -0.7]} scale={0.85} />
      <Leaf position={[0.42, 0.14, 0.33]} rotation={[-0.8, 0.2, -0.5]} scale={0.8} />
      <Leaf position={[-0.38, 0.16, 0.36]} rotation={[-0.9, 0.4, 0.6]} scale={0.75} />
      <GoldFlake position={[0.18, 0.29, 0.03]} rotation={0.5} size={0.07} />
      <GoldFlake position={[-0.27, 0.165, 0.43]} rotation={1.3} size={0.06} />
    </>
  );
}

/* ---------------------------------------------------------------- Dark chocolate, gold leaf */

function ChocolateDish() {
  const dome = useMemo(() => {
    const profile = [new THREE.Vector2(0, 0), new THREE.Vector2(0.35, 0), new THREE.Vector2(0.365, 0.015)];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * (Math.PI / 2);
      profile.push(new THREE.Vector2(Math.cos(a) * 0.36, 0.03 + Math.sin(a) * 0.31));
    }
    return new THREE.LatheGeometry(profile, 96);
  }, []);

  return (
    <>
      <Plate tone={color.ivory200} roughness={0.42} />
      <Pool radius={0.42} tone="#7a4312" position={[0.04, 0.006, 0.05]} seed={2.2} />
      <mesh geometry={dome} position={[-0.03, 0.02, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={CHOCOLATE} roughness={0.14} clearcoat={1} clearcoatRoughness={0.04} />
      </mesh>
      <GoldFlake position={[-0.03, 0.372, 0.03]} rotation={0.4} size={0.13} />
      <GoldFlake position={[0.06, 0.362, 0.05]} rotation={1.4} size={0.07} />
      <Quenelle position={[0.42, 0.075, 0.3]} rotation={-0.7} tone={CREAM} />
      <Drop position={[-0.5, 0.014, 0.28]} size={0.04} tone="#c0621a" />
      <Drop position={[-0.42, 0.012, 0.4]} size={0.028} tone="#c0621a" />
      <Drop position={[-0.31, 0.01, 0.48]} size={0.02} tone="#c0621a" />
      <GoldFlake position={[0.44, 0.165, 0.3]} rotation={0.9} size={0.05} />
    </>
  );
}
