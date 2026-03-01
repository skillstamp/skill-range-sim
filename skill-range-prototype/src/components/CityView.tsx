// ============================================================
// CityView.tsx — 16x12 pannable/zoomable grid with colored blocks
//
// Drag to pan, scroll to zoom. Tiles render based on zone.
// Unlocked zones: colored buildings with labels.
// Locked zones: dimmed overlay with lock icon + cost.
// Zone connections: dashed lines, animated dots when active.
// ============================================================

import React, { useState, useRef, useCallback } from 'react';
import type { GameState } from '../game/types';
import { GRID_ZONES, BUILDING_COLORS } from '../game/config';

interface Props {
  state: GameState;
  onZoneClick: (zoneId: string) => void;
  onTileClick: (x: number, y: number) => void;
  onBuildingClick: (buildingId: string) => void;
}

const GRID_COLS = 16;
const GRID_ROWS = 12;
const TILE_SIZE = 60; // px at zoom 1.0
const GRID_WIDTH = GRID_COLS * TILE_SIZE;
const GRID_HEIGHT = GRID_ROWS * TILE_SIZE;

// --- Worker dot rendering ---

interface WorkerDot {
  x: number;
  y: number;
  color: string;
}

// Map building types to worker departments for visual placement
const BUILDING_DEPT_MAP: Record<string, string> = {
  factory: 'production',
  rdLab: 'rnd',
  marketingOffice: 'marketing',
  salesOffice: 'sales',
  financeOffice: 'finance',
};

const HAPPINESS_TYPES = new Set([
  'park', 'cafe', 'arcade', 'gym', 'restaurant', 'spa',
  'skydiveCenter', 'observatory', 'spaceLaunch',
]);

// Lighter dot colors for visibility on dark tiles
const DEPT_DOT_COLORS: Record<string, string> = {
  production: '#6CB4EE',
  marketing: '#E87DB0',
  sales: '#F0A050',
  rnd: '#6EEEC4',
  finance: '#E8CC70',
};
const IDLE_DOT_COLOR = '#B88CD8';

function computeWorkerDots(state: GameState): WorkerDot[] {
  const dots: WorkerDot[] = [];
  const zoneMap = new Map(state.gridZones.map(z => [z.zoneId, z]));

  // Collect building positions by department
  const deptBuildings: Record<string, { x: number; y: number }[]> = {};
  const happyBuildings: { x: number; y: number }[] = [];

  for (const tile of state.gridTiles) {
    if (!tile.building) continue;
    if (!zoneMap.get(tile.zoneId)?.unlocked) continue;

    const dept = BUILDING_DEPT_MAP[tile.building.type];
    if (dept) {
      if (!deptBuildings[dept]) deptBuildings[dept] = [];
      deptBuildings[dept].push({ x: tile.gridX, y: tile.gridY });
    }
    if (HAPPINESS_TYPES.has(tile.building.type)) {
      happyBuildings.push({ x: tile.gridX, y: tile.gridY });
    }
  }

  // Fallback: core zone center-ish
  const fallback = { x: 5, y: 6 };

  // Deterministic scatter within a tile (avoids label area at top)
  function scatter(tileX: number, tileY: number, index: number): { x: number; y: number } {
    const a = ((index * 7 + 3) % 13) / 13;
    const b = ((index * 11 + 5) % 17) / 17;
    return {
      x: (tileX + 0.12 + a * 0.76) * TILE_SIZE,
      y: (tileY + 0.45 + b * 0.45) * TILE_SIZE,
    };
  }

  // Place productive workers on their department's buildings
  for (const [dept, color] of Object.entries(DEPT_DOT_COLORS)) {
    const workers = state.workers.filter(w => w.assignedDept === dept);
    if (workers.length === 0) continue;

    const buildings = deptBuildings[dept] ?? [fallback];
    workers.forEach((_, i) => {
      const bldg = buildings[i % buildings.length];
      const pos = scatter(bldg.x, bldg.y, Math.floor(i / buildings.length));
      dots.push({ ...pos, color });
    });
  }

  // Place idle workers on happiness buildings or fallback
  const idle = state.workers.filter(w => w.assignedDept === null);
  if (idle.length > 0) {
    const targets = happyBuildings.length > 0 ? happyBuildings : [fallback];
    idle.forEach((_, i) => {
      const target = targets[i % targets.length];
      const pos = scatter(target.x, target.y, Math.floor(i / targets.length));
      dots.push({ ...pos, color: IDLE_DOT_COLOR });
    });
  }

  return dots;
}

