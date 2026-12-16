'use client';

import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Component, Suspense } from 'react';
import { type Design, type Feasibility, fit, geometry } from '@/lib/engine';
import type { StudioConfig } from '@/lib/studio-architect';
import { Residence } from './residence';

export type CameraViewPreset = 'perspective' | 'front' | 'rear' | 'left' | 'right' | 'top';

function Block({
  position,
  scale,
  color,
  roughness = 0.75,
  transparent = false,
  opacity = 1,
}: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  roughness?: number;
  transparent?: boolean;
  opacity?: number;
}) {
  return (
    <mesh position={position} castShadow={!transparent} receiveShadow>
      <boxGeometry args={scale} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        transparent={transparent}
        opacity={opacity}
      />
    </mesh>
  );
}

function House({
  design,
  result,
  config,
  floorFilter,
  exploded,
  interiorCutaway,
}: {
  design: Design;
  result: Feasibility;
  config?: StudioConfig;
  floorFilter: number | 'all';
  exploded: boolean;
  interiorCutaway: boolean;
}) {
  const g = geometry(result, design);
  return (
    <group
      position={[g.x + g.width / 2 - result.width / 2, 0.12, g.y + g.depth / 2 - result.depth / 2]}
      rotation={[0, (design.rotation * Math.PI) / 180, 0]}
    >
      <Residence
        design={design}
        config={config}
        floorFilter={floorFilter}
        exploded={exploded}
        interiorCutaway={interiorCutaway}
      />
    </group>
  );
}

function Tree({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.13, 2.1, 9]} />
        <meshStandardMaterial color="#786349" />
      </mesh>
      {[
        [0, 2.6, 0, 1.04],
        [-0.5, 2.08, 0.12, 0.69],
        [0.49, 2.28, 0.17, 0.77],
        [0.05, 2.09, -0.47, 0.71],
      ].map(([cx, y, cz, r], i) => (
        <mesh key={i} position={[cx, y, cz]} scale={[r, r * 1.18, r]} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={['#738358', '#748254', '#839264', '#596e4c'][i]}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}

class SceneBoundary extends Component<{ children: React.ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="scene-fallback">
        3D is unavailable on this device. Open the 2D plan in Building Studio.
      </div>
    ) : (
      this.props.children
    );
  }
}

