// ============================================================
// GameState.ts — Factory function to create initial game state
// Pure function. Zero React. Zero DOM.
// ============================================================

import type {
  GameState,
  MarketingChannelState,
  SalesChannelState,
  GridTile,
  GridZoneState,
  ZoneConnectionState,
  RDProject,
  SlotType,
} from './types';
import {
  TIER_CONFIGS,
  MARKETING_CHANNELS,
  SALES_CHANNELS,
  GRID_ZONES,
  ZONE_CONNECTIONS,
  WAREHOUSE_CAPACITY_PER_TIER,
  FACTORY_CAPACITY_PER_TIER,
} from './config';

// Generate tile layout for a zone with slot type assignments
function generateZoneTiles(zone: typeof GRID_ZONES[number]): GridTile[] {
  const tiles: GridTile[] = [];
  for (let dy = 0; dy < zone.height; dy++) {
    for (let dx = 0; dx < zone.width; dx++) {
      const x = zone.gridX + dx;
      const y = zone.gridY + dy;
      let slotType: SlotType = 'any';

      // Assign slot types based on zone purpose
      if (zone.id === 'core') {
        // Core zone: factory slots top-left, warehouse top-right, roads, rest flexible
        if (dx === 0 && dy === 0) slotType = 'factory';
        else if (dx === 1 && dy === 0) slotType = 'factory';
        else if (dx === 2 && dy === 0) slotType = 'warehouse';
        else if (dx === 3 && dy === 0) slotType = 'road';
        else if (dx === 0 && dy === 3) slotType = 'road';
        else if (dx === 3 && dy === 3) slotType = 'road';
      } else if (zone.id === 'north') {
        // Industrial: factory and warehouse heavy
        if (dx < 2 && dy < 2) slotType = 'factory';
        else if (dx >= 2 && dy === 0) slotType = 'warehouse';
        else if (dx === 3 && dy === 3) slotType = 'road';
      } else if (zone.id === 'west') {
        // Lifestyle: happiness buildings
        if (dx === 0 && dy === 0) slotType = 'road';
        else if (dx === 3 && dy === 3) slotType = 'road';
        else slotType = 'happiness';
      } else if (zone.id === 'east') {
        // Commerce: offices
        if (dx === 0 && dy === 0) slotType = 'road';
        else if (dx === 3 && dy === 3) slotType = 'road';
        else slotType = 'office';
      } else if (zone.id === 'south') {
        // Innovation: mix of R&D and general
        if (dx === 3 && dy === 0) slotType = 'road';
        else if (dx === 0 && dy === 3) slotType = 'road';
      } else if (zone.id === 'northwest') {
        // Vanity: happiness
        if (dx === 3 && dy === 3) slotType = 'road';
        else slotType = 'happiness';
      } else if (zone.id === 'southwest') {
        // Executive: happiness
        if (dx === 3 && dy === 0) slotType = 'road';
        else slotType = 'happiness';
      }

      tiles.push({
        gridX: x,
        gridY: y,
        zoneId: zone.id,
        slotType,
        building: null,
      });
    }
  }
  return tiles;
}

