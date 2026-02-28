// ============================================================
// GridSystem.ts — Zone unlocking, building placement, connections
// Pure functions. Zero React. Zero DOM.
// ============================================================

import { GRID_ZONES, ZONE_CONNECTIONS, TIER_CONFIGS, BUILDING_COLORS, HAPPINESS_BUILDINGS } from './config';
import type { GameState, GridTile, PlacedBuilding, BuildingType, SlotType } from './types';

// --- Helpers ---

/** All building types that count as "happiness" buildings */
const HAPPINESS_TYPES: BuildingType[] = [
  'park', 'cafe', 'arcade', 'gym', 'restaurant', 'spa',
  'skydiveCenter', 'observatory', 'spaceLaunch',
];

/** All building types that count as "office" buildings */
const OFFICE_TYPES: BuildingType[] = [
  'rdLab', 'marketingOffice', 'salesOffice', 'financeOffice', 'corporateHQ',
];

/** Types that cannot be placed on any buildable slot (they ARE the slot) */
const NON_PLACEABLE_TYPES: BuildingType[] = ['empty'];

function getTierCostMultiplier(state: GameState): number {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  return tierConfig ? tierConfig.costMultiplier : 1;
}

function findTile(state: GameState, tileX: number, tileY: number): GridTile | undefined {
  return state.gridTiles.find(t => t.gridX === tileX && t.gridY === tileY);
}

function isZoneUnlocked(state: GameState, zoneId: string): boolean {
  const zone = state.gridZones.find(z => z.zoneId === zoneId);
  return zone ? zone.unlocked : false;
}

function generateBuildingId(type: BuildingType, state: GameState): string {
  const existing = state.buildings.filter(b => b.type === type).length;
  return `${type}_${existing}`;
}

// --- canUnlockZone ---

export function canUnlockZone(
  state: GameState,
  zoneId: string,
): { canUnlock: boolean; reason?: string } {
  const zoneConfig = GRID_ZONES.find(z => z.id === zoneId);
  if (!zoneConfig) {
    return { canUnlock: false, reason: 'Zone does not exist' };
  }

  // 1. Zone not already unlocked
  const zoneState = state.gridZones.find(z => z.zoneId === zoneId);
  if (zoneState?.unlocked) {
    return { canUnlock: false, reason: 'Already unlocked' };
  }

  // 2. playerLevel >= zone.unlockLevel
  if (state.playerLevel < zoneConfig.unlockLevel) {
    return { canUnlock: false, reason: `Requires Level ${zoneConfig.unlockLevel}` };
  }

  // 3. cash >= zone.unlockCost * tierCostMultiplier
  const tierMult = getTierCostMultiplier(state);
  const cashCost = zoneConfig.unlockCost * tierMult;
  if (state.cash < cashCost) {
    return { canUnlock: false, reason: `Need $${cashCost.toLocaleString()}` };
  }

  // 4. strategyBlocks >= zone.unlockSBCost
  if (state.strategyBlocks < zoneConfig.unlockSBCost) {
    return { canUnlock: false, reason: `Need ${zoneConfig.unlockSBCost} Strategy Blocks` };
  }

  // 5. At least one adjacent zone is unlocked (check ZONE_CONNECTIONS)
  const adjacentUnlocked = ZONE_CONNECTIONS.some(c => {
    if (c.fromZone === zoneId) {
      return isZoneUnlocked(state, c.toZone);
    }
    if (c.toZone === zoneId) {
      return isZoneUnlocked(state, c.fromZone);
    }
    return false;
  });
  if (!adjacentUnlocked) {
    return { canUnlock: false, reason: 'Must connect to an unlocked zone' };
  }

  return { canUnlock: true };
}

// --- unlockZone ---

export function unlockZone(state: GameState, zoneId: string): GameState {
  const zoneConfig = GRID_ZONES.find(z => z.id === zoneId);
  if (!zoneConfig) return state;

  const { canUnlock } = canUnlockZone(state, zoneId);
  if (!canUnlock) return state;

  const tierMult = getTierCostMultiplier(state);
  const cashCost = zoneConfig.unlockCost * tierMult;

  return {
    ...state,
    cash: state.cash - cashCost,
    strategyBlocks: state.strategyBlocks - zoneConfig.unlockSBCost,
    gridZones: state.gridZones.map(z =>
      z.zoneId === zoneId
        ? { ...z, unlocked: true, unlockedAtTick: state.tick }
        : z
    ),
  };
}

// --- canPlaceBuilding ---

function slotAcceptsBuilding(slotType: SlotType, buildingType: BuildingType): boolean {
  switch (slotType) {
    case 'any':
      // Accepts all non-road/decoration buildings (and not 'empty')
      return !NON_PLACEABLE_TYPES.includes(buildingType);
    case 'factory':
      return buildingType === 'factory';
    case 'warehouse':
      return buildingType === 'warehouse';
    case 'happiness':
      return HAPPINESS_TYPES.includes(buildingType);
    case 'office':
      return OFFICE_TYPES.includes(buildingType);
    case 'road':
    case 'decoration':
      // Cannot have buildings placed on road or decoration slots
      return false;
    default:
      return false;
  }
}

