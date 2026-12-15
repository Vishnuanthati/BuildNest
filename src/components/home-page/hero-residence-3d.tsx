'use client';

import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

export interface HeroCameraPose {
  pos: [number, number, number];
  target: [number, number, number];
}

// 5 architectural camera stops matching the existing smooth walkthrough
const CAMERA_STOPS: HeroCameraPose[] = [
  { pos: [15.4, 5.4, 19.4], target: [-2.8, 2.0, 0.7] },   // 0: Exterior Residence (framed completely clear of hero card)
  { pos: [0.4, 4.5, 16.2], target: [-0.4, 2.6, 0.0] },    // 1: Structural Cutaway
  { pos: [-0.3, 2.1, 4.8], target: [-0.2, 1.45, -1.8] },  // 2: Kitchen & Living Interior (past pergola, unobstructed)
  { pos: [1.3, 5.15, 7.6], target: [0.3, 4.7, -1.4] },    // 3: Suite & Bath Sanctuary
  { pos: [13.2, 4.9, 15.6], target: [0.6, 1.35, 3.2] },   // 4: Outdoor Pool & Timber Deck
];

function lerpTuple(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function sampleCamera(progress: number): HeroCameraPose {
  const clamped = Math.max(0, Math.min(1, progress));
  const scaled = clamped * (CAMERA_STOPS.length - 1);
  const idx = Math.min(CAMERA_STOPS.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const smoothT = localT * localT * (3 - 2 * localT);
  return {
    pos: lerpTuple(CAMERA_STOPS[idx].pos, CAMERA_STOPS[idx + 1].pos, smoothT),
    target: lerpTuple(
      CAMERA_STOPS[idx].target,
      CAMERA_STOPS[idx + 1].target,
      smoothT
    ),
  };
}

/* -------------------------------------------------------------------------- */
/*  Deterministic Procedural PBR Texture Generators (Zero external fetch)     */
/* -------------------------------------------------------------------------- */

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createConcreteTextures() {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size);
  const [bCanvas, bCtx] = makeCanvas(size);
  const rand = seededRand(101);

  cCtx.fillStyle = '#E6E1D8';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle board-formed horizontal architectural pours
  const bands = 8;
  const bandH = size / bands;
  for (let i = 0; i < bands; i++) {
    const shade = Math.floor((rand() - 0.5) * 10);
    cCtx.fillStyle = `rgb(${230 + shade}, ${225 + shade}, ${216 + shade})`;
    cCtx.fillRect(0, i * bandH, size, bandH - 2);
    cCtx.fillStyle = 'rgba(120,115,105,0.16)';
    cCtx.fillRect(0, (i + 1) * bandH - 2, size, 2);

    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, (i + 1) * bandH - 2, size, 2);
  }

  // Fine mineral grain
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.8;
    const v = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(90,85,78,0.08)';
    cCtx.fillStyle = v;
    cCtx.fillRect(x, y, r, r);

    const bv = rand() > 0.5 ? 'rgba(200,200,200,0.18)' : 'rgba(60,60,60,0.18)';
    bCtx.fillStyle = bv;
    bCtx.fillRect(x, y, r, r);
  }

  return {
    map: finalizeTexture(cCanvas, 2, 2, true),
    bumpMap: finalizeTexture(bCanvas, 2, 2, false),
  };
}

function createTravertineTextures() {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size);
  const [bCanvas, bCtx] = makeCanvas(size);
  const rand = seededRand(202);

  cCtx.fillStyle = '#DDD2C0';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  const rows = 6;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 3;
    const offset = (r % 2) * (size / cols / 2);
    const colW = size / cols;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const delta = Math.floor((rand() - 0.5) * 14);
      cCtx.fillStyle = `rgb(${220 + delta}, ${210 + delta}, ${194 + delta})`;
      cCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Horizontal sedimentary veins
      for (let v = 0; v < 5; v++) {
        cCtx.fillStyle = `rgba(175, 160, 138, ${0.06 + rand() * 0.08})`;
        cCtx.fillRect(x + 4, y + 6 + rand() * (rowH - 14), colW - 10, 1.5);
      }

      bCtx.fillStyle = '#4A4A4A';
      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 3;
      bCtx.strokeRect(x, y, colW, rowH);
    }
  }

  return {
    map: finalizeTexture(cCanvas, 3, 2, true),
    bumpMap: finalizeTexture(bCanvas, 3, 2, false),
  };
}

function createWoodTextures(
  baseRgb: [number, number, number],
  grainRgba: string,
  planks: number,
  seed: number,
  repeatX = 2,
  repeatY = 2
) {
  const size = 512;
  const [cCanvas, cCtx] = makeCanvas(size);
  const [bCanvas, bCtx] = makeCanvas(size);
  const rand = seededRand(seed);

  cCtx.fillStyle = `rgb(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]})`;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const plankW = size / planks;
  for (let p = 0; p < planks; p++) {
    const x0 = p * plankW;
    const tone = Math.floor((rand() - 0.5) * 18);
    cCtx.fillStyle = `rgb(${Math.min(255, Math.max(0, baseRgb[0] + tone))}, ${Math.min(
      255,
      Math.max(0, baseRgb[1] + tone)
    )}, ${Math.min(255, Math.max(0, baseRgb[2] + tone))})`;
    cCtx.fillRect(x0 + 1, 0, plankW - 2, size);

    // Fine wood grain fibers
    for (let g = 0; g < 42; g++) {
      const gx = x0 + 2 + rand() * (plankW - 4);
      cCtx.strokeStyle = grainRgba;
      cCtx.lineWidth = 0.7 + rand() * 1.2;
      cCtx.beginPath();
      cCtx.moveTo(gx, 0);
      cCtx.bezierCurveTo(
        gx + (rand() - 0.5) * 6,
        size * 0.33,
        gx + (rand() - 0.5) * 6,
        size * 0.66,
        gx,
        size
      );
      cCtx.stroke();

      bCtx.strokeStyle = 'rgba(95,95,95,0.28)';
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      bCtx.moveTo(gx, 0);
      bCtx.lineTo(gx, size);
      bCtx.stroke();
    }

    // Plank seam
    cCtx.fillStyle = 'rgba(28,18,12,0.35)';
    cCtx.fillRect(x0, 0, 2, size);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(x0, 0, 2, size);
  }

  return {
    map: finalizeTexture(cCanvas, repeatX, repeatY, true),
    bumpMap: finalizeTexture(bCanvas, repeatX, repeatY, false),
  };
}