export function createInitialState(tierId: number = 0): GameState {
  const tierConfig = TIER_CONFIGS[tierId];
  if (!tierConfig) throw new Error(`Invalid tier ID: ${tierId}`);

  // Generate all grid tiles
  const gridTiles: GridTile[] = [];
  for (const zone of GRID_ZONES) {
    gridTiles.push(...generateZoneTiles(zone));
  }

  // Initialize zone states (only core is unlocked)
  const gridZones: GridZoneState[] = GRID_ZONES.map(z => ({
    zoneId: z.id,
    unlocked: z.id === 'core',
    unlockedAtTick: z.id === 'core' ? 0 : null,
  }));

  // Initialize zone connections (all inactive)
  const zoneConnections: ZoneConnectionState[] = ZONE_CONNECTIONS.map(c => ({
    ...c,
    active: false,
  }));

  // Initialize marketing channels (unlock those available at level 0)
  // PACING: Word of Mouth is auto-activated so awareness builds from tick 1.
  // Without this, awareness stays at 0 and auto-sales never happen.
  const marketingChannels: MarketingChannelState[] = MARKETING_CHANNELS.map(ch => ({
    channel: ch.id,
    unlocked: ch.unlockLevel <= 0,
    active: ch.id === 'wordOfMouth', // FIX: WoM active by default so awareness grows
    budget: ch.costPerTick,
    efficiency: ch.baseEfficiency,
    level: 1,
  }));

  // Initialize sales channels (direct is active by default)
  const salesChannels: SalesChannelState[] = SALES_CHANNELS.map(ch => ({
    channel: ch.id,
    unlocked: ch.id === 'direct',
    active: ch.id === 'direct',
    conversionRate: ch.conversionRate,
    marginMultiplier: ch.marginMultiplier,
    volumeCapacity: ch.volumeCapacity,
  }));

  // Initialize R&D projects (one per KBF, all inactive)
  const rdProjects: RDProject[] = Array.from({ length: 5 }, (_, i) => ({
    targetKbfIndex: i,
    progress: 0,
    speed: 1,
    active: false,
  }));

  // Initialize competitors from tier config
  const competitors = tierConfig.competitors.map((c, i) => ({
    id: `comp_${i}`,
    name: c.name,
    archetype: c.archetype,
    price: c.price,
    kbfs: [...c.kbfs],
    marketShare: 1 / (tierConfig.competitorCount + 1), // even split initially
    adaptRate: c.adaptRate,
  }));

  // Place initial buildings in core zone
  const factoryTile = gridTiles.find(t => t.zoneId === 'core' && t.slotType === 'factory');
  const warehouseTile = gridTiles.find(t => t.zoneId === 'core' && t.slotType === 'warehouse');

  const initialBuildings = [];
  if (factoryTile) {
    const building = {
      id: 'factory_0',
      type: 'factory' as const,
      gridX: factoryTile.gridX,
      gridY: factoryTile.gridY,
      zoneId: 'core',
      tier: 1,
      label: 'Factory Lv1',
      color: '#4A90D9',
      happinessBonus: 0,
    };
    factoryTile.building = building;
    initialBuildings.push(building);
  }
  if (warehouseTile) {
    const building = {
      id: 'warehouse_0',
      type: 'warehouse' as const,
      gridX: warehouseTile.gridX,
      gridY: warehouseTile.gridY,
      zoneId: 'core',
      tier: 1,
      label: 'Warehouse Lv1',
      color: '#6B7DB3',
      happinessBonus: 0,
    };
    warehouseTile.building = building;
    initialBuildings.push(building);
  }

  return {
    // Meta
    tick: 0,
    currentTierId: tierId,
    playerLevel: 0,
    totalRevenue: 0,
    totalUnitsSold: 0,
    strategyBlocks: 0,
    completedCourses: [],
    unlockedTiers: [tierId],
    totalPrestiges: 0,
    dismissedTooltips: [],
    recentUnlocks: [],
    speed: 1,

    // Cash & Finance
    cash: tierConfig.startingCash,
    investments: [],
    debts: [],
    isPublic: false,
    sharePrice: 0,
    sharesOutstanding: 0,
    dividendPerShare: 0,

    // Product
    product: {
      name: tierConfig.productName,
      price: tierConfig.basePrice,
      affordability: 20,
      serviceLevel: 20,
      kbfs: [...tierConfig.startingKbfs],
      costToProduce: tierConfig.baseCostToProduce,
    },
    competitors,

    // Production
    factory: {
      tier: 1,
      productionLines: 1,
      capacityPerTick: FACTORY_CAPACITY_PER_TIER[1],
      activeLines: 1,
    },
    warehouse: {
      tier: 1,
      totalCapacity: WAREHOUSE_CAPACITY_PER_TIER[1],
      rawMaterials: 0,
      finishedGoods: Math.floor(WAREHOUSE_CAPACITY_PER_TIER[1] * 0.8), // PACING: Start stocked. Player's first experience is watching sales + cash climb.
    },
    logistics: {
      loaderTier: 1,
      truckTier: 1,
      fleetSize: 1,
      shipmentCapacity: 20,
      costPerUnit: 1,
    },

    // Marketing
    marketingChannels,
    socialMedia: {
      followers: 0,
      engagementRate: 0.05,
      postsToday: 0,
      autoPosting: false,
    },
    brandEquity: 0,
    awareness: 10, // PACING: Higher starting awareness = more demand from tick 1

    // R&D
    rdProjects,
    rdTier: 1,

    // Sales
    salesChannels,
    bizDevDeals: [],

    // People
    workers: [],
    managers: [],
    happiness: 50, // neutral start
    productivityMultiplier: 1.0,

    // Buildings (city grid)
    buildings: initialBuildings,
    gridZones,
    gridTiles,
    camera: { x: -200, y: -200, zoom: 1.0 },
    zoneConnections,

    // Reports
    unlockedReports: [],

    // Market
    marketShare: 1 / (tierConfig.competitorCount + 1), // even split
    demandPerTick: 0,

    // Milestones
    earnedMilestones: [],

    // Paused
    paused: false,
  };
}