export function canPlaceBuilding(
  state: GameState,
  tileX: number,
  tileY: number,
  buildingType: BuildingType,
): { canPlace: boolean; reason?: string } {
  // 1. Tile exists at (tileX, tileY)
  const tile = findTile(state, tileX, tileY);
  if (!tile) {
    return { canPlace: false, reason: 'No tile at this position' };
  }

  // 2. Tile's zone is unlocked
  if (!isZoneUnlocked(state, tile.zoneId)) {
    return { canPlace: false, reason: 'Zone is locked' };
  }

  // 3. Tile has no building
  if (tile.building !== null) {
    return { canPlace: false, reason: 'Tile already has a building' };
  }

  // 4. Slot type allows this building type
  if (!slotAcceptsBuilding(tile.slotType, buildingType)) {
    return { canPlace: false, reason: `This slot (${tile.slotType}) does not accept ${buildingType}` };
  }

  return { canPlace: true };
}

// --- placeBuilding ---

export function placeBuilding(
  state: GameState,
  tileX: number,
  tileY: number,
  buildingType: BuildingType,
): GameState {
  const { canPlace } = canPlaceBuilding(state, tileX, tileY, buildingType);
  if (!canPlace) return state;

  const tile = findTile(state, tileX, tileY)!;
  const tierMult = getTierCostMultiplier(state);

  // Determine happiness bonus and cost for happiness buildings
  let happinessBonus = 0;
  let cost = 0;
  const happinessConfig = HAPPINESS_BUILDINGS.find(h => h.type === buildingType);
  if (happinessConfig) {
    happinessBonus = happinessConfig.happiness;
    cost = happinessConfig.cost * tierMult;
  }

  // Deduct cost if applicable
  const newCash = state.cash - cost;
  if (cost > 0 && newCash < 0) return state; // Can't afford

  // Build the label from config or type name
  const label = happinessConfig
    ? happinessConfig.name
    : buildingType.charAt(0).toUpperCase() + buildingType.slice(1);

  const color = BUILDING_COLORS[buildingType] || BUILDING_COLORS.empty;

  const building: PlacedBuilding = {
    id: generateBuildingId(buildingType, state),
    type: buildingType,
    gridX: tileX,
    gridY: tileY,
    zoneId: tile.zoneId,
    tier: 1,
    label,
    color,
    happinessBonus,
  };

  return {
    ...state,
    cash: newCash,
    buildings: [...state.buildings, building],
    gridTiles: state.gridTiles.map(t =>
      t.gridX === tileX && t.gridY === tileY
        ? { ...t, building }
        : t
    ),
  };
}

// --- removeBuilding ---

export function removeBuilding(state: GameState, tileX: number, tileY: number): GameState {
  const tile = findTile(state, tileX, tileY);
  if (!tile || !tile.building) return state;

  const buildingId = tile.building.id;

  return {
    ...state,
    buildings: state.buildings.filter(b => b.id !== buildingId),
    gridTiles: state.gridTiles.map(t =>
      t.gridX === tileX && t.gridY === tileY
        ? { ...t, building: null }
        : t
    ),
  };
}

// --- updateZoneConnections ---

function zoneHasBuildings(state: GameState, zoneId: string): boolean {
  return state.buildings.some(b => b.zoneId === zoneId);
}

export function updateZoneConnections(state: GameState): GameState {
  const newConnections = state.zoneConnections.map(conn => {
    const fromUnlocked = isZoneUnlocked(state, conn.fromZone);
    const toUnlocked = isZoneUnlocked(state, conn.toZone);
    const fromHasBuildings = zoneHasBuildings(state, conn.fromZone);
    const toHasBuildings = zoneHasBuildings(state, conn.toZone);

    const active = fromUnlocked && toUnlocked && fromHasBuildings && toHasBuildings;

    return conn.active === active ? conn : { ...conn, active };
  });

  // Only create new state if something changed
  const changed = newConnections.some((c, i) => c !== state.zoneConnections[i]);
  if (!changed) return state;

  return {
    ...state,
    zoneConnections: newConnections,
  };
}

// --- getAvailableBuildingsForTile ---

export function getAvailableBuildingsForTile(
  state: GameState,
  tileX: number,
  tileY: number,
): BuildingType[] {
  const tile = findTile(state, tileX, tileY);
  if (!tile) return [];

  // Zone must be unlocked
  if (!isZoneUnlocked(state, tile.zoneId)) return [];

  // Tile must be empty
  if (tile.building !== null) return [];

  // Cannot build on road or decoration
  if (tile.slotType === 'road' || tile.slotType === 'decoration') return [];

  const tierMult = getTierCostMultiplier(state);

  // All possible building types (excluding 'empty')
  const allTypes: BuildingType[] = [
    'factory', 'warehouse',
    'rdLab', 'marketingOffice', 'salesOffice', 'financeOffice', 'corporateHQ',
    'park', 'cafe', 'arcade', 'gym', 'restaurant', 'spa',
    'skydiveCenter', 'observatory', 'spaceLaunch',
  ];

  return allTypes.filter(type => {
    // Slot type must accept this building
    if (!slotAcceptsBuilding(tile.slotType, type)) return false;

    // For happiness buildings: check unlock level and cost affordability
    const happinessConfig = HAPPINESS_BUILDINGS.find(h => h.type === type);
    if (happinessConfig) {
      if (state.playerLevel < happinessConfig.unlockLevel) return false;
      const cost = happinessConfig.cost * tierMult;
      if (state.cash < cost) return false;
    }

    return true;
  });
}
