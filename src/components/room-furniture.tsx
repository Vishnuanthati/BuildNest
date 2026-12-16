'use client';

import { RoundedBox } from '@react-three/drei';
import type { FurniturePiece, RoomInteriorConfig } from '@/lib/interior-catalog';

type Dimensions = [number, number, number];

export function Solid({
  at,
  size,
  color,
  soft = false,
  roughness = 0.72,
  metalness = 0.05,
  onClick,
}: {
  at: Dimensions;
  size: Dimensions;
  color: string;
  soft?: boolean;
  roughness?: number;
  metalness?: number;
  onClick?: () => void;
}) {
  const surface = (
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
  );
  const handle = onClick
    ? (e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        onClick();
      }
    : undefined;

  if (soft) {
    return (
      <RoundedBox
        args={size}
        position={at}
        radius={Math.min(0.08, ...size.map((n) => n * 0.19))}
        smoothness={2}
        castShadow
        receiveShadow
        onClick={handle}
      >
        {surface}
      </RoundedBox>
    );
  }
  return (
    <mesh position={at} castShadow receiveShadow onClick={handle}>
      <boxGeometry args={size} />
      {surface}
    </mesh>
  );
}

function CustomPieceMesh({
  piece,
  selected,
  onSelect,
}: {
  piece: FurniturePiece;
  selected: boolean;
  onSelect?: (id: string) => void;
}) {
  const wm = Math.max(0.4, piece.widthFt * 0.3048);
  const hm = Math.max(0.3, piece.heightFt * 0.3048);
  const dm = Math.max(0.4, piece.depthFt * 0.3048);
  const x = piece.xOffsetFt * 0.3048;
  const z = piece.zOffsetFt * 0.3048;
  const rotY = (piece.rotationDeg * Math.PI) / 180;
  const rough = piece.material === 'Metal' || piece.material === 'Glass' ? 0.25 : 0.72;
  const metal = piece.material === 'Metal' ? 0.55 : 0.06;

  return (
    <group
      position={[x, 0, z]}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(piece.id);
      }}
    >
      <Solid
        at={[0, hm / 2 + 0.025, 0]}
        size={[wm, hm, dm]}
        color={piece.color}
        soft={piece.category === 'Sofas' || piece.category === 'Beds' || piece.category === 'Recliners'}
        roughness={rough}
        metalness={metal}
      />
      {selected && (
        <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(wm, dm) * 0.55, Math.max(wm, dm) * 0.62, 24]} />
          <meshBasicMaterial color="#E85D4A" />
        </mesh>
      )}
    </group>
  );
}