function createMarbleTexture() {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  const rand = seededRand(303);

  ctx.fillStyle = '#F5F2EC';
  ctx.fillRect(0, 0, size, size);

  // Soft cloudy mineral washes
  for (let i = 0; i < 14; i++) {
    const grad = ctx.createRadialGradient(
      rand() * size,
      rand() * size,
      10,
      rand() * size,
      rand() * size,
      160
    );
    grad.addColorStop(0, 'rgba(216, 208, 196, 0.2)');
    grad.addColorStop(1, 'rgba(245, 242, 236, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Organic Calacatta veining
  for (let v = 0; v < 12; v++) {
    ctx.strokeStyle = v % 3 === 0 ? 'rgba(168, 152, 132, 0.34)' : 'rgba(135, 138, 140, 0.25)';
    ctx.lineWidth = v % 3 === 0 ? 1.8 : 0.9;
    ctx.beginPath();
    let x = rand() * size;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < size) {
      y += 28 + rand() * 34;
      x += (rand() - 0.45) * 58;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 1, true);
}

function createPoolMosaicTexture() {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = seededRand(404);

  ctx.fillStyle = '#1E707A';
  ctx.fillRect(0, 0, size, size);

  const cells = 16;
  const step = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const r = rand();
      const tone =
        r > 0.7
          ? '#268491'
          : r > 0.35
          ? '#1A6873'
          : r > 0.15
          ? '#165863'
          : '#2E94A0';
      ctx.fillStyle = tone;
      ctx.fillRect(x * step + 1, y * step + 1, step - 2, step - 2);
    }
  }
  return finalizeTexture(canvas, 6, 4, true);
}

function createWaterNormalTexture() {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dx =
        Math.cos(u * 3 + v * 2) * 0.45 +
        Math.cos(u * 5 - v * 3) * 0.3 +
        Math.sin(u * 7 + v * 4) * 0.15;
      const dy =
        Math.sin(v * 3 - u * 2) * 0.45 +
        Math.sin(v * 6 + u * 2) * 0.3 +
        Math.cos(v * 8 - u * 3) * 0.15;

      const nx = Math.max(0, Math.min(255, Math.floor((dx * 0.5 + 0.5) * 255)));
      const ny = Math.max(0, Math.min(255, Math.floor((dy * 0.5 + 0.5) * 255)));
      const idx = (y * size + x) * 4;
      data[idx] = nx;
      data[idx + 1] = ny;
      data[idx + 2] = 245;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas, 3, 2, false);
}

function createGrassTexture() {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  const rand = seededRand(505);

  ctx.fillStyle = '#6A835C';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const g = 115 + Math.floor(rand() * 38);
    ctx.fillStyle = `rgba(${Math.floor(g * 0.78)}, ${g}, ${Math.floor(g * 0.68)}, 0.45)`;
    ctx.fillRect(x, y, 2, 3 + rand() * 3);
  }
  return finalizeTexture(canvas, 10, 10, true);
}

function createFabricTexture(baseHex: string, seed = 606) {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = seededRand(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(60,55,48,0.05)';
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }
  return finalizeTexture(canvas, 3, 3, true);
}

/* -------------------------------------------------------------------------- */
/*  Reusable Architectural Details                                            */
/* -------------------------------------------------------------------------- */

function ArchitecturalTree({
  position,
  scale = 1,
  barkMat,
  foliageDarkMat,
  foliageMidMat,
  foliageLightMat,
}: {
  position: [number, number, number];
  scale?: number;
  barkMat: THREE.Material;
  foliageDarkMat: THREE.Material;
  foliageMidMat: THREE.Material;
  foliageLightMat: THREE.Material;
}) {
  // Organic multi-cluster leaf crown using smooth high-detail spheres with natural asymmetry
  const clusters: { pos: [number, number, number]; r: number; sx: number; sy: number; sz: number; mat: THREE.Material }[] = [
    { pos: [0, 2.85, 0], r: 0.72, sx: 1.25, sy: 0.82, sz: 1.18, mat: foliageDarkMat },
    { pos: [-0.56, 2.6, 0.28], r: 0.54, sx: 1.12, sy: 0.78, sz: 1.04, mat: foliageMidMat },
    { pos: [0.58, 2.68, -0.22], r: 0.56, sx: 1.08, sy: 0.82, sz: 1.08, mat: foliageMidMat },
    { pos: [0.15, 3.32, 0.16], r: 0.52, sx: 1.18, sy: 0.74, sz: 1.12, mat: foliageLightMat },
    { pos: [-0.24, 3.05, -0.45], r: 0.48, sx: 1.05, sy: 0.78, sz: 1.0, mat: foliageLightMat },
    { pos: [0.35, 3.1, 0.45], r: 0.44, sx: 1.0, sy: 0.76, sz: 0.96, mat: foliageLightMat },
    { pos: [-0.42, 2.88, -0.15], r: 0.45, sx: 1.05, sy: 0.75, sz: 1.02, mat: foliageDarkMat },
  ];

  return (
    <group position={position} scale={scale}>
      {/* Tapered organic trunk */}
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow material={barkMat}>
        <cylinderGeometry args={[0.085, 0.155, 2.35, 14]} />
      </mesh>
      {/* Natural diverging limbs */}
      <mesh
        position={[-0.22, 2.12, 0.08]}
        rotation={[0.22, 0, 0.44]}
        castShadow
        material={barkMat}
      >
        <cylinderGeometry args={[0.04, 0.072, 1.05, 10]} />
      </mesh>
      <mesh
        position={[0.24, 2.18, -0.1]}
        rotation={[-0.22, 0, -0.4]}
        castShadow
        material={barkMat}
      >
        <cylinderGeometry args={[0.04, 0.072, 1.08, 10]} />
      </mesh>
      <mesh
        position={[0.05, 2.25, 0.24]}
        rotation={[-0.38, 0.15, -0.12]}
        castShadow
        material={barkMat}
      >
        <cylinderGeometry args={[0.032, 0.058, 0.9, 10]} />
      </mesh>

      {clusters.map((c, idx) => (
        <mesh
          key={`leaf-${idx}`}
          position={c.pos}
          scale={[c.sx, c.sy, c.sz]}
          castShadow
          receiveShadow
          material={c.mat}
        >
          <sphereGeometry args={[c.r, 20, 16]} />
        </mesh>
      ))}
    </group>
  );
}

class SceneErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#EAF4F2] text-[#2B010B]">
          <img
            src="/images/home/luxury-villa.jpg"
            alt="Modern luxury villa architectural preview"
            className="h-full w-full object-cover opacity-95"
          />
        </div>
      );
    }
    return this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/*  Photorealistic Modern Two-Storey Luxury Villa                             */
/* -------------------------------------------------------------------------- */

