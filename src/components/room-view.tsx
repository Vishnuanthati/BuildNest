'use client';

import { Html, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Component, type ReactNode } from 'react';
import type { Listing } from '@/lib/data';
import type { LightingEnvironment, RoomInteriorConfig } from '@/lib/interior-catalog';
import { Furniture, Solid } from './room-furniture';

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p>3D rendering is unavailable. Use the floor plan or property list.</p>
    ) : (
      this.props.children
    );
  }
}

function Block({
  size,
  at,
  color,
}: {
  size: [number, number, number];
  at: [number, number, number];
  color: string;
}) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

interface RoomProps {
  name: string;
  width: number;
  depth: number;
  colors: readonly string[];
  wall: string;
  stone: boolean;
  furnished: boolean;
  evening: boolean;
  eyeLevel: boolean;
  roomConfig?: RoomInteriorConfig;
  lightingMode?: LightingEnvironment;
  cameraResetToken?: number;
  selectedFurnitureId?: string | null;
  onSelectFurniture?: (id: string) => void;
}

export default function RoomView({
  name,
  width: w,
  depth: d,
  colors,
  wall,
  stone,
  furnished,
  evening,
  eyeLevel,
  roomConfig,
  lightingMode,
  cameraResetToken = 0,
  selectedFurnitureId,
  onSelectFurniture,
}: RoomProps) {
  const span = Math.max(w, d, 3);
  const target: [number, number, number] = eyeLevel ? [0, 1.15, -d * 0.25] : [0, 0.68, 0];
  const camera: [number, number, number] = eyeLevel
    ? [w * 0.33, 1.58, d * 0.46]
    : [span * 1.14, span * 0.98 + 1.2, span * 1.34];

  const isDarkLight =
    evening || lightingMode === 'Evening light' || lightingMode === 'Night lighting';
  const isWarmLight = lightingMode === 'Warm lighting' || isDarkLight;
  const isCoolLight = lightingMode === 'Cool lighting';

  const baseFloorHex = roomConfig?.floorColor;
  const isStoneMat =
    roomConfig?.flooringMaterial === 'Marble' ||
    roomConfig?.flooringMaterial === 'Granite' ||
    roomConfig?.flooringMaterial === 'Ceramic tiles' ||
    roomConfig?.flooringMaterial === 'Vitrified tiles' ||
    roomConfig?.flooringMaterial === 'Natural stone' ||
    stone;

  const planks = Math.min(24, Math.max(4, Math.ceil(w / (isStoneMat ? 0.65 : 0.25))));
  const floorColors = baseFloorHex
    ? [baseFloorHex, baseFloorHex, baseFloorHex]
    : isStoneMat
      ? ['#cdc5b8', '#d7cfc1', '#c9c2b9']
      : ['#c69d76', '#bc926c', '#cea987'];

  const floorRoughness =
    roomConfig?.floorFinish === 'Glossy'
      ? 0.16
      : roomConfig?.floorFinish === 'Textured'
        ? 0.88
        : 0.72;

  const dark = roomConfig?.windowFrameColor ?? '#47443e';
  const wood = roomConfig?.furnitureColor ?? colors[2];
  const leftWallHex = roomConfig?.leftWallColor || roomConfig?.accentWallColor || wall;
  const backWallHex = roomConfig?.backWallColor || roomConfig?.wallColor || wall;
  const curtainHex = roomConfig?.curtainColor ?? '#e5dfd3';
  const lightIntensityScale = roomConfig?.lightIntensity ?? 1;
  const lightColorHex = isCoolLight ? '#e2f2ff' : isWarmLight ? '#ffce89' : '#fff4dd';

  return (
    <div className="room-canvas" aria-label={name + ' furnished concept viewer'}>
      <Boundary>
        <Canvas
          key={`${String(eyeLevel)}-${name}-${w.toFixed(1)}-${d.toFixed(1)}-${cameraResetToken}`}
          frameloop="demand"
          dpr={[1, 1.5]}
          shadows
          camera={{ position: camera, fov: eyeLevel ? 74 : 42, near: 0.025, far: span * 12 }}
        >
          <color
            attach="background"
            args={[
              lightingMode === 'Night lighting'
                ? '#1a222b'
                : isDarkLight
                  ? '#353c42'
                  : '#ede7dc',
            ]}
          />
          <hemisphereLight
            args={[
              isDarkLight ? '#c8c4da' : '#fff6e1',
              '#ae9384',
              (isDarkLight ? 0.85 : 1.65) * lightIntensityScale,
            ]}
          />
          <directionalLight
            position={[w * 0.45, 6, d * 0.4]}
            intensity={(isDarkLight ? 0.48 : 2.2) * lightIntensityScale}
            color="#fff0d5"
            castShadow
            shadow-normalBias={0.025}
          />
          <pointLight
            position={[-w * 0.22, 2.35, -d * 0.15]}
            color={lightColorHex}
            intensity={(isDarkLight ? 18 : 4) * lightIntensityScale}
            distance={span * 2}
          />

          {/* Subfloor slab */}
          <Solid at={[0, -0.09, 0]} size={[w, 0.16, d]} color={dark} />
          {Array.from({ length: planks }, (_, i) => (
            <Solid
              key={i}
              at={[((i + 0.5) * w) / planks - w / 2, 0, 0]}
              size={[(w / planks) * 0.989, 0.045, d]}
              color={floorColors[i % 3]}
              roughness={floorRoughness}
            />
          ))}

          {/* Left Wall + Baseboard */}
          <Solid at={[-w / 2, 1.38, 0]} size={[0.08, 2.76, d]} color={leftWallHex} />
          <Solid at={[-w / 2 + 0.05, 0.1, 0]} size={[0.05, 0.16, d]} color={wood} />

          {/* Back Wall + Accent Panels */}
          <Solid at={[0, 1.38, -d / 2]} size={[w, 2.76, 0.08]} color={backWallHex} />
          <Solid at={[0, 0.1, -d / 2 + 0.05]} size={[w, 0.16, 0.05]} color={wood} />

          {roomConfig?.wallTreatment === 'Wooden wall panels' &&
            Array.from({ length: 6 }, (_, i) => (
              <Solid
                key={i}
                at={[-w * 0.35 + i * w * 0.14, 1.4, -d / 2 + 0.055]}
                size={[w * 0.08, 2.3, 0.03]}
                color={wood}
              />
            ))}

          {roomConfig?.wallArt && (
            <Solid
              at={[0, 1.55, -d / 2 + 0.06]}
              size={[Math.min(1.6, w * 0.32), 0.72, 0.03]}
              color={roomConfig.decorColor}
            />
          )}

          {/* Window on Left Wall */}
          <Solid at={[-w / 2 + 0.058, 1.75, -d * 0.035]} size={[0.06, 1.32, d * 0.52]} color={dark} />
          <Solid
            at={[-w / 2 + 0.092, 1.75, -d * 0.035]}
            size={[0.022, 1.21, d * 0.49]}
            color={isDarkLight ? '#677888' : '#b9d6da'}
          />
          <Solid at={[-w / 2 + 0.11, 1.75, -d * 0.035]} size={[0.025, 1.24, d * 0.012]} color={dark} />
          <Solid at={[-w / 2 + 0.135, 1.07, -d * 0.035]} size={[0.22, 0.08, d * 0.55]} color={wood} />

          {/* Curtains */}
          {roomConfig?.decor.curtains !== false && (
            <>
              <Solid at={[-w / 2 + 0.13, 1.55, -d * 0.33]} size={[0.1, 2.2, d * 0.1]} color={curtainHex} />
              <Solid at={[-w / 2 + 0.13, 1.55, d * 0.26]} size={[0.1, 2.2, d * 0.1]} color={curtainHex} />
            </>
          )}

          {/* Ceiling cove / fixtures: render perimeter crown in 3D cutaway so furniture stays completely unobstructed, full ceiling & fan in Eye level */}
          {roomConfig?.coveLighting &&
            (eyeLevel ? (
              <Solid
                at={[0, 2.68, -d * 0.15]}
                size={[w * 0.65, 0.06, d * 0.65]}
                color={roomConfig.ceilingColor}
              />
            ) : (
              <>
                <Solid at={[0, 2.71, -d / 2 + 0.14]} size={[w * 0.96, 0.06, 0.22]} color={roomConfig.ceilingColor} />
                <Solid at={[-w / 2 + 0.14, 2.71, 0]} size={[0.22, 0.06, d * 0.96]} color={roomConfig.ceilingColor} />
              </>
            ))}
          {eyeLevel && roomConfig?.lightingFixture === 'Chandeliers' && (
            <group position={[0, 2.45, 0]}>
              <Solid at={[0, 0.15, 0]} size={[0.04, 0.3, 0.04]} color={dark} />
              <Solid at={[0, 0, 0]} size={[0.45, 0.1, 0.45]} color="#d9a441" soft />
            </group>
          )}
          {eyeLevel && roomConfig?.ceilingFan && (
            <group position={[0, 2.6, 0]}>
              <Solid at={[0, 0.08, 0]} size={[0.06, 0.2, 0.06]} color={dark} />
              <Solid at={[0, -0.02, 0]} size={[0.9, 0.03, 0.12]} color={wood} />
              <Solid at={[0, -0.02, 0]} size={[0.12, 0.03, 0.9]} color={wood} />
            </group>
          )}

          {furnished && (
            <Furniture
              name={name}
              w={w}
              d={d}
              accent={colors[1]}
              wood={wood}
              roomConfig={roomConfig}
              selectedFurnitureId={selectedFurnitureId}
              onSelectFurniture={onSelectFurniture}
            />
          )}

          <OrbitControls
            target={target}
            enableDamping
            minDistance={0.25}
            maxDistance={span * 3}
            maxPolarAngle={Math.PI / 2.04}
          />
        </Canvas>
      </Boundary>
    </div>
  );
}