export function Furniture({
  name,
  w,
  d,
  accent,
  wood,
  roomConfig,
  selectedFurnitureId,
  onSelectFurniture,
}: {
  name: string;
  w: number;
  d: number;
  accent: string;
  wood: string;
  roomConfig?: RoomInteriorConfig;
  selectedFurnitureId?: string | null;
  onSelectFurniture?: (id: string) => void;
}) {
  const block = (
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    color: string,
    soft = false,
    onClick?: () => void
  ) => (
    <Solid
      at={[x * w, y, z * d]}
      size={[a * w, b, c * d]}
      color={color}
      soft={soft}
      onClick={onClick}
    />
  );

  const lower = name.toLowerCase();
  const fabric = '#f4ebdc';
  const metal = '#363a39';

  const sofaCol = roomConfig?.sofaColor ?? accent;
  const cushionCol = roomConfig?.sofaCushionColor ?? fabric;
  const carpetCol = roomConfig?.carpetColor ?? '#ccbda5';
  const furnWood = roomConfig?.furnitureColor ?? wood;
  const bedCol = roomConfig?.bedColor ?? accent;
  const wardrobeCol = roomConfig?.wardrobeColor ?? wood;
  const cabCol = roomConfig?.kitchenCabinetColor ?? accent;
  const topCol = roomConfig?.kitchenCountertopColor ?? fabric;
  const diningCol = roomConfig?.diningTableColor ?? wood;
  const chairCol = roomConfig?.chairColor ?? accent;
  const decorCol = roomConfig?.decorColor ?? '#4d7c59';

  const sofaItem = roomConfig?.furniture.find((f) => f.category === 'Sofas');
  const bedItem = roomConfig?.furniture.find((f) => f.category === 'Beds');

  const extraCustomPieces = roomConfig?.furniture.slice(3) ?? [];

  const renderPrimaryRoomGeometry = () => {
    if (lower.includes('bedroom') || lower.includes('master') || lower.includes('guest')) {
      return (
        <>
          {roomConfig?.decor.rugs !== false && block(0, 0.035, -0.02, 0.72, 0.035, 0.65, carpetCol)}
          {block(0, 0.21, -0.11, 0.55, 0.34, 0.58, furnWood, false, () =>
            bedItem && onSelectFurniture?.(bedItem.id)
          )}
          {block(0, 0.47, -0.11, 0.54, 0.23, 0.56, bedCol, true, () =>
            bedItem && onSelectFurniture?.(bedItem.id)
          )}
          {block(0, 0.7, -0.409, 0.65, 1.12, 0.045, bedCol, true)}
          {[-1, 1].map((side) => (
            <group key={side}>
              {block(side * 0.135, 0.63, -0.3, 0.22, 0.13, 0.13, cushionCol, true)}
              {block(side * 0.37, 0.26, -0.32, 0.13, 0.44, 0.16, furnWood)}
              {block(side * 0.37, 0.6, -0.32, 0.085, 0.24, 0.085, fabric, true)}
            </group>
          ))}
          {block(0, 0.6, 0.025, 0.55, 0.06, 0.28, cushionCol, true)}
          {/* Wardrobe against right wall */}
          {block(0.41, 1.05, -0.22, 0.16, 2.05, 0.44, wardrobeCol)}
        </>
      );
    }

    if (lower.includes('kitchen')) {
      return (
        <>
          {block(0, 0.44, -0.32, 0.9, 0.86, 0.23, cabCol)}
          {block(0, 0.91, -0.32, 0.92, 0.09, 0.25, topCol)}
          {[-0.32, -0.12, 0.08, 0.28].map((x) => (
            <group key={x}>
              {block(x, 0.47, -0.197, 0.19, 0.72, 0.008, cabCol)}
              {block(x, 0.73, -0.185, 0.075, 0.025, 0.008, metal)}
            </group>
          ))}
          {block(-0.24, 0.966, -0.32, 0.2, 0.02, 0.12, metal)}
          {block(0.23, 0.964, -0.32, 0.24, 0.025, 0.14, '#667176')}
          {/* Island / Breakfast counter */}
          {(roomConfig?.hasIsland || !roomConfig) && (
            <>
              {block(0, 0.47, 0.15, 0.51, 0.89, 0.2, cabCol)}
              {block(0, 0.945, 0.15, 0.57, 0.075, 0.24, topCol)}
              {[-0.15, 0.15].map((x) => (
                <group key={x}>
                  {block(x, 0.33, 0.34, 0.047, 0.64, 0.05, metal)}
                  {block(x, 0.68, 0.34, 0.13, 0.1, 0.11, chairCol, true)}
                </group>
              ))}
            </>
          )}
          {/* Chimney hood */}
          {roomConfig?.hasChimney !== false && block(0.23, 1.95, -0.34, 0.22, 0.45, 0.14, metal)}
        </>
      );
    }

    if (lower.includes('bath')) {
      return (
        <>
          {block(-0.14, 0.54, -0.3, 0.56, 0.65, 0.24, furnWood)}
          {block(-0.14, 0.91, -0.3, 0.58, 0.1, 0.26, topCol)}
          {block(-0.14, 1, -0.3, 0.26, 0.13, 0.14, '#ffffff', true)}
          {block(-0.14, 1.76, -0.48, 0.44, 0.78, 0.018, '#9cb6be')}
          {block(0.29, 0.13, 0.17, 0.3, 0.18, 0.42, '#dddcd5')}
          {roomConfig?.hasShowerEnclosure !== false &&
            block(0.43, 1.2, 0.17, 0.012, 2.15, 0.42, '#a9c5c6')}
          {roomConfig?.hasBathtub && block(-0.22, 0.24, 0.22, 0.44, 0.44, 0.28, '#f8fafc', true)}
          {block(0.3, 1.77, -0.033, 0.016, 0.65, 0.018, metal)}
          {block(0.3, 2.1, -0.005, 0.1, 0.05, 0.07, metal)}
        </>
      );
    }

    if (lower.includes('dining')) {
      return (
        <>
          {roomConfig?.decor.rugs !== false && block(0, 0.035, 0, 0.72, 0.035, 0.58, carpetCol)}
          {block(0, 0.76, 0, 0.52, 0.08, 0.34, diningCol, true)}
          {[-0.18, 0.18].map((x) =>
            [-0.12, 0.12].map((z) => (
              <group key={`${x}-${z}`}>
                {block(x, 0.36, z, 0.04, 0.72, 0.04, metal)}
              </group>
            ))
          )}
          {[-0.16, 0, 0.16].map((x) => (
            <group key={x}>
              {block(x, 0.46, -0.24, 0.12, 0.08, 0.14, chairCol, true)}
              {block(x, 0.72, -0.3, 0.12, 0.45, 0.03, chairCol, true)}
              {block(x, 0.46, 0.24, 0.12, 0.08, 0.14, chairCol, true)}
              {block(x, 0.72, 0.3, 0.12, 0.45, 0.03, chairCol, true)}
            </group>
          ))}
        </>
      );
    }

    if (lower.includes('pooja')) {
      return (
        <>
          {block(0, 0.22, -0.26, 0.58, 0.42, 0.28, furnWood)}
          {block(0, 0.95, -0.32, 0.54, 1.15, 0.18, bedCol, true)}
          {[-0.22, 0.22].map((x) => (
            <group key={x}>{block(x, 0.95, -0.2, 0.045, 1.1, 0.045, '#d9a441')}</group>
          ))}
          {block(0, 1.56, -0.26, 0.62, 0.16, 0.28, '#c58a2c', true)}
          {block(0, 0.04, 0.06, 0.55, 0.03, 0.45, carpetCol)}
        </>
      );
    }

    if (lower.includes('study') || lower.includes('office') || lower.includes('flex')) {
      return (
        <>
          {block(0, 0.82, -0.26, 0.75, 0.1, 0.25, furnWood)}
          {[-0.32, 0.32].map((x) => (
            <group key={x}>{block(x, 0.39, -0.26, 0.045, 0.78, 0.22, metal)}</group>
          ))}
          {block(0, 1.12, -0.3, 0.23, 0.36, 0.022, metal)}
          {block(0, 0.49, 0.02, 0.22, 0.13, 0.18, chairCol, true)}
          {block(0, 0.78, 0.11, 0.22, 0.56, 0.035, chairCol, true)}
          {block(0, 0.24, 0.02, 0.09, 0.45, 0.09, furnWood)}
          {block(0.39, 1.0, 0.12, 0.14, 1.9, 0.36, furnWood)}
        </>
      );
    }

    // Living / Family Lounge default
    const isLShape = roomConfig?.sofaType === 'L-shaped sofa' || roomConfig?.sofaType === 'Sectional sofa';
    const isUShape = roomConfig?.sofaType === 'U-shaped sofa';
    return (
      <>
        {roomConfig?.decor.rugs !== false && block(0, 0.04, 0.08, 0.79, 0.045, 0.59, carpetCol)}
        {/* Sofa Base & Back — strictly tied to sofaColor */}
        {block(0, 0.25, -0.22, 0.71, 0.34, 0.27, furnWood, true, () =>
          sofaItem && onSelectFurniture?.(sofaItem.id)
        )}
        {block(0, 0.66, -0.35, 0.71, 0.67, 0.08, sofaCol, true, () =>
          sofaItem && onSelectFurniture?.(sofaItem.id)
        )}
        {[-1, 1].map((side) => (
          <group key={side}>
            {block(side * 0.164, 0.47, -0.2, 0.31, 0.19, 0.22, sofaCol, true, () =>
              sofaItem && onSelectFurniture?.(sofaItem.id)
            )}
            {block(side * 0.345, 0.52, -0.22, 0.065, 0.42, 0.29, sofaCol, true, () =>
              sofaItem && onSelectFurniture?.(sofaItem.id)
            )}
            {roomConfig?.decor.cushions !== false &&
              block(side * 0.22, 0.73, -0.29, 0.14, 0.27, 0.065, cushionCol, true)}
          </group>
        ))}
        {/* L-shape or U-shape Chaise extensions */}
        {isLShape && block(-0.24, 0.43, -0.02, 0.22, 0.28, 0.34, sofaCol, true)}
        {isUShape && (
          <>
            {block(-0.25, 0.43, -0.02, 0.2, 0.28, 0.34, sofaCol, true)}
            {block(0.25, 0.43, -0.02, 0.2, 0.28, 0.34, sofaCol, true)}
          </>
        )}
        {/* Coffee Table */}
        {block(0, 0.2, 0.12, 0.2, 0.35, 0.12, metal, true)}
        {block(0, 0.4, 0.12, 0.43, 0.075, 0.2, furnWood, true)}
        {block(0.08, 0.46, 0.12, 0.09, 0.045, 0.08, cushionCol)}
        {/* TV Console on opposite wall */}
        {roomConfig?.tvWallUnit && (
          <>
            {block(0, 0.32, 0.4, 0.56, 0.46, 0.14, furnWood)}
            {block(0, 1.1, 0.44, 0.46, 0.68, 0.04, '#1e2426')}
          </>
        )}
      </>
    );
  };

  return (
    <>
      {renderPrimaryRoomGeometry()}

      {/* Indoor plant decor */}
      {roomConfig?.decor.indoorPlants && (
        <group position={[w * 0.38, 0, -d * 0.38]}>
          <Solid at={[0, 0.2, 0]} size={[0.26, 0.4, 0.26]} color={decorCol} soft />
          <mesh position={[0, 0.62, 0]} castShadow>
            <icosahedronGeometry args={[0.22, 1]} />
            <meshStandardMaterial color="#3c7352" flatShading />
          </mesh>
        </group>
      )}

      {/* User-added extra custom furniture items */}
      {extraCustomPieces.map((piece) => (
        <CustomPieceMesh
          key={piece.id}
          piece={piece}
          selected={piece.id === selectedFurnitureId}
          onSelect={onSelectFurniture}
        />
      ))}
    </>
  );
}