export default function Scene({
  result,
  design,
  top = false,
  frontage = 'South',
  presentation = false,
  config,
  viewPreset,
  floorFilter = 'all',
  exploded = false,
  interiorCutaway = false,
  nightMode = false,
  cameraResetToken = 0,
}: {
  result: Feasibility;
  design: Design;
  top?: boolean;
  frontage?: string;
  presentation?: boolean;
  config?: StudioConfig;
  viewPreset?: CameraViewPreset;
  floorFilter?: number | 'all';
  exploded?: boolean;
  interiorCutaway?: boolean;
  nightMode?: boolean;
  cameraResetToken?: number;
}) {
  const bad = fit(result, design) === 'Exceeds Checked Limits';
  const baseHeight = geometry(result, design).height;
  const height = exploded ? baseHeight * 1.35 : baseHeight;
  const span = Math.max(result.width, result.depth, design.width, design.depth, height, 8);
  const targetY = presentation ? height * 0.44 : height * 0.34;

  const activePreset: CameraViewPreset = viewPreset ?? (top ? 'top' : 'perspective');
  const camPos: [number, number, number] = (() => {
    switch (activePreset) {
      case 'top':
        return [0, span * 2, 0.01];
      case 'front':
        return [0, height * 0.45, span * 1.65];
      case 'rear':
        return [0, height * 0.45, -span * 1.65];
      case 'left':
        return [-span * 1.65, height * 0.45, 0];
      case 'right':
        return [span * 1.65, height * 0.45, 0];
      default:
        return [span * 0.94, span * (presentation ? 0.65 : 1.05), span * 1.42];
    }
  })();

  return (
    <SceneBoundary>
      <Canvas
        frameloop="demand"
        shadows
        camera={{
          position: camPos,
          fov: 37,
          far: Math.max(300, span * 10),
        }}
        dpr={[1, 1.5]}
      >
        <color attach="background" args={[nightMode ? '#141e28' : '#e9e5db']} />
        <hemisphereLight
          args={[
            nightMode ? '#7c93b5' : '#fff7e5',
            nightMode ? '#222b35' : '#a99e8f',
            nightMode ? 0.65 : 1.65,
          ]}
        />
        <directionalLight
          position={[12, 22, 12]}
          intensity={nightMode ? 0.7 : 2.6}
          color={nightMode ? '#a5c4f3' : '#ffffff'}
          shadow-normalBias={0.045}
          shadow-camera-left={-span}
          shadow-camera-right={span}
          shadow-camera-top={span}
          shadow-camera-bottom={-span}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        {nightMode && (
          <>
            <pointLight position={[0, 2.5, result.depth * 0.25]} intensity={14} distance={18} color="#ffcf87" />
            <pointLight position={[0, height * 0.65, 0]} intensity={10} distance={16} color="#ffdf9e" />
          </>
        )}

        <Suspense fallback={null}>
          <group>
            {/* Plot ground pad */}
            <Block
              position={[0, -0.17, 0]}
              scale={[result.width, 0.35, result.depth]}
              color={config?.outdoor.privateGarden ? '#7f9c65' : '#a2ac85'}
            />
            {/* Front road */}
            <Block
              position={[0, -0.14, result.depth / 2 + 2]}
              scale={[result.width + 9, 0.25, 3.8]}
              color="#767571"
            />
            {[-6, -3, 0, 3, 6].map((x) => (
              <Block
                key={x}
                position={[x, 0.001, result.depth / 2 + 2]}
                scale={[1.5, 0.015, 0.09]}
                color="#fbfaf3"
              />
            ))}

            {/* Boundary compound wall & front gate when enabled */}
            {config?.outdoor.boundaryWall && !presentation && (
              <group>
                <Block position={[-result.width / 2, 0.55, 0]} scale={[0.18, 1.1, result.depth]} color="#d7d2c8" />
                <Block position={[result.width / 2, 0.55, 0]} scale={[0.18, 1.1, result.depth]} color="#d7d2c8" />
                <Block position={[0, 0.55, -result.depth / 2]} scale={[result.width, 1.1, 0.18]} color="#d7d2c8" />
                <Block position={[-result.width * 0.27, 0.55, result.depth / 2]} scale={[result.width * 0.44, 1.1, 0.18]} color="#d7d2c8" />
                <Block position={[result.width * 0.32, 0.55, result.depth / 2]} scale={[result.width * 0.34, 1.1, 0.18]} color="#d7d2c8" />
                <Block position={[0.04 * result.width, 0.52, result.depth / 2]} scale={[result.width * 0.22, 1.0, 0.08]} color="#49453f" />
              </group>
            )}

            {/* Swimming pool in rear/side courtyard when enabled */}
            {config?.outdoor.swimmingPool && !presentation && (
              <group position={[result.width * 0.22, 0.06, -result.depth / 2 + 1.4]}>
                <Block position={[0, 0, 0]} scale={[3.4, 0.12, 2.0]} color="#d9d6ce" />
                <Block
                  position={[0, 0.04, 0]}
                  scale={[3.0, 0.08, 1.65]}
                  color="#38bdf8"
                  roughness={0.12}
                  transparent
                  opacity={0.85}
                />
              </group>
            )}

            {/* Parked car pavilion if car parking is active */}
            {config?.outdoor.carParking && !presentation && (
              <group position={[-result.width * 0.28, 0.45, result.depth / 2 - 1.5]}>
                <Block position={[0, 0, 0]} scale={[1.6, 0.45, 3.2]} color="#2b4c57" roughness={0.35} />
                <Block position={[0, 0.38, -0.15]} scale={[1.38, 0.38, 1.65]} color="#436578" roughness={0.2} />
              </group>
            )}

            {/* Buildable setback envelope */}
            {!presentation && result.footprint !== undefined && (
              <mesh
                position={[0, 0.025, (result.rear! - result.front!) / 2]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[result.buildWidth, result.buildDepth]} />
                <meshStandardMaterial
                  color={bad ? '#e7b4a6' : '#99d3c4'}
                  transparent
                  opacity={0.8}
                />
              </mesh>
            )}
            {!presentation && result.maxHeight !== undefined && (
              <mesh position={[0, result.maxHeight / 2, (result.rear! - result.front!) / 2]}>
                <boxGeometry args={[result.buildWidth, result.maxHeight, result.buildDepth]} />
                <meshBasicMaterial color="#348b83" wireframe transparent opacity={0.22} />
              </mesh>
            )}

            <House
              design={design}
              result={result}
              config={config}
              floorFilter={floorFilter}
              exploded={exploded}
              interiorCutaway={interiorCutaway}
            />

            {[-1, 1].map((s) => (
              <Tree key={s} x={s * (result.width / 2 - 0.45)} z={-result.depth / 2 + 0.5} />
            ))}
            {config?.outdoor.privateGarden && (
              <Tree x={-result.width / 2 + 1.8} z={-result.depth / 2 + 1.6} />
            )}

            {/* North Compass */}
            <group
              position={[-result.width / 2 - 2, 0.05, -result.depth / 2]}
              rotation={[
                0,
                ({ South: 0, North: Math.PI, East: -Math.PI / 2, West: Math.PI / 2 } as Record<
                  string,
                  number
                >)[frontage] ?? 0,
                0,
              ]}
            >
              <Block position={[0, 0, 0]} scale={[0.08, 0.05, 1.5]} color="#294e62" />
              <mesh position={[0, 0, -0.95]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.25, 0.5, 3]} />
                <meshStandardMaterial color="#294e62" />
              </mesh>
            </group>
          </group>

          <ContactShadows
            position={[0, -0.36, 0]}
            frames={1}
            key={JSON.stringify([design, exploded, floorFilter, config?.exterior.wallColor])}
            opacity={0.34}
            scale={Math.max(65, span * 2)}
            blur={2}
            far={30}
          />
          <Grid
            position={[0, -0.4, 0]}
            args={[80, 80]}
            cellSize={1}
            cellThickness={0.4}
            cellColor={nightMode ? '#293745' : '#d1cabd'}
            sectionColor={nightMode ? '#3a4b5c' : '#c0b8ab'}
            sectionSize={5}
            fadeDistance={65}
          />
        </Suspense>

        <OrbitControls
          key={`${activePreset}-${cameraResetToken}`}
          makeDefault
          enablePan
          target={[0, targetY, 0]}
          minDistance={span * 0.32}
          maxDistance={span * 4}
          enableDamping
          maxPolarAngle={Math.PI / 2.1}
        />
      </Canvas>
    </SceneBoundary>
  );
}