function ModernLuxuryHouse({
  progressRef,
  reducedMotion,
}: {
  progressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const frontFacadeRef = useRef<THREE.Group>(null);
  const roofGroupRef = useRef<THREE.Group>(null);
  const poolWaterRef = useRef<THREE.Mesh>(null);
  const lookTarget = useRef(new THREE.Vector3(-2.8, 2.0, 0.7));
  const pointerOffset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion) return;
      pointerOffset.current.x = (e.clientX / window.innerWidth - 0.5) * 0.75;
      pointerOffset.current.y = (e.clientY / window.innerHeight - 0.5) * 0.36;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [reducedMotion]);

  const { materials, textures } = useMemo(() => {
    const concreteTex = createConcreteTextures();
    const travertineTex = createTravertineTextures();
    const oakTex = createWoodTextures([194, 160, 124], 'rgba(130,96,64,0.22)', 10, 701, 3, 2);
    const walnutTex = createWoodTextures([82, 56, 40], 'rgba(38,24,16,0.34)', 12, 702, 2, 1);
    const teakTex = createWoodTextures([156, 108, 69], 'rgba(95,62,36,0.26)', 14, 703, 4, 3);
    const marbleTex = createMarbleTexture();
    const poolMosaicTex = createPoolMosaicTexture();
    const waterNormalTex = createWaterNormalTexture();
    const grassTex = createGrassTexture();
    const linenTex = createFabricTexture('#EDE7DC', 801);
    const rugTex = createFabricTexture('#DDD6C8', 802);

    const mats = {
      concrete: new THREE.MeshStandardMaterial({
        map: concreteTex.map,
        bumpMap: concreteTex.bumpMap,
        bumpScale: 0.018,
        roughness: 0.78,
        metalness: 0.03,
      }),
      travertine: new THREE.MeshStandardMaterial({
        map: travertineTex.map,
        bumpMap: travertineTex.bumpMap,
        bumpScale: 0.024,
        roughness: 0.68,
        metalness: 0.03,
      }),
      charcoalSteel: new THREE.MeshStandardMaterial({
        color: '#232729',
        roughness: 0.32,
        metalness: 0.78,
        envMapIntensity: 1.35,
      }),
      brushedBrass: new THREE.MeshStandardMaterial({
        color: '#C7A26B',
        roughness: 0.26,
        metalness: 0.88,
        envMapIntensity: 1.5,
      }),
      walnut: new THREE.MeshStandardMaterial({
        map: walnutTex.map,
        bumpMap: walnutTex.bumpMap,
        bumpScale: 0.014,
        roughness: 0.46,
        metalness: 0.05,
      }),
      teak: new THREE.MeshStandardMaterial({
        map: teakTex.map,
        bumpMap: teakTex.bumpMap,
        bumpScale: 0.02,
        roughness: 0.56,
        metalness: 0.04,
      }),
      oakFloor: new THREE.MeshStandardMaterial({
        map: oakTex.map,
        bumpMap: oakTex.bumpMap,
        bumpScale: 0.012,
        roughness: 0.48,
        metalness: 0.04,
      }),
      marble: new THREE.MeshPhysicalMaterial({
        map: marbleTex,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 0.65,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.25,
      }),
      upholstery: new THREE.MeshStandardMaterial({
        map: linenTex,
        roughness: 0.9,
        metalness: 0.0,
      }),
      cognacLeather: new THREE.MeshStandardMaterial({
        color: '#8D5234',
        roughness: 0.48,
        metalness: 0.06,
      }),
      throwBlanket: new THREE.MeshStandardMaterial({
        color: '#B56950',
        roughness: 0.88,
      }),
      rug: new THREE.MeshStandardMaterial({
        map: rugTex,
        roughness: 0.96,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#D5E7EA',
        roughness: 0.04,
        metalness: 0.08,
        reflectivity: 0.95,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.27,
        depthWrite: false,
        envMapIntensity: 2.1,
      }),
      darkGlass: new THREE.MeshPhysicalMaterial({
        color: '#192226',
        roughness: 0.06,
        metalness: 0.2,
        clearcoat: 1.0,
        envMapIntensity: 1.8,
      }),
      mirror: new THREE.MeshPhysicalMaterial({
        color: '#E5ECEE',
        roughness: 0.03,
        metalness: 0.94,
        clearcoat: 1.0,
        envMapIntensity: 2.0,
      }),
      curtain: new THREE.MeshStandardMaterial({
        color: '#F3EEE4',
        roughness: 0.94,
        transparent: true,
        opacity: 0.84,
      }),
      poolMosaic: new THREE.MeshStandardMaterial({
        map: poolMosaicTex,
        roughness: 0.3,
        metalness: 0.08,
      }),
      water: new THREE.MeshPhysicalMaterial({
        color: '#349BA6',
        normalMap: waterNormalTex,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 0.05,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.95,
        transparent: true,
        opacity: 0.78,
        envMapIntensity: 2.3,
      }),
      grass: new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.92,
      }),
      gravel: new THREE.MeshStandardMaterial({
        color: '#BEB8AD',
        roughness: 0.95,
      }),
      bark: new THREE.MeshStandardMaterial({
        color: '#5B4A3E',
        roughness: 0.88,
      }),
      foliageDark: new THREE.MeshStandardMaterial({
        color: '#3F563A',
        roughness: 0.84,
      }),
      foliageMid: new THREE.MeshStandardMaterial({
        color: '#546E49',
        roughness: 0.82,
      }),
      foliageLight: new THREE.MeshStandardMaterial({
        color: '#6E885B',
        roughness: 0.8,
      }),
      warmGlow: new THREE.MeshStandardMaterial({
        color: '#FFF6E6',
        emissive: '#FFCF8B',
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
      poolGlow: new THREE.MeshStandardMaterial({
        color: '#B8F6FA',
        emissive: '#6CE2EA',
        emissiveIntensity: 1.25,
        roughness: 0.2,
      }),
      artwork: new THREE.MeshStandardMaterial({
        color: '#C7B8A2',
        roughness: 0.75,
      }),
    };

    const allTex = [
      concreteTex.map,
      concreteTex.bumpMap,
      travertineTex.map,
      travertineTex.bumpMap,
      oakTex.map,
      oakTex.bumpMap,
      walnutTex.map,
      walnutTex.bumpMap,
      teakTex.map,
      teakTex.bumpMap,
      marbleTex,
      poolMosaicTex,
      waterNormalTex,
      grassTex,
      linenTex,
      rugTex,
    ];

    return { materials: mats, textures: allTex };
  }, []);

  useEffect(() => {
    return () => {
      textures.forEach((t) => t.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [textures, materials]);

  useFrame((state, delta) => {
    const p = progressRef.current;
    const cam = sampleCamera(p);
    const lerpSpeed = reducedMotion ? 1 : Math.min(1, delta * 4.5);

    const desiredPos = new THREE.Vector3(
      cam.pos[0] + pointerOffset.current.x,
      cam.pos[1] - pointerOffset.current.y,
      cam.pos[2]
    );
    const desiredTarget = new THREE.Vector3(
      cam.target[0],
      cam.target[1],
      cam.target[2]
    );

    camera.position.lerp(desiredPos, lerpSpeed);
    lookTarget.current.lerp(desiredTarget, lerpSpeed);
    camera.lookAt(lookTarget.current);

    if (frontFacadeRef.current) {
      const cutaway = THREE.MathUtils.clamp((p - 0.1) / 0.25, 0, 1);
      const poolReclose = THREE.MathUtils.clamp((p - 0.76) / 0.18, 0, 1);
      const openFactor = cutaway * (1 - poolReclose);
      frontFacadeRef.current.position.y = openFactor * 4.6;
      frontFacadeRef.current.scale.y = Math.max(0.001, 1 - openFactor * 0.96);
      frontFacadeRef.current.visible = openFactor < 0.96;
    }

    if (roofGroupRef.current) {
      const interiorOpen =
        THREE.MathUtils.clamp((p - 0.34) / 0.12, 0, 1) *
        (1 - THREE.MathUtils.clamp((p - 0.62) / 0.14, 0, 1));
      roofGroupRef.current.position.y = interiorOpen * 0.95;
    }

    if (poolWaterRef.current && !reducedMotion) {
      const t = state.clock.elapsedTime;
      poolWaterRef.current.position.y = 0.255 + Math.sin(t * 1.45) * 0.008;
      if (materials.water.normalMap) {
        materials.water.normalMap.offset.x = (t * 0.028) % 1;
        materials.water.normalMap.offset.y = (t * 0.018) % 1;
      }
    }
  });

  return (
    <group position={[0, -0.45, 0]}>
      {/* ================================================================== */}
      {/*  1. LANDSCAPED GROUND, DRIVEWAY & ARCHITECTURAL SITE               */}
      {/* ================================================================== */}
      <mesh position={[0, -0.34, 1.5]} receiveShadow material={materials.grass}>
        <boxGeometry args={[52, 0.24, 46]} />
      </mesh>

      {/* Gravel perimeter drainage border */}
      <mesh position={[0.2, -0.21, 1.0]} receiveShadow material={materials.gravel}>
        <boxGeometry args={[18.8, 0.05, 16.0]} />
      </mesh>

      {/* Main Raised Travertine Villa Plinth */}
      <RoundedBox
        args={[16.8, 0.38, 13.8]}
        radius={0.04}
        position={[0.2, -0.06, 0.8]}
        receiveShadow
        castShadow
        material={materials.travertine}
      />

      {/* Stepping Paver Entry Walkway (left foreground) */}
      {[-5.2, -3.9, -2.6, -1.3].map((wz, i) => (
        <mesh
          key={`paver-${i}`}
          position={[-8.2, -0.2, wz + 5.8]}
          receiveShadow
          castShadow
          material={materials.travertine}
        >
          <boxGeometry args={[1.65, 0.06, 0.88]} />
        </mesh>
      ))}

      {/* Perimeter Privacy Boundary Wall (rear & left) */}
      <mesh position={[-1.0, 0.72, -8.2]} castShadow receiveShadow material={materials.concrete}>
        <boxGeometry args={[28, 1.9, 0.34]} />
      </mesh>
      <mesh position={[-11.8, 0.72, -0.5]} castShadow receiveShadow material={materials.concrete}>
        <boxGeometry args={[0.34, 1.9, 15.8]} />
      </mesh>

      {/* ================================================================== */}
      {/*  2. GROUND FLOOR STRUCTURE & FLOORS                                */}
      {/* ================================================================== */}
      <RoundedBox
        args={[11.8, 0.28, 8.0]}
        radius={0.03}
        position={[-0.6, 0.16, -0.85]}
        receiveShadow
        castShadow
        material={materials.concrete}
      />
      {/* Wide-plank European oak flooring */}
      <mesh position={[-0.6, 0.315, -0.85]} receiveShadow material={materials.oakFloor}>
        <boxGeometry args={[11.1, 0.03, 7.4]} />
      </mesh>

      {/* Structural Steel Columns (Ground & Upper Levels) */}
      {[
        [-6.05, 1.88, 2.82],
        [-0.85, 1.88, 2.82],
        [4.85, 1.88, 2.82],
        [-6.05, 1.88, -4.45],
        [4.85, 1.88, -4.45],
        [-6.05, 5.02, 2.52],
        [4.25, 5.02, 2.52],
        [-6.05, 5.02, -4.45],
        [4.25, 5.02, -4.45],
      ].map(([x, y, z], i) => (
        <mesh
          key={`col-${i}`}
          position={[x, y, z]}
          castShadow
          receiveShadow
          material={materials.charcoalSteel}
        >
          <boxGeometry args={[0.24, 3.16, 0.24]} />
        </mesh>
      ))}

      {/* Back & Side Architectural Concrete & Travertine Walls */}
      <mesh position={[-0.6, 1.88, -4.65]} castShadow receiveShadow material={materials.concrete}>
        <boxGeometry args={[11.8, 3.2, 0.3]} />
      </mesh>
      <mesh position={[-6.25, 1.88, -0.85]} castShadow receiveShadow material={materials.concrete}>
        <boxGeometry args={[0.3, 3.2, 8.0]} />
      </mesh>
      <mesh position={[5.02, 1.88, -1.65]} castShadow receiveShadow material={materials.travertine}>
        <boxGeometry args={[0.32, 3.2, 6.4]} />
      </mesh>

      {/* ================================================================== */}
      {/*  3. FLOATING ARCHITECTURAL STAIRCASE (Ground -> Upper)             */}
      {/* ================================================================== */}
      <group position={[-0.75, 0.33, -3.55]}>
        {/* Steel spine stringer */}
        <mesh position={[0, 1.55, 0]} rotation={[0, 0, 0.62]} castShadow material={materials.charcoalSteel}>
          <boxGeometry args={[4.1, 0.14, 0.16]} />
        </mesh>
        {Array.from({ length: 11 }).map((_, idx) => (
          <mesh
            key={`step-${idx}`}
            position={[-1.4 + idx * 0.28, 0.28 + idx * 0.29, 0.04]}
            castShadow
            receiveShadow
            material={materials.oakFloor}
          >
            <boxGeometry args={[0.32, 0.065, 1.05]} />
          </mesh>
        ))}
        {/* Stair glass guardrail */}
        <mesh position={[0, 1.9, 0.56]} rotation={[0, 0, 0.62]} material={materials.glass}>
          <boxGeometry args={[3.9, 0.9, 0.03]} />
        </mesh>
      </group>

      {/* ================================================================== */}
      {/*  4. GROUND FLOOR LIVING PAVILION & GOURMET KITCHEN                 */}
      {/* ================================================================== */}
      <group position={[-0.6, 0.33, -0.85]}>
        {/* Textured Area Rug */}
        <mesh position={[-2.5, 0.015, 0.45]} receiveShadow material={materials.rug}>
          <boxGeometry args={[4.4, 0.025, 3.5]} />
        </mesh>

        {/* L-Shaped Luxury Sectional Sofa */}
        {/* Oak base frame */}
        <mesh position={[-2.65, 0.09, -0.72]} castShadow receiveShadow material={materials.walnut}>
          <boxGeometry args={[3.05, 0.14, 1.08]} />
        </mesh>
        <mesh position={[-3.62, 0.09, 0.45]} castShadow receiveShadow material={materials.walnut}>
          <boxGeometry args={[1.12, 0.14, 1.45]} />
        </mesh>
        {/* Deep upholstered seat cushions */}
        {[-3.4, -2.55, -1.7].map((sx, i) => (
          <RoundedBox
            key={`seat-${i}`}
            args={[0.82, 0.24, 0.96]}
            radius={0.05}
            position={[sx, 0.28, -0.7]}
            castShadow
            receiveShadow
            material={materials.upholstery}
          />
        ))}
        <RoundedBox
          args={[0.98, 0.24, 1.38]}
          radius={0.05}
          position={[-3.6, 0.28, 0.45]}
          castShadow
          receiveShadow
          material={materials.upholstery}
        />
        {/* Angled backrests */}
        <RoundedBox
          args={[2.95, 0.44, 0.22]}
          radius={0.06}
          position={[-2.65, 0.54, -1.12]}
          castShadow
          material={materials.upholstery}
        />
        <RoundedBox
          args={[0.22, 0.44, 2.3]}
          radius={0.06}
          position={[-4.02, 0.54, -0.05]}
          castShadow
          material={materials.upholstery}
        />
        {/* Accent throw pillows */}
        <RoundedBox
          args={[0.38, 0.32, 0.14]}
          radius={0.04}
          position={[-1.55, 0.52, -0.88]}
          rotation={[-0.2, -0.25, 0]}
          castShadow
          material={materials.throwBlanket}
        />
        <RoundedBox
          args={[0.38, 0.32, 0.14]}
          radius={0.04}
          position={[-3.72, 0.52, -0.86]}
          rotation={[-0.2, 0.3, 0]}
          castShadow
          material={materials.cognacLeather}
        />

        {/* Cognac Leather Lounge Accent Chair */}
        <group position={[-0.95, 0, 1.25]} rotation={[0, -0.65, 0]}>
          <mesh position={[0, 0.2, 0]} castShadow material={materials.walnut}>
            <boxGeometry args={[0.76, 0.08, 0.78]} />
          </mesh>
          <RoundedBox args={[0.72, 0.16, 0.72]} radius={0.05} position={[0, 0.31, 0]} castShadow material={materials.cognacLeather} />
          <RoundedBox args={[0.72, 0.42, 0.16]} radius={0.05} position={[0, 0.56, -0.28]} rotation={[-0.18, 0, 0]} castShadow material={materials.cognacLeather} />
        </group>

        {/* Sculptural Marble & Walnut Coffee Table */}
        <RoundedBox
          args={[1.45, 0.08, 0.92]}
          radius={0.025}
          position={[-2.25, 0.32, 0.58]}
          castShadow
          receiveShadow
          material={materials.marble}
        />
        <mesh position={[-2.62, 0.15, 0.58]} castShadow material={materials.walnut}>
          <cylinderGeometry args={[0.18, 0.22, 0.3, 16]} />
        </mesh>
        <mesh position={[-1.88, 0.15, 0.58]} castShadow material={materials.walnut}>
          <cylinderGeometry args={[0.14, 0.14, 0.3, 16]} />
        </mesh>
        {/* Ceramic Vessel + Art Book on Coffee Table */}
        <mesh position={[-2.05, 0.44, 0.52]} castShadow material={materials.travertine}>
          <cylinderGeometry args={[0.07, 0.11, 0.18, 16]} />
        </mesh>
        <mesh position={[-2.48, 0.38, 0.62]} castShadow material={materials.charcoalSteel}>
          <boxGeometry args={[0.34, 0.04, 0.25]} />
        </mesh>

        {/* Framed Gallery Artwork on Left Living Wall */}
        <mesh position={[-5.46, 1.75, -0.4]} castShadow material={materials.walnut}>
          <boxGeometry args={[0.05, 1.35, 1.85]} />
        </mesh>
        <mesh position={[-5.43, 1.75, -0.4]} material={materials.artwork}>
          <boxGeometry args={[0.02, 1.22, 1.72]} />
        </mesh>

        {/* Pleated Sheer Linen Curtains */}
        {[-1.5, -1.1, -0.7, -0.3, 0.1, 0.5, 0.9, 1.3].map((cz, i) => (
          <mesh key={`curtain-${i}`} position={[-5.25, 1.5, cz]} material={materials.curtain}>
            <cylinderGeometry args={[0.1, 0.12, 2.98, 10]} />
          </mesh>
        ))}

        {/* Gourmet Kitchen: Full-Height Fluted Walnut Cabinetry Wall */}
        <mesh position={[2.4, 1.52, -3.15]} castShadow receiveShadow material={materials.walnut}>
          <boxGeometry args={[4.5, 2.98, 0.72]} />
        </mesh>
        {/* Integrated Dark-Glass Built-in Appliances */}
        <mesh position={[3.95, 1.35, -2.78]} material={materials.darkGlass}>
          <boxGeometry args={[0.72, 1.38, 0.04]} />
        </mesh>
        <mesh position={[3.95, 1.65, -2.75]} material={materials.brushedBrass}>
          <boxGeometry args={[0.52, 0.02, 0.03]} />
        </mesh>
        {/* Calacatta Marble Backsplash & Undercabinet LED Glow */}
        <mesh position={[1.85, 1.42, -2.77]} material={materials.marble}>
          <boxGeometry args={[2.85, 1.12, 0.05]} />
        </mesh>
        <mesh position={[1.85, 1.98, -2.72]} material={materials.warmGlow}>
          <boxGeometry args={[2.75, 0.03, 0.04]} />
        </mesh>
        <pointLight position={[2.0, 1.95, -2.2]} intensity={2.2} distance={5.5} color="#FFE5BF" />

        {/* Monolithic Waterfall Calacatta Marble Kitchen Island */}
        <RoundedBox
          args={[3.35, 0.94, 1.18]}
          radius={0.02}
          position={[2.1, 0.47, -0.68]}
          castShadow
          receiveShadow
          material={materials.marble}
        />
        <mesh position={[2.1, 0.44, -0.68]} castShadow material={materials.walnut}>
          <boxGeometry args={[3.14, 0.84, 0.96]} />
        </mesh>
        {/* Undermount Sink & Brushed Brass Faucet */}
        <mesh position={[1.35, 0.945, -0.68]} material={materials.charcoalSteel}>
          <boxGeometry args={[0.62, 0.02, 0.44]} />
        </mesh>
        <mesh position={[1.35, 1.12, -0.84]} castShadow material={materials.brushedBrass}>
          <cylinderGeometry args={[0.018, 0.022, 0.34, 10]} />
        </mesh>
        <mesh position={[1.35, 1.28, -0.74]} rotation={[Math.PI / 2, 0, 0]} material={materials.brushedBrass}>
          <cylinderGeometry args={[0.016, 0.016, 0.22, 10]} />
        </mesh>

        {/* Designer Bar Stools with Backrests */}
        {[0.95, 1.7, 2.45, 3.2].map((sx, i) => (
          <group key={`stool-${i}`} position={[sx, 0, 0.24]}>
            {[
              [-0.14, 0.34, -0.14],
              [0.14, 0.34, -0.14],
              [-0.14, 0.34, 0.14],
              [0.14, 0.34, 0.14],
            ].map(([lx, ly, lz], j) => (
              <mesh key={j} position={[lx, ly, lz]} castShadow material={materials.charcoalSteel}>
                <cylinderGeometry args={[0.014, 0.014, 0.68, 8]} />
              </mesh>
            ))}
            <RoundedBox
              args={[0.38, 0.07, 0.36]}
              radius={0.025}
              position={[0, 0.69, 0]}
              castShadow
              material={materials.cognacLeather}
            />
            <RoundedBox
              args={[0.36, 0.18, 0.05]}
              radius={0.02}
              position={[0, 0.82, 0.16]}
              castShadow
              material={materials.walnut}
            />
          </group>
        ))}

        {/* Linear Architectural Brass & Glass Island Pendants */}
        <mesh position={[2.1, 2.38, -0.68]} material={materials.brushedBrass}>
          <boxGeometry args={[2.2, 0.035, 0.05]} />
        </mesh>
        {[1.3, 2.1, 2.9].map((px, i) => (
          <group key={`pend-${i}`} position={[px, 2.38, -0.68]}>
            <mesh position={[0, 0.38, 0]} material={materials.charcoalSteel}>
              <cylinderGeometry args={[0.01, 0.01, 0.76, 6]} />
            </mesh>
            <mesh position={[0, -0.12, 0]} material={materials.warmGlow}>
              <sphereGeometry args={[0.095, 16, 16]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================== */}
      {/*  5. UPPER FLOOR SLAB, MASTER SUITE & SPA BATHROOM                  */}
      {/* ================================================================== */}
      {/* Cantilevered Upper Slab with Crisp Dark-Bronze Fascia */}
      <RoundedBox
        args={[12.2, 0.34, 7.8]}
        radius={0.03}
        position={[-0.75, 3.52, -0.92]}
        castShadow
        receiveShadow
        material={materials.concrete}
      />
      {/* Warm Cedar Soffit Underside */}
      <mesh position={[-0.75, 3.33, -0.92]} material={materials.teak}>
        <boxGeometry args={[11.8, 0.03, 7.4]} />
      </mesh>
      {/* Upper Floors: Oak in Bedroom, Veined Marble in Spa Bath */}
      <mesh position={[-2.6, 3.705, -0.95]} receiveShadow material={materials.oakFloor}>
        <boxGeometry args={[6.8, 0.03, 6.95]} />
      </mesh>
      <mesh position={[2.5, 3.705, -0.95]} receiveShadow material={materials.marble}>
        <boxGeometry args={[3.5, 0.03, 6.95]} />
      </mesh>

      {/* Upper Back Wall & Side Partition */}
      <mesh position={[-0.75, 5.1, -4.6]} castShadow receiveShadow material={materials.concrete}>
        <boxGeometry args={[11.8, 2.98, 0.28]} />
      </mesh>
      <mesh position={[-6.25, 5.1, -0.95]} castShadow receiveShadow material={materials.concrete}>
        <boxGeometry args={[0.28, 2.98, 7.6]} />
      </mesh>
      {/* Fluted Walnut Headboard Feature Wall */}
      <mesh position={[-2.2, 5.05, -4.34]} castShadow receiveShadow material={materials.walnut}>
        <boxGeometry args={[4.2, 2.78, 0.16]} />
      </mesh>
      {/* Vertical Warm Cove Glow flanking Headboard */}
      {[-4.32, -0.08].map((lx, i) => (
        <mesh key={`h-glow-${i}`} position={[lx, 5.05, -4.28]} material={materials.warmGlow}>
          <boxGeometry args={[0.04, 2.6, 0.04]} />
        </mesh>
      ))}

      {/* Master Platform Bed & Layered Bedding */}
      <group position={[-2.2, 3.72, -2.5]}>
        {/* Area Rug */}
        <mesh position={[0, 0.015, 0.35]} receiveShadow material={materials.rug}>
          <boxGeometry args={[3.7, 0.02, 3.3]} />
        </mesh>
        {/* Walnut Bed Plinth */}
        <RoundedBox args={[2.55, 0.24, 2.6]} radius={0.04} position={[0, 0.14, 0]} castShadow receiveShadow material={materials.walnut} />
        {/* Crisp Mattress */}
        <RoundedBox args={[2.22, 0.24, 2.26]} radius={0.05} position={[0, 0.36, 0.06]} castShadow material={materials.upholstery} />
        {/* Folded Terracotta Throw Blanket */}
        <RoundedBox args={[2.26, 0.09, 0.78]} radius={0.03} position={[0, 0.48, 0.78]} castShadow material={materials.throwBlanket} />
        {/* Stacked Pillows */}
        {[-0.56, 0.56].map((px, i) => (
          <RoundedBox
            key={`pillow-${i}`}
            args={[0.88, 0.16, 0.44]}
            radius={0.05}
            position={[px, 0.54, -0.82]}
            rotation={[0.24, 0, 0]}
            castShadow
            material={materials.upholstery}
          />
        ))}
        {/* Floating Walnut Nightstands & Globe Bedside Lamps */}
        {[-1.68, 1.68].map((bx, i) => (
          <group key={`night-${i}`} position={[bx, 0.42, -1.38]}>
            <RoundedBox args={[0.58, 0.18, 0.46]} radius={0.025} castShadow material={materials.walnut} />
            <mesh position={[0, 0.16, 0]} material={materials.brushedBrass}>
              <cylinderGeometry args={[0.05, 0.06, 0.14, 12]} />
            </mesh>
            <mesh position={[0, 0.3, 0]} material={materials.warmGlow}>
              <sphereGeometry args={[0.11, 16, 16]} />
            </mesh>
          </group>
        ))}
        <pointLight position={[0, 2.1, -0.5]} intensity={1.85} distance={6.5} color="#FFE7C4" />
      </group>

      {/* Spa Bathroom Sanctuary */}
      <group position={[2.4, 3.72, -1.6]}>
        {/* Frameless Walk-In Shower Glass Partition */}
        <mesh position={[1.48, 1.38, -0.5]} material={materials.glass}>
          <boxGeometry args={[0.04, 2.72, 2.3]} />
        </mesh>
        {/* Overhead Brass Rain Showerhead */}
        <mesh position={[1.95, 2.65, -0.75]} material={materials.brushedBrass}>
          <cylinderGeometry args={[0.24, 0.24, 0.03, 20]} />
        </mesh>
        {/* Sculptural Freestanding Marble Soaking Tub */}
        <RoundedBox
          args={[1.98, 0.62, 0.98]}
          radius={0.28}
          position={[-0.15, 0.32, -0.4]}
          castShadow
          receiveShadow
          material={materials.marble}
        />
        {/* Floor-standing Brushed Brass Tub Filler */}
        <mesh position={[-1.22, 0.48, -0.4]} castShadow material={materials.brushedBrass}>
          <cylinderGeometry args={[0.025, 0.032, 0.94, 12]} />
        </mesh>
        {/* Floating Double Vanity + Vessel Basins + Backlit Mirror */}
        <RoundedBox
          args={[2.1, 0.38, 0.58]}
          radius={0.03}
          position={[0.05, 0.74, -2.42]}
          castShadow
          material={materials.travertine}
        />
        {[-0.5, 0.6].map((vx, i) => (
          <RoundedBox
            key={`basin-${i}`}
            args={[0.52, 0.13, 0.36]}
            radius={0.04}
            position={[vx, 0.98, -2.4]}
            castShadow
            material={materials.marble}
          />
        ))}
        {/* Backlit Architectural Mirror */}
        <mesh position={[0.05, 1.68, -2.74]} rotation={[Math.PI / 2, 0, 0]} material={materials.warmGlow}>
          <cylinderGeometry args={[0.64, 0.64, 0.03, 32]} />
        </mesh>
        <mesh position={[0.05, 1.68, -2.71]} rotation={[Math.PI / 2, 0, 0]} material={materials.mirror}>
          <cylinderGeometry args={[0.58, 0.58, 0.04, 32]} />
        </mesh>
      </group>

      {/* Upper Glass Balustrade with Matte Dark-Bronze Handrail */}
      <mesh position={[-0.75, 4.2, 2.82]} material={materials.glass}>
        <boxGeometry args={[11.4, 0.96, 0.04]} />
      </mesh>
      <mesh position={[-0.75, 4.69, 2.82]} castShadow material={materials.charcoalSteel}>
        <boxGeometry args={[11.5, 0.045, 0.065]} />
      </mesh>

      {/* ================================================================== */}
      {/*  6. UPPER ROOF SLAB, ARCHITECTURAL FASCIA & SKYLIGHT               */}
      {/* ================================================================== */}
      <group ref={roofGroupRef}>
        <RoundedBox
          args={[12.6, 0.36, 8.4]}
          radius={0.03}
          position={[-0.75, 6.72, -0.92]}
          castShadow
          receiveShadow
          material={materials.concrete}
        />
        {/* Crisp Charcoal Parapet Coping Rim */}
        <mesh position={[-0.75, 6.91, -0.92]} castShadow material={materials.charcoalSteel}>
          <boxGeometry args={[12.68, 0.06, 8.48]} />
        </mesh>
        {/* Warm Cedar Roof Overhang Soffit */}
        <mesh position={[-0.75, 6.53, -0.92]} material={materials.teak}>
          <boxGeometry args={[12.1, 0.03, 7.9]} />
        </mesh>
        {/* Architectural Roof Penthouse / Skylight Volume */}
        <RoundedBox
          args={[8.8, 0.42, 5.2]}
          radius={0.03}
          position={[-1.1, 7.1, -1.25]}
          castShadow
          material={materials.travertine}
        />
        <mesh position={[-0.8, 7.33, -1.25]} material={materials.glass}>
          <boxGeometry args={[3.8, 0.06, 2.2]} />
        </mesh>
      </group>

      {/* ================================================================== */}
      {/*  7. RETRACTABLE FRONT GLAZING, MULLIONS & TIMBER BRISE-SOLEIL      */}
      {/* ================================================================== */}
      <group ref={frontFacadeRef}>
        {/* Ground Floor Floor-to-Ceiling Glazing */}
        <mesh position={[-0.6, 1.9, 2.94]} material={materials.glass}>
          <boxGeometry args={[11.0, 3.12, 0.04]} />
        </mesh>
        {/* Anodized Bronze Vertical Mullions & Transoms */}
        {[-6.0, -3.2, -0.5, 2.2, 4.8].map((mx, i) => (
          <mesh key={`gm-${i}`} position={[mx, 1.9, 2.96]} castShadow material={materials.charcoalSteel}>
            <boxGeometry args={[0.085, 3.16, 0.13]} />
          </mesh>
        ))}
        <mesh position={[-0.6, 0.36, 2.96]} material={materials.charcoalSteel}>
          <boxGeometry args={[11.1, 0.07, 0.14]} />
        </mesh>
        <mesh position={[-0.6, 3.44, 2.96]} material={materials.charcoalSteel}>
          <boxGeometry args={[11.1, 0.07, 0.14]} />
        </mesh>
        {/* Vertical Natural Teak Brise-Soleil Sun Louvers */}
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh
            key={`louver-${i}`}
            position={[-5.75 + i * 0.25, 1.9, 3.04]}
            rotation={[0, 0.24, 0]}
            castShadow
            material={materials.teak}
          >
            <boxGeometry args={[0.065, 3.12, 0.18]} />
          </mesh>
        ))}

        {/* Upper Floor Panoramic Glazing & Mullions */}
        <mesh position={[-0.75, 5.1, 2.66]} material={materials.glass}>
          <boxGeometry args={[11.1, 2.92, 0.04]} />
        </mesh>
        {[-6.0, -3.4, -0.6, 2.1, 4.4].map((mx, i) => (
          <mesh key={`um-${i}`} position={[mx, 5.1, 2.68]} castShadow material={materials.charcoalSteel}>
            <boxGeometry args={[0.08, 2.96, 0.12]} />
          </mesh>
        ))}
      </group>

      {/* ================================================================== */}
      {/*  8. INFINITY SWIMMING POOL, TIMBER DECK & OUTDOOR PERGOLA          */}
      {/* ================================================================== */}
      <group position={[2.8, 0, 4.65]}>
        {/* Main Stepped Natural Teak Timber Deck (recessed around pool opening) */}
        {/* Left deck lounge area */}
        <RoundedBox
          args={[2.75, 0.24, 5.4]}
          radius={0.03}
          position={[-2.68, 0.12, 0]}
          castShadow
          receiveShadow
          material={materials.teak}
        />
        {/* Rear deck apron between villa and pool */}
        <RoundedBox
          args={[5.4, 0.24, 1.35]}
          radius={0.03}
          position={[1.35, 0.12, -2.02]}
          castShadow
          receiveShadow
          material={materials.teak}
        />
        {/* Right deck border */}
        <RoundedBox
          args={[1.15, 0.24, 4.15]}
          radius={0.03}
          position={[3.48, 0.12, 0.62]}
          castShadow
          receiveShadow
          material={materials.teak}
        />
        {/* Lower stepped teak terrace surround */}
        <RoundedBox
          args={[8.9, 0.14, 6.0]}
          radius={0.03}
          position={[0.38, -0.05, 0.28]}
          receiveShadow
          material={materials.teak}
        />

        {/* Travertine Pool Coping Border (4 perimeter strips leaving hollow basin) */}
        <mesh position={[0.45, 0.22, -1.28]} receiveShadow castShadow material={materials.travertine}>
          <boxGeometry args={[4.96, 0.16, 0.24]} />
        </mesh>
        <mesh position={[-1.91, 0.22, 0.35]} receiveShadow castShadow material={materials.travertine}>
          <boxGeometry args={[0.24, 0.16, 3.5]} />
        </mesh>
        <mesh position={[2.81, 0.22, 0.35]} receiveShadow castShadow material={materials.travertine}>
          <boxGeometry args={[0.24, 0.16, 3.5]} />
        </mesh>
        <mesh position={[0.45, 0.16, 1.98]} receiveShadow material={materials.travertine}>
          <boxGeometry args={[4.96, 0.14, 0.24]} />
        </mesh>

        {/* Recessed Deep Mosaic Pool Basin Floor & Interior Walls */}
        <mesh position={[0.45, 0.03, 0.35]} receiveShadow material={materials.poolMosaic}>
          <boxGeometry args={[4.48, 0.06, 3.04]} />
        </mesh>
        <mesh position={[0.45, 0.15, -1.15]} receiveShadow material={materials.poolMosaic}>
          <boxGeometry args={[4.48, 0.24, 0.05]} />
        </mesh>
        <mesh position={[-1.77, 0.15, 0.35]} receiveShadow material={materials.poolMosaic}>
          <boxGeometry args={[0.05, 0.24, 3.04]} />
        </mesh>
        <mesh position={[2.67, 0.15, 0.35]} receiveShadow material={materials.poolMosaic}>
          <boxGeometry args={[0.05, 0.24, 3.04]} />
        </mesh>
        {/* Submerged Shallow Baja Entry Step */}
        <mesh position={[-1.25, 0.1, -0.68]} receiveShadow material={materials.poolMosaic}>
          <boxGeometry args={[1.05, 0.12, 0.92]} />
        </mesh>
        {/* Underwater Pool Cove Glow Strips */}
        <mesh position={[0.45, 0.18, -1.11]} material={materials.poolGlow}>
          <boxGeometry args={[4.1, 0.035, 0.03]} />
        </mesh>

        {/* Animated Reflective Pool Water Surface */}
        <mesh ref={poolWaterRef} position={[0.45, 0.255, 0.35]} material={materials.water}>
          <boxGeometry args={[4.46, 0.04, 3.04]} />
        </mesh>
        {/* Glass Infinity Weir Edge */}
        <mesh position={[0.45, 0.22, 1.88]} material={materials.glass}>
          <boxGeometry args={[4.52, 0.24, 0.05]} />
        </mesh>

        {/* Open Architectural Cedar Pergola Beams (angled cleanly over poolside loungers) */}
        <group position={[-2.68, 0.24, -0.55]}>
          {[
            [-1.1, 1.35, -1.35],
            [-1.1, 1.35, 1.25],
          ].map(([px, py, pz], i) => (
            <mesh key={`perg-post-${i}`} position={[px, py, pz]} castShadow material={materials.charcoalSteel}>
              <boxGeometry args={[0.08, 2.7, 0.08]} />
            </mesh>
          ))}
          {/* Cantilevered cedar pergola rafters extending cleanly without blocking interior view */}
          <mesh position={[-0.25, 2.72, -1.35]} castShadow material={materials.charcoalSteel}>
            <boxGeometry args={[1.85, 0.08, 0.09]} />
          </mesh>
          <mesh position={[-0.25, 2.72, 1.25]} castShadow material={materials.charcoalSteel}>
            <boxGeometry args={[1.85, 0.08, 0.09]} />
          </mesh>
          {Array.from({ length: 8 }).map((_, i) => (
            <mesh key={`perg-slat-${i}`} position={[-1.08 + i * 0.24, 2.74, -0.05]} castShadow material={materials.teak}>
              <boxGeometry args={[0.055, 0.09, 2.72]} />
            </mesh>
          ))}
        </group>

        {/* Luxury Poolside Teak Sun Loungers */}
        {[-3.15, -2.05].map((lx, i) => (
          <group key={`lounger-${i}`} position={[lx, 0.24, -0.55]}>
            <mesh position={[0, 0.09, 0]} castShadow material={materials.teak}>
              <boxGeometry args={[0.8, 0.08, 1.92]} />
            </mesh>
            <RoundedBox
              args={[0.74, 0.13, 1.85]}
              radius={0.04}
              position={[0, 0.19, 0]}
              castShadow
              material={materials.upholstery}
            />
            <RoundedBox
              args={[0.72, 0.12, 0.62]}
              radius={0.04}
              position={[0, 0.4, -0.72]}
              rotation={[0.48, 0, 0]}
              castShadow
              material={materials.upholstery}
            />
          </group>
        ))}

        {/* Travertine Poolside Side Table */}
        <mesh position={[-2.6, 0.42, -0.8]} castShadow material={materials.travertine}>
          <cylinderGeometry args={[0.2, 0.2, 0.36, 16]} />
        </mesh>

        {/* Architectural Planters with Organic Greenery */}
        {[
          [-3.55, 0.34, 1.95],
          [3.45, 0.34, -1.95],
        ].map(([px, py, pz], i) => (
          <group key={`planter-${i}`} position={[px, py, pz]}>
            <RoundedBox args={[0.92, 0.44, 0.92]} radius={0.03} castShadow material={materials.concrete} />
            <mesh position={[0, 0.38, 0]} castShadow material={materials.foliageMid}>
              <sphereGeometry args={[0.36, 16, 14]} />
            </mesh>
            <mesh position={[0.16, 0.52, -0.1]} castShadow material={materials.foliageLight}>
              <sphereGeometry args={[0.24, 14, 12]} />
            </mesh>
            <mesh position={[-0.16, 0.48, 0.14]} castShadow material={materials.foliageDark}>
              <sphereGeometry args={[0.22, 14, 12]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================== */}
      {/*  9. NATURAL ARCHITECTURAL LANDSCAPING & TREES                      */}
      {/* ================================================================== */}
      <ArchitecturalTree
        position={[-9.2, -0.2, 2.2]}
        scale={1.15}
        barkMat={materials.bark}
        foliageDarkMat={materials.foliageDark}
        foliageMidMat={materials.foliageMid}
        foliageLightMat={materials.foliageLight}
      />
      <ArchitecturalTree
        position={[8.4, -0.2, -2.8]}
        scale={1.25}
        barkMat={materials.bark}
        foliageDarkMat={materials.foliageDark}
        foliageMidMat={materials.foliageMid}
        foliageLightMat={materials.foliageLight}
      />
      <ArchitecturalTree
        position={[-8.8, -0.2, -6.2]}
        scale={0.95}
        barkMat={materials.bark}
        foliageDarkMat={materials.foliageDark}
        foliageMidMat={materials.foliageMid}
        foliageLightMat={materials.foliageLight}
      />

      {/* Sculpted Perimeter Hedges */}
      <RoundedBox
        args={[7.5, 0.68, 0.72]}
        radius={0.14}
        position={[-7.6, 0.14, -6.8]}
        castShadow
        receiveShadow
        material={materials.foliageDark}
      />
      <RoundedBox
        args={[0.72, 0.65, 6.2]}
        radius={0.14}
        position={[9.5, 0.14, 1.4]}
        castShadow
        receiveShadow
        material={materials.foliageDark}
      />
    </group>
  );
}

export default function HeroResidence3D({
  progressRef,
  reducedMotion,
  active = true,
}: {
  progressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  active?: boolean;
}) {
  return (
    <SceneErrorBoundary>
      <Canvas
        frameloop={active ? 'always' : 'never'}
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [15.4, 5.4, 19.4], fov: 35, near: 0.2, far: 140 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
      >
        <color attach="background" args={['#DCE8E6']} />
        <fog attach="fog" args={['#DCE8E6', 32, 74]} />

        {/* Natural Architectural Daylight + Sky Bounce */}
        <hemisphereLight args={['#F5FAFC', '#B6B9AD', 1.25]} />
        <directionalLight
          position={[18, 24, 15]}
          intensity={2.65}
          color="#FFF5E4"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0003}
          shadow-normalBias={0.03}
          shadow-camera-left={-20}
          shadow-camera-right={20}
          shadow-camera-top={20}
          shadow-camera-bottom={-20}
        />
        <directionalLight position={[-14, 11, -12]} intensity={0.72} color="#CBE0E6" />

        <Suspense fallback={null}>
          <Environment resolution={256} frames={1} environmentIntensity={0.6}>
            <Lightformer form="circle" intensity={3.2} position={[18, 22, 14]} scale={[6, 6, 1]} color="#FFF6E5" />
            <Lightformer form="rect" intensity={1.8} position={[0, 14, 0]} scale={[26, 26, 1]} rotation={[Math.PI / 2, 0, 0]} color="#DCECF2" />
            <Lightformer form="rect" intensity={1.1} position={[-12, 4, 4]} scale={[14, 8, 1]} color="#E8F0ED" />
            <Lightformer form="rect" intensity={0.9} position={[12, 3, -8]} scale={[14, 8, 1]} color="#D6CEC0" />
          </Environment>

          <ModernLuxuryHouse
            progressRef={progressRef}
            reducedMotion={reducedMotion}
          />

          <ContactShadows
            position={[0, -0.68, 0.8]}
            opacity={0.34}
            scale={38}
            blur={2.2}
            far={12}
            color="#1B2A29"
          />
        </Suspense>
      </Canvas>
    </SceneErrorBoundary>
  );
}
