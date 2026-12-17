'use client';

import { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import {
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  Play,
  RotateCw,
  Square,
  Sun,
} from 'lucide-react';
import type { GeneratedBuildingPlan, PlanRoom } from '@/lib/design-studio';

const FT_TO_M = 0.3048;

class StudioWebGLErrorBoundary extends Component<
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
        <div className="flex h-[420px] items-center justify-center rounded-2xl border border-[#E6DEC8] bg-[#FFFFFF] p-6 text-center text-sm text-[#1C1710]">
          3D hardware preview is unavailable on this browser. Switch to the synchronized 2D Floor Plan view.
        </div>
      );
    }
    return this.props.children;
  }
}

function flooringColor(flooring: string): string {
  if (/wood|oak|timber/i.test(flooring)) return '#B68557';
  if (/lawn|garden/i.test(flooring)) return '#5E925F';
  if (/paver|granite/i.test(flooring)) return '#7D8689';
  if (/deck/i.test(flooring)) return '#9D7B5A';
  return '#E4DDD1';
}

function RoomFurnitureMesh({
  room,
  yBase,
  accentColor,
}: {
  room: PlanRoom;
  yBase: number;
  accentColor: string;
}) {
  const cx = room.xFt * FT_TO_M + (room.widthFt * FT_TO_M) / 2;
  const cz = room.yFt * FT_TO_M + (room.depthFt * FT_TO_M) / 2;
  const rw = room.widthFt * FT_TO_M;
  const rd = room.depthFt * FT_TO_M;

  if (room.kind === 'living' || room.kind === 'lobby') {
    return (
      <group position={[cx, yBase, cz]}>
        {/* Sofa + Table */}
        <mesh position={[0, 0.25, -rd * 0.18]} castShadow>
          <boxGeometry args={[Math.min(2.1, rw * 0.55), 0.5, 0.78]} />
          <meshStandardMaterial color="#586F6D" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.22, rd * 0.14]} castShadow>
          <boxGeometry args={[Math.min(1.1, rw * 0.32), 0.28, 0.65]} />
          <meshStandardMaterial color="#B58458" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (room.kind === 'bedroom') {
    return (
      <group position={[cx, yBase, cz]}>
        <mesh position={[0, 0.24, -rd * 0.1]} castShadow>
          <boxGeometry args={[Math.min(1.7, rw * 0.56), 0.42, Math.min(2.0, rd * 0.56)]} />
          <meshStandardMaterial color="#ECE6DC" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.52, -rd * 0.34]} castShadow>
          <boxGeometry args={[Math.min(1.72, rw * 0.57), 0.55, 0.12]} />
          <meshStandardMaterial color={accentColor} roughness={0.65} />
        </mesh>
      </group>
    );
  }

  if (room.kind === 'kitchen' || room.kind === 'dining') {
    return (
      <group position={[cx, yBase, cz]}>
        <mesh position={[rw * 0.22, 0.44, -rd * 0.25]} castShadow>
          <boxGeometry args={[rw * 0.45, 0.88, 0.62]} />
          <meshStandardMaterial color="#D8CFC2" roughness={0.4} />
        </mesh>
        <mesh position={[-rw * 0.14, 0.38, rd * 0.16]} castShadow>
          <boxGeometry args={[Math.min(1.3, rw * 0.38), 0.74, 0.8]} />
          <meshStandardMaterial color="#8F6140" roughness={0.5} />
        </mesh>
      </group>
    );
  }

  if (room.kind === 'office') {
    return (
      <group position={[cx, yBase, cz]}>
        <mesh position={[0, 0.38, -rd * 0.16]} castShadow>
          <boxGeometry args={[Math.min(1.4, rw * 0.48), 0.74, 0.65]} />
          <meshStandardMaterial color="#7C5A40" roughness={0.55} />
        </mesh>
      </group>
    );
  }

  if (room.kind === 'parking') {
    return (
      <group position={[cx, yBase, cz]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.75, 0.72, 3.6]} />
          <meshStandardMaterial color="#384D52" metalness={0.35} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.92, -0.15]} castShadow>
          <boxGeometry args={[1.45, 0.52, 1.9]} />
          <meshStandardMaterial color="#8EAAB3" metalness={0.2} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (room.kind === 'garden') {
    return (
      <group position={[cx, yBase, cz]}>
        {[-0.9, 0.8].map((dx, idx) => (
          <group key={idx} position={[dx, 0, 0]}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.12, 1.1, 8]} />
              <meshStandardMaterial color="#735943" />
            </mesh>
            <mesh position={[0, 1.4, 0]} castShadow>
              <icosahedronGeometry args={[0.62, 1]} />
              <meshStandardMaterial color="#4D7E4E" flatShading />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  return null;
}

function WalkthroughRig({
  active,
  plan,
}: {
  active: boolean;
  plan: GeneratedBuildingPlan;
}) {
  const { camera } = useThree();
  const angleRef = useRef(0);

  useFrame((_, delta) => {
    if (!active) return;
    angleRef.current += delta * 0.42;
    const t = angleRef.current;
    const span = Math.max(plan.plotWidthFt, plan.plotLengthFt) * FT_TO_M;
    const radius = span * 0.52;
    camera.position.set(
      Math.sin(t) * radius,
      2.6 + Math.sin(t * 2) * 0.9,
      Math.cos(t) * radius
    );
    camera.lookAt(0, (plan.floors * plan.floorHeightFt * FT_TO_M) * 0.32, 0);
  });

  return null;
}

function BuildingMassing({
  plan,
  mode,
  isolatedFloor,
  night,
  showFurniture,
}: {
  plan: GeneratedBuildingPlan;
  mode: 'exterior' | 'interior' | 'walkthrough';
  isolatedFloor: number | 'all';
  night: boolean;
  showFurniture: boolean;
}) {
  const plotW = plan.plotWidthFt * FT_TO_M;
  const plotD = plan.plotLengthFt * FT_TO_M;
  const floorH = plan.floorHeightFt * FT_TO_M;
  const offsetX = -plotW / 2;
  const offsetZ = -plotD / 2;

  const visibleFloors =
    isolatedFloor === 'all'
      ? Array.from({ length: plan.floors }, (_, i) => i)
      : [Math.min(plan.floors - 1, isolatedFloor)];

  const wallHeight = mode === 'interior' ? floorH * 0.48 : floorH - 0.22;
  const topFloorIdx = Math.max(...visibleFloors);

  return (
    <group>
      {/* Plot Ground & Road */}
      <mesh position={[0, -0.14, 0]} receiveShadow>
        <boxGeometry args={[plotW, 0.28, plotD]} />
        <meshStandardMaterial color="#9BB28E" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.1, plotD / 2 + 1.8]} receiveShadow>
        <boxGeometry args={[plotW + 5, 0.2, 3.2]} />
        <meshStandardMaterial color="#5E696D" roughness={0.9} />
      </mesh>

      {/* Floors & Rooms synchronized from plan.rooms */}
      {visibleFloors.map((fIdx) => {
        const yFloor = fIdx * floorH;
        const roomsOnFloor = plan.rooms.filter((r) => r.floor === fIdx);

        return (
          <group key={fIdx}>
            {roomsOnFloor.map((room) => {
              const rx = offsetX + room.xFt * FT_TO_M + (room.widthFt * FT_TO_M) / 2;
              const rz = offsetZ + room.yFt * FT_TO_M + (room.depthFt * FT_TO_M) / 2;
              const rw = room.widthFt * FT_TO_M;
              const rd = room.depthFt * FT_TO_M;

              if (room.kind === 'parking' || room.kind === 'garden') {
                return (
                  <group key={room.id}>
                    <mesh position={[rx, 0.02, rz]} receiveShadow>
                      <boxGeometry args={[rw, 0.05, rd]} />
                      <meshStandardMaterial color={flooringColor(room.flooring)} roughness={0.85} />
                    </mesh>
                    {showFurniture && (
                      <group position={[offsetX, 0, offsetZ]}>
                        <RoomFurnitureMesh
                          room={room}
                          yBase={0.05}
                          accentColor={plan.style.accentColor}
                        />
                      </group>
                    )}
                  </group>
                );
              }

              if (room.kind === 'balcony') {
                return (
                  <group key={room.id}>
                    <mesh position={[rx, yFloor + 0.08, rz]} castShadow receiveShadow>
                      <boxGeometry args={[rw, 0.16, rd]} />
                      <meshStandardMaterial color={plan.style.accentColor} roughness={0.65} />
                    </mesh>
                    <mesh position={[rx, yFloor + 0.62, rz + rd / 2 - 0.04]}>
                      <boxGeometry args={[rw, 0.95, 0.06]} />
                      <meshStandardMaterial
                        color="#9FC8CE"
                        transparent
                        opacity={0.45}
                        roughness={0.15}
                      />
                    </mesh>
                  </group>
                );
              }

              return (
                <group key={room.id}>
                  {/* Floor slab for this room */}
                  <mesh position={[rx, yFloor + 0.08, rz]} receiveShadow castShadow>
                    <boxGeometry args={[rw, 0.16, rd]} />
                    <meshStandardMaterial color={flooringColor(room.flooring)} roughness={0.65} />
                  </mesh>

                  {/* Exterior/Interior Wall Shell */}
                  {mode === 'exterior' ? (
                    <mesh
                      position={[rx, yFloor + 0.16 + wallHeight / 2, rz]}
                      castShadow
                      receiveShadow
                    >
                      <boxGeometry args={[rw * 0.99, wallHeight, rd * 0.99]} />
                      <meshStandardMaterial color={plan.style.exteriorColor} roughness={0.75} />
                    </mesh>
                  ) : (
                    <>
                      {/* Cutaway half-height walls so interiors and furniture stay visible */}
                      <mesh position={[rx, yFloor + 0.16 + wallHeight / 2, rz - rd / 2 + 0.06]} castShadow>
                        <boxGeometry args={[rw, wallHeight, 0.12]} />
                        <meshStandardMaterial color={room.wallColor} roughness={0.75} />
                      </mesh>
                      <mesh position={[rx - rw / 2 + 0.06, yFloor + 0.16 + wallHeight / 2, rz]} castShadow>
                        <boxGeometry args={[0.12, wallHeight, rd]} />
                        <meshStandardMaterial color={room.wallColor} roughness={0.75} />
                      </mesh>
                    </>
                  )}

                  {/* Windows & Warm Night Glow */}
                  {mode === 'exterior' &&
                    room.openings
                      .filter((o) => o.kind === 'window')
                      .map((win) => (
                        <mesh
                          key={win.id}
                          position={[
                            rx,
                            yFloor + floorH * 0.55,
                            win.wall === 'south'
                              ? rz + rd / 2 + 0.02
                              : win.wall === 'north'
                              ? rz - rd / 2 - 0.02
                              : rz,
                          ]}
                        >
                          <boxGeometry
                            args={[
                              win.wall === 'east' || win.wall === 'west'
                                ? rw + 0.04
                                : Math.min(rw * 0.55, win.widthFt * FT_TO_M),
                              1.25,
                              win.wall === 'east' || win.wall === 'west'
                                ? Math.min(rd * 0.55, win.widthFt * FT_TO_M)
                                : 0.06,
                            ]}
                          />
                          <meshStandardMaterial
                            color={night ? '#FFD289' : '#4C7686'}
                            emissive={night ? '#F7A94B' : '#000000'}
                            emissiveIntensity={night ? 0.85 : 0}
                            roughness={0.18}
                            metalness={0.25}
                          />
                        </mesh>
                      ))}

                  {/* Room Furniture in Interior/Cutaway or Walkthrough */}
                  {showFurniture && mode !== 'exterior' && (
                    <group position={[offsetX, 0, offsetZ]}>
                      <RoomFurnitureMesh
                        room={room}
                        yBase={yFloor + 0.16}
                        accentColor={plan.style.accentColor}
                      />
                    </group>
                  )}
                </group>
              );
            })}

            {/* Floor Slab Accent Trim */}
            <mesh
              position={[
                0,
                yFloor + floorH - 0.1,
                offsetZ +
                  (plan.setbacksFt.rear + plan.footprintDepthFt / 2) * FT_TO_M,
              ]}
              castShadow
            >
              <boxGeometry
                args={[
                  plan.footprintWidthFt * FT_TO_M + 0.25,
                  0.18,
                  plan.footprintDepthFt * FT_TO_M + 0.25,
                ]}
              />
              <meshStandardMaterial color={plan.style.accentColor} roughness={0.6} />
            </mesh>
          </group>
        );
      })}

      {/* Roof / Parapet / Terrace Garden / Solar Panels */}
      {mode === 'exterior' && (
        <group
          position={[
            0,
            (topFloorIdx + 1) * floorH,
            offsetZ + (plan.setbacksFt.rear + plan.footprintDepthFt / 2) * FT_TO_M,
          ]}
        >
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry
              args={[
                plan.footprintWidthFt * FT_TO_M + 0.3,
                0.24,
                plan.footprintDepthFt * FT_TO_M + 0.3,
              ]}
            />
            <meshStandardMaterial color={plan.style.exteriorColor} roughness={0.7} />
          </mesh>

          {(plan.features.terraceGarden || plan.features.rooftopSeating) && (
            <group position={[0, 0.28, 0]}>
              <mesh position={[-1.4, 0.15, 0]} castShadow>
                <boxGeometry args={[2.2, 0.3, 1.8]} />
                <meshStandardMaterial color="#58895A" roughness={0.85} />
              </mesh>
              <mesh position={[1.3, 0.25, 0.4]} castShadow>
                <boxGeometry args={[1.6, 0.45, 0.9]} />
                <meshStandardMaterial color="#8A5E3E" roughness={0.65} />
              </mesh>
            </group>
          )}

          {plan.features.solarPanels && (
            <group position={[0, 0.45, -1.2]}>
              {[-2.1, 0, 2.1].map((sx) => (
                <mesh key={sx} position={[sx, 0, 0]} rotation={[0.25, 0, 0]} castShadow>
                  <boxGeometry args={[1.7, 0.08, 1.1]} />
                  <meshStandardMaterial color="#1E3A5F" metalness={0.5} roughness={0.25} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}
    </group>
  );
}

export default function Building3DView({
  plan,
  comparisonPlan,
  showBeforeAfter = false,
}: {
  plan: GeneratedBuildingPlan;
  comparisonPlan?: GeneratedBuildingPlan | null;
  showBeforeAfter?: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'exterior' | 'interior' | 'walkthrough'>('exterior');
  const [isolatedFloor, setIsolatedFloor] = useState<number | 'all'>('all');
  const [night, setNight] = useState(false);
  const [showFurniture, setShowFurniture] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (mode === 'interior' && isolatedFloor === 'all') {
      setIsolatedFloor(0);
    }
  }, [mode, isolatedFloor]);

  const activePlan = plan;
  const span = Math.max(activePlan.plotWidthFt, activePlan.plotLengthFt) * FT_TO_M;

  async function toggleFullscreen() {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      await wrapperRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }

  return (
    <div
      ref={wrapperRef}
      className="flex flex-col overflow-hidden rounded-2xl border border-[#E6DEC8] bg-white shadow-sm"
    >
      {/* Interactive 3D Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DEC8] bg-[#FFFFFF]/65 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['exterior', 'Exterior', Layers],
              ['interior', 'Interior', Eye],
              ['walkthrough', 'Walkthrough', Play],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === key
                  ? 'bg-[#926C15] text-white shadow-xs'
                  : 'border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15]'
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}

          <select
            aria-label="Filter 3D floor"
            value={isolatedFloor}
            onChange={(e) =>
              setIsolatedFloor(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="!min-h-0 !w-auto rounded-lg border border-[#E6DEC8] bg-white !px-2.5 !py-1.5 text-xs font-semibold text-[#1C1710]"
          >
            <option value="all">All Floors ({plan.floors})</option>
            {Array.from({ length: plan.floors }, (_, i) => (
              <option key={i} value={i}>
                Floor {i + 1}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setNight((n) => !n)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              night
                ? 'border-[#1C1710] bg-[#926C15] text-white'
                : 'border-[#E6DEC8] bg-white text-[#1C1710]'
            }`}
          >
            {night ? <Moon size={13} /> : <Sun size={13} />}
            {night ? 'Night' : 'Day'}
          </button>

          <button
            type="button"
            onClick={() => setShowFurniture((f) => !f)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showFurniture
                ? 'border-[#926C15] bg-[#FFFFFF] text-[#926C15]'
                : 'border-[#E6DEC8] bg-white text-[#6B5E48]'
            }`}
          >
            Furniture {showFurniture ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((a) => !a)}
            aria-label="Toggle 360 rotation"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              autoRotate
                ? 'border-[#DBB42C] bg-[#DBB42C] text-white'
                : 'border-[#E6DEC8] bg-white text-[#1C1710]'
            }`}
          >
            {autoRotate ? <Square size={12} /> : <RotateCw size={13} />}
            360°
          </button>

          <button
            type="button"
            onClick={() => setZoomScale((s) => Math.max(0.65, Number((s - 0.15).toFixed(2))))}
            aria-label="Zoom in 3D"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15]"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoomScale((s) => Math.min(1.8, Number((s + 0.15).toFixed(2))))}
            aria-label="Zoom out 3D"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15]"
          >
            −
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label="Toggle 3D fullscreen"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DEC8] bg-white text-[#1C1710] hover:border-[#926C15]"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Synchronized 3D Viewport(s) */}
      <div
        className={`grid gap-3 bg-[#E9E5DB] p-2 ${
          showBeforeAfter && comparisonPlan ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        <div className="relative h-[440px] w-full overflow-hidden rounded-xl sm:h-[500px]">
          {showBeforeAfter && comparisonPlan && (
            <span className="absolute left-3 top-3 z-10 rounded-full bg-[#926C15]/80 px-3 py-1 text-[11px] font-semibold text-white">
              Proposed Design
            </span>
          )}
          <StudioWebGLErrorBoundary>
            <Canvas
              frameloop="always"
              shadows
              dpr={[1, 1.5]}
              camera={{
                position: [span * 1.15 * zoomScale, span * 0.9 * zoomScale, span * 1.35 * zoomScale],
                fov: 40,
                near: 0.2,
                far: span * 12,
              }}
            >
              <color attach="background" args={[night ? '#162328' : '#FFFFFF']} />
              <hemisphereLight
                args={[night ? '#7C9BB3' : '#FFF8EC', night ? '#273238' : '#95A29B', night ? 0.65 : 1.5]}
              />
              <directionalLight
                position={[14, 24, 14]}
                intensity={night ? 0.55 : 2.3}
                color={night ? '#B5CCFF' : '#FFF7E4'}
                castShadow
                shadow-mapSize={[1024, 1024]}
              />
              {night && (
                <pointLight position={[0, 3.2, 0]} intensity={14} distance={span * 1.4} color="#FFD38A" />
              )}
              <Suspense fallback={null}>
                <BuildingMassing
                  plan={plan}
                  mode={mode}
                  isolatedFloor={isolatedFloor}
                  night={night}
                  showFurniture={showFurniture}
                />
                <ContactShadows position={[0, -0.27, 0]} opacity={0.35} scale={span * 2.2} blur={2} />
                <Grid
                  position={[0, -0.28, 0]}
                  args={[60, 60]}
                  cellSize={1}
                  cellColor="#B9C9C7"
                  sectionColor="#8AA9A6"
                  sectionSize={5}
                  fadeDistance={55}
                />
              </Suspense>
              <WalkthroughRig active={mode === 'walkthrough'} plan={plan} />
              <OrbitControls
                makeDefault
                enablePan
                autoRotate={autoRotate}
                autoRotateSpeed={1.6}
                minDistance={span * 0.35}
                maxDistance={span * 3.5}
                maxPolarAngle={Math.PI / 2.08}
              />
            </Canvas>
          </StudioWebGLErrorBoundary>
        </div>

        {showBeforeAfter && comparisonPlan && (
          <div className="relative h-[440px] w-full overflow-hidden rounded-xl border border-[#E6DEC8] sm:h-[500px]">
            <span className="absolute left-3 top-3 z-10 rounded-full bg-[#926C15] px-3 py-1 text-[11px] font-semibold text-white">
              Previous / Existing
            </span>
            <StudioWebGLErrorBoundary>
              <Canvas
                frameloop="demand"
                shadows
                dpr={[1, 1.5]}
                camera={{
                  position: [span * 1.15, span * 0.9, span * 1.35],
                  fov: 40,
                }}
              >
                <color attach="background" args={[night ? '#162328' : '#FFFFFF']} />
                <hemisphereLight args={['#FFF8EC', '#95A29B', 1.45]} />
                <directionalLight position={[14, 24, 14]} intensity={2.1} castShadow />
                <Suspense fallback={null}>
                  <BuildingMassing
                    plan={comparisonPlan}
                    mode={mode}
                    isolatedFloor={isolatedFloor}
                    night={night}
                    showFurniture={showFurniture}
                  />
                  <Grid position={[0, -0.28, 0]} args={[60, 60]} cellSize={1} fadeDistance={55} />
                </Suspense>
                <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.08} />
              </Canvas>
            </StudioWebGLErrorBoundary>
          </div>
        )}
      </div>

      {/* Synchronized Metadata Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DEC8] bg-white px-4 py-2.5 text-xs text-[#6B5E48]">
        <span>
          Synchronized 3D Model · {plan.floors} Floor(s) · {plan.style.interiorTheme} ·{' '}
          {plan.style.bedroomFlooring}
        </span>
        <span>Drag to rotate 360° · Scroll to zoom · {mode === 'walkthrough' ? 'Guided Walkthrough Active' : 'Interactive Orbit'}</span>
      </div>
    </div>
  );
}