export default function CityView({ state, onZoneClick, onTileClick, onBuildingClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: state.camera.x, y: state.camera.y });
  const [zoom, setZoom] = useState(state.camera.zoom);
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });
  const didDrag = useRef(false);
  const lastPinchDist = useRef<number | null>(null);
  const zoomStart = useRef(1.0);

  // --- Pan via mouse drag ---
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    isDragging.current = true;
    didDrag.current = false;
    dragStart.current = { x: e.clientX, y: e.clientY };
    panStart.current = { ...pan };
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      didDrag.current = true;
    }
    setPan({
      x: panStart.current.x + dx,
      y: panStart.current.y + dy,
    });
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  const handleMouseLeave = useCallback(() => {
    isDragging.current = false;
  }, []);

  // --- Zoom via scroll wheel ---
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom(prev => {
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      return Math.max(0.5, Math.min(2.0, prev + delta));
    });
  }, []);

  // --- Touch: single-finger pan + two-finger pinch-to-zoom ---
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      isDragging.current = true;
      didDrag.current = false;
      dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      panStart.current = { ...pan };
      lastPinchDist.current = null;
    } else if (e.touches.length === 2) {
      isDragging.current = false;
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      lastPinchDist.current = Math.hypot(dx, dy);
      zoomStart.current = zoom;
    }
  }, [pan, zoom]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); // prevent page scroll
    if (e.touches.length === 1 && isDragging.current) {
      const dx = e.touches[0].clientX - dragStart.current.x;
      const dy = e.touches[0].clientY - dragStart.current.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        didDrag.current = true;
      }
      setPan({
        x: panStart.current.x + dx,
        y: panStart.current.y + dy,
      });
    } else if (e.touches.length === 2 && lastPinchDist.current !== null) {
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      const dist = Math.hypot(dx, dy);
      const scale = dist / lastPinchDist.current;
      setZoom(Math.max(0.5, Math.min(2.0, zoomStart.current * scale)));
      didDrag.current = true;
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    isDragging.current = false;
    lastPinchDist.current = null;
  }, []);

  // Build a lookup for zone states
  const zoneStateMap = new Map(state.gridZones.map(z => [z.zoneId, z]));

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-hidden cursor-grab active:cursor-grabbing select-none bg-gray-950 relative touch-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Transformed grid surface */}
      <div
        className="absolute"
        style={{
          width: GRID_WIDTH,
          height: GRID_HEIGHT,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {/* Render zone backgrounds and overlays */}
        {GRID_ZONES.map(zone => {
          const zs = zoneStateMap.get(zone.id);
          const unlocked = zs?.unlocked ?? false;

          return (
            <div
              key={zone.id}
              className="absolute"
              style={{
                left: zone.gridX * TILE_SIZE,
                top: zone.gridY * TILE_SIZE,
                width: zone.width * TILE_SIZE,
                height: zone.height * TILE_SIZE,
              }}
            >
              {/* Zone border */}
              <div
                className={`
                  absolute inset-0 border rounded
                  ${unlocked
                    ? 'border-gray-600'
                    : 'border-gray-700/50'
                  }
                `}
              />

              {/* Locked overlay */}
              {!unlocked && (
                <div
                  className="absolute inset-0 rounded bg-gray-900/70 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-900/60 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!didDrag.current) onZoneClick(zone.id);
                  }}
                >
                  {/* Lock icon (text-based) */}
                  <span className="text-gray-500 text-2xl mb-1">&#x1F512;</span>
                  <span className="text-gray-400 text-xs font-medium text-center px-2">
                    {zone.name}
                  </span>
                  <span className="text-gray-500 text-[10px] mt-0.5">
                    ${zone.unlockCost.toLocaleString()}
                    {zone.unlockSBCost > 0 && ` + ${zone.unlockSBCost} SB`}
                  </span>
                  <span className="text-gray-600 text-[10px]">
                    Lv {zone.unlockLevel}
                  </span>
                </div>
              )}
            </div>
          );
        })}

        {/* Render tiles within unlocked zones */}
        {state.gridTiles.map(tile => {
          const zs = zoneStateMap.get(tile.zoneId);
          if (!zs?.unlocked) return null; // skip tiles in locked zones

          const building = tile.building;
          const isRoad = tile.slotType === 'road';
          const isDecoration = tile.slotType === 'decoration';

          const bgColor = building
            ? building.color
            : isRoad
              ? '#1a1a2e'
              : BUILDING_COLORS.empty;

          return (
            <div
              key={`${tile.gridX},${tile.gridY}`}
              className="absolute border border-gray-800/60 transition-colors hover:border-gray-500/50"
              style={{
                left: tile.gridX * TILE_SIZE,
                top: tile.gridY * TILE_SIZE,
                width: TILE_SIZE,
                height: TILE_SIZE,
                backgroundColor: bgColor,
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (didDrag.current) return;
                if (building) {
                  onBuildingClick(building.id);
                } else if (!isRoad && !isDecoration) {
                  onTileClick(tile.gridX, tile.gridY);
                }
              }}
            >
              {/* Building label */}
              {building && (
                <div className="w-full h-full flex items-center justify-center p-0.5">
                  <span className="text-white text-[8px] font-medium leading-tight text-center drop-shadow-sm">
                    {building.label}
                  </span>
                </div>
              )}

              {/* Empty buildable slot indicator */}
              {!building && !isRoad && !isDecoration && (
                <div className="w-full h-full flex items-center justify-center opacity-30">
                  <span className="text-gray-500 text-lg">+</span>
                </div>
              )}

              {/* Slot type badge for restricted slots (only if empty) */}
              {!building && tile.slotType !== 'any' && !isRoad && !isDecoration && (
                <span className="absolute bottom-0.5 right-0.5 text-[7px] text-gray-600 leading-none">
                  {tile.slotType}
                </span>
              )}
            </div>
          );
        })}

        {/* Worker dots: small colored circles on buildings */}
        {(() => {
          const workerDots = computeWorkerDots(state);
          if (workerDots.length === 0) return null;
          return (
            <svg
              className="absolute inset-0 pointer-events-none"
              width={GRID_WIDTH}
              height={GRID_HEIGHT}
            >
              <style>{`
                @keyframes workerBob {
                  0%, 100% { transform: translateY(0); }
                  50% { transform: translateY(-2px); }
                }
              `}</style>
              {workerDots.map((dot, i) => (
                <circle
                  key={`wd-${i}`}
                  cx={dot.x}
                  cy={dot.y}
                  r={3.5}
                  fill={dot.color}
                  opacity={0.85}
                  style={{
                    animation: `workerBob 1.8s ease-in-out infinite`,
                    animationDelay: `${(i * 0.3) % 1.8}s`,
                  }}
                />
              ))}
            </svg>
          );
        })()}

        {/* Zone connections: dashed lines between tiles */}
        <svg
          className="absolute inset-0 pointer-events-none"
          width={GRID_WIDTH}
          height={GRID_HEIGHT}
        >
          <defs>
            {/* Animated dot along path for active connections */}
            <marker
              id="dot-marker"
              viewBox="0 0 6 6"
              refX="3"
              refY="3"
              markerWidth="4"
              markerHeight="4"
            >
              <circle cx="3" cy="3" r="3" fill="#4AD9A5" />
            </marker>
          </defs>

          {state.zoneConnections.map((conn, i) => {
            const fromZoneState = zoneStateMap.get(conn.fromZone);
            const toZoneState = zoneStateMap.get(conn.toZone);

            // Only render connections where at least one zone is unlocked
            if (!fromZoneState?.unlocked && !toZoneState?.unlocked) return null;

            const x1 = conn.fromTile.x * TILE_SIZE + TILE_SIZE / 2;
            const y1 = conn.fromTile.y * TILE_SIZE + TILE_SIZE / 2;
            const x2 = conn.toTile.x * TILE_SIZE + TILE_SIZE / 2;
            const y2 = conn.toTile.y * TILE_SIZE + TILE_SIZE / 2;

            return (
              <g key={`conn-${i}`}>
                {/* Dashed line */}
                <line
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={conn.active ? '#4AD9A5' : '#4b5563'}
                  strokeWidth={conn.active ? 2 : 1}
                  strokeDasharray={conn.active ? '6 4' : '4 6'}
                  opacity={conn.active ? 0.8 : 0.3}
                />

                {/* Animated dot for active connections */}
                {conn.active && (
                  <circle r="3" fill="#4AD9A5" opacity="0.9">
                    <animateMotion
                      dur="2s"
                      repeatCount="indefinite"
                      path={`M${x1},${y1} L${x2},${y2}`}
                    />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Zoom indicator (bottom-left) */}
      <div className="absolute bottom-2 left-2 text-[10px] text-gray-600 tabular-nums">
        {(zoom * 100).toFixed(0)}%
      </div>
    </div>
  );
}