export function DevelopmentScene({
  data,
  onOpen,
}: {
  data: Listing[];
  onOpen: (p: Listing) => void;
}) {
  const span = Math.max(14, data.length * 5);
  return (
    <div style={{ height: 350 }}>
      <Boundary>
        <Canvas key={span} camera={{ position: [span * 0.45, span * 0.95, span], fov: 42 }}>
          <ambientLight intensity={2} />
          <directionalLight position={[8, 12, 6]} intensity={2} />
          <Block at={[0, -0.2, 0]} size={[span + 4, 0.3, 12]} color="#a8c4aa" />
          <Block at={[0, 0.02, 3.5]} size={[span + 4, 0.12, 2.4]} color="#627185" />
          {data.map((p, i) => (
            <group key={p.id} position={[(i - (data.length - 1) / 2) * 5, 0, -1]}>
              <mesh onClick={() => onOpen(p)}>
                <boxGeometry args={[4.6, 0.35, 6]} />
                <meshStandardMaterial
                  color={
                    p.status === 'Sold'
                      ? '#a3aab4'
                      : p.status === 'Reserved'
                        ? '#e4bc80'
                        : '#77b3a0'
                  }
                />
              </mesh>
              <Html center position={[0, 0.5, 0]}>
                <button
                  style={{
                    background: 'white',
                    borderRadius: 6,
                    fontSize: 11,
                    whiteSpace: 'nowrap',
                    padding: 4,
                  }}
                  onClick={() => onOpen(p)}
                >
                  {p.name.split(' · ')[0]}
                  <br />
                  {p.status}
                </button>
              </Html>
            </group>
          ))}
          <Html position={[0, 0.2, 4.4]} center>
            Road
          </Html>
          <Html position={[-span / 2, 1, -5]}>↑ N</Html>
          <OrbitControls maxPolarAngle={Math.PI / 2.2} />
        </Canvas>
      </Boundary>
    </div>
  );
}
