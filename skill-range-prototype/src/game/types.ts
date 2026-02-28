// ============================================================
// types.ts — All TypeScript interfaces for Skill Range Prototype
// Pure data definitions. Zero React. Zero DOM.
// ============================================================

// === Product & Competition ===

export interface Product {
  name: string;
  price: number;
  affordability: number;        // 1-100 (higher = cheaper to produce)
  serviceLevel: number;         // 1-100
  kbfs: number[];               // 5 values, each 1-100 [comfort, quality, innovation, design, sustainability]
  costToProduce: number;        // derived from affordability + tier multiplier
}

export type CompetitorArchetype = 'price_leader' | 'premium' | 'niche' | 'balanced' | 'aggressive';

export interface Competitor {
  id: string;
  name: string;
  archetype: CompetitorArchetype;
  price: number;
  kbfs: number[];
  marketShare: number;
  adaptRate: number;            // 0.01-0.1, how fast they chase player KBFs
}

// === Production ===

export interface Factory {
  tier: number;                 // 1-6
  productionLines: number;
  capacityPerTick: number;
  activeLines: number;
}

export interface Warehouse {
  tier: number;
  totalCapacity: number;
  rawMaterials: number;
  finishedGoods: number;
}

export interface Logistics {
  loaderTier: number;           // 1=manual, 2=forklift, 3=automated
  truckTier: number;            // 1=van, 2=box, 3=semi
  fleetSize: number;
  shipmentCapacity: number;     // derived
  costPerUnit: number;          // derived
}

// === Finance ===

export type InvestmentType = 'checking' | 'cd5' | 'cd10' | 'cd30' | 'bonds' | 'stocks' | 'realEstate';

export interface Investment {
  type: InvestmentType;
  principal: number;
  returnRate: number;           // per tick
  lockupTicks: number;
  ticksRemaining: number;
}

export type DebtType = 'revolver' | 'termShort' | 'termLong' | 'bondIssuance' | 'equity';

export interface Debt {
  type: DebtType;
  principal: number;
  balance: number;
  interestRatePerTick: number;
  termTicks: number;
  ticksRemaining: number;
}

// === Marketing ===

export type MarketingChannelId = 'wordOfMouth' | 'socialMedia' | 'flyers' | 'onlineAds' | 'tvAds' | 'influencer' | 'contentMarketing' | 'adAgency' | 'brandCampaign';

export interface MarketingChannelState {
  channel: MarketingChannelId;
  unlocked: boolean;
  active: boolean;
  budget: number;               // cash per tick
  efficiency: number;           // awareness generated per cash spent
  level: number;                // upgradeable
}

export interface SocialMediaState {
  followers: number;
  engagementRate: number;       // 0-1
  postsToday: number;
  autoPosting: boolean;
}

// === R&D ===

export interface RDProject {
  targetKbfIndex: number;       // 0-4
  progress: number;             // 0-100 toward next point
  speed: number;                // progress per tick
  active: boolean;
}

// === Sales ===

export type SalesChannelId = 'direct' | 'localRetail' | 'regional' | 'national' | 'export' | 'enterprise' | 'franchise';

export interface SalesChannelState {
  channel: SalesChannelId;
  unlocked: boolean;
  active: boolean;
  conversionRate: number;       // 0-1
  marginMultiplier: number;     // 1.0 = full, 0.7 = 30% cut
  volumeCapacity: number;
}

export type BizDevStage = 'available' | 'pitching' | 'negotiating' | 'active' | 'expired';

export interface BizDevDeal {
  id: string;
  name: string;
  description: string;
  stage: BizDevStage;
  progressTicks: number;
  ticksToClose: number;
  requirements: {
    kbfIndex?: number;
    kbfMin?: number;
    minMarketShare?: number;
  };
  rewards: {
    volumeBonus?: number;
    costReduction?: number;
    brandBoost?: number;
  };
}

// === Workers (fungible, generic, department-assignable) ===

export type WorkerDepartment = 'production' | 'marketing' | 'sales' | 'rnd' | 'finance';

export interface Worker {
  id: string;
  assignedDept: WorkerDepartment | null;  // null = idle → chills in happiness zones
}

// === Managers (unique hires, one per role) ===

export type StaffDepartment = 'production' | 'marketing' | 'finance' | 'sales' | 'rnd' | 'general';

export type ManagerRole =
  // Production
  | 'foreman' | 'plantManager' | 'vpOps'
  // Marketing
  | 'socialMediaMgr' | 'marketingCoord' | 'brandManager'
  // Finance
  | 'bookkeeper' | 'accountant' | 'financialAnalyst' | 'treasurer'
  // Sales
  | 'accountMgr' | 'bizDevMgr' | 'vpSales'
  // R&D
  | 'researcher' | 'srResearcher' | 'labDirector'
  // General
  | 'officeManager' | 'hrDirector';

export interface Manager {
  id: string;
  role: ManagerRole;
  department: StaffDepartment;
  salary: number;               // per tick
  effect: string;               // human-readable description
}

// === Advisors (UI-only, always present, not employees) ===

export type AdvisorId = 'ceo' | 'cfo' | 'cmo' | 'coo' | 'cro' | 'cto';

// === City Grid ===

export type BuildingType =
  | 'factory' | 'warehouse' | 'rdLab' | 'marketingOffice'
  | 'salesOffice' | 'financeOffice' | 'corporateHQ'
  | 'park' | 'arcade' | 'gym' | 'cafe' | 'restaurant' | 'spa'
  | 'skydiveCenter' | 'observatory' | 'spaceLaunch'
  | 'empty';

export interface PlacedBuilding {
  id: string;
  type: BuildingType;
  gridX: number;
  gridY: number;
  zoneId: string;
  tier: number;
  label: string;
  color: string;
  happinessBonus: number;
}

export type SlotType = 'any' | 'factory' | 'warehouse' | 'happiness' | 'office' | 'road' | 'decoration';

export interface GridTile {
  gridX: number;
  gridY: number;
  zoneId: string;
  slotType: SlotType;
  building: PlacedBuilding | null;
}

export interface GridZoneState {
  zoneId: string;
  unlocked: boolean;
  unlockedAtTick: number | null;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface ZoneConnectionState {
  fromZone: string;
  toZone: string;
  fromTile: { x: number; y: number };
  toTile: { x: number; y: number };
  active: boolean;
}

// === Grid Zone Config (static) ===

export interface GridZone {
  id: string;
  name: string;
  gridX: number;
  gridY: number;
  width: number;
  height: number;
  unlockCost: number;
  unlockSBCost: number;
  unlockLevel: number;
  buildSlots: number;
  description: string;
}

export interface ZoneConnection {
  fromZone: string;
  toZone: string;
  fromTile: { x: number; y: number };
  toTile: { x: number; y: number };
}

// === Tooltips ===

export interface TooltipContent {
  id: string;
  layer2: string;               // one-line hover tooltip (max 15 words)
  layer3: string;               // deep dive (3-4 sentences)
  contextTrigger?: {
    condition: string;          // game state condition (evaluated by progression system)
    message: string;            // contextual tension message
  };
}

// === Progression ===

export interface FeatureUnlock {
  level: number;
  label: string;
}

export interface LevelTrigger {
  level: number;
  condition: string;
}

// === Customer Segments (static) ===

export interface CustomerSegment {
  name: string;
  pct: number;
  priceWeight: number;
  kbfWeights: number[];
}

// === Tier Config (static) ===

export interface TierCompetitorConfig {
  name: string;
  archetype: CompetitorArchetype;
  price: number;
  kbfs: number[];
  adaptRate: number;
}

export interface TierConfig {
  id: number;
  name: string;
  productName: string;
  costMultiplier: number;
  competitorCount: number;
  marketSize: number;
  kbfCeiling: number;
  ipoAvailable: boolean;
  maxFactoryTier: number;
  sbToEnter: number;
  sbEarnable: number;
  startingCash: number;
  baseCostToProduce: number;
  basePrice: number;
  startingKbfs: number[];
  competitors: TierCompetitorConfig[];
}

// === Happiness Building Config (static) ===

export interface HappinessBuildingConfig {
  type: BuildingType;
  name: string;
  happiness: number;
  cost: number;
  category: string;
  unlockLevel: number;
}

// === Marketing Channel Config (static) ===

export interface MarketingChannelConfig {
  id: MarketingChannelId;
  name: string;
  costPerTick: number;
  baseEfficiency: number;
  unlockLevel: number;
}

// === Investment Config (static) ===

export interface InvestmentConfig {
  type: InvestmentType;
  name: string;
  returnPerTick: number;
  lockupTicks: number;
  unlockLevel: number;
}

// === Debt Config (static) ===

export interface DebtConfig {
  type: DebtType;
  name: string;
  interestPerTick: number;
  maxAmount: number;
  termTicks: number;
  unlockLevel: number;
}

// === SB Milestone Config (static) ===

export interface SBMilestone {
  id: string;
  condition: string;
  reward: number;
  once: boolean;
}

// === Sales Channel Config (static) ===

export interface SalesChannelConfig {
  id: SalesChannelId;
  name: string;
  conversionRate: number;
  marginMultiplier: number;
  volumeCapacity: number;
  unlockLevel: number;
}

// === Manager Config (static) ===

export interface ManagerConfig {
  role: ManagerRole;
  name: string;
  department: StaffDepartment;
  salary: number;
  effect: string;
  unlockLevel: number;
}

// === Worker Config (static) ===

export interface WorkerConfig {
  baseSalary: number;                                     // per tick at tier 0, scaled by costMultiplier
  deptCapacity: Record<WorkerDepartment, number>;         // max workers per productive department
  deptBonus: Record<WorkerDepartment, number>;            // fractional bonus per worker in that dept
  happinessPerIdleWorker: number;                         // added to happiness per idle worker
}

// === Master Game State ===

export interface GameState {
  // Meta
  tick: number;
  currentTierId: number;
  playerLevel: number;
  totalRevenue: number;
  totalUnitsSold: number;
  strategyBlocks: number;
  completedCourses: string[];
  unlockedTiers: number[];
  totalPrestiges: number;
  dismissedTooltips: string[];
  recentUnlocks: string[];
  speed: number;                // 1, 2, or 5

  // Cash & Finance
  cash: number;
  investments: Investment[];
  debts: Debt[];
  isPublic: boolean;
  sharePrice: number;
  sharesOutstanding: number;
  dividendPerShare: number;

  // Product
  product: Product;
  competitors: Competitor[];

  // Production
  factory: Factory;
  warehouse: Warehouse;
  logistics: Logistics;

  // Marketing
  marketingChannels: MarketingChannelState[];
  socialMedia: SocialMediaState;
  brandEquity: number;          // 0-100
  awareness: number;            // 0-100

  // R&D
  rdProjects: RDProject[];
  rdTier: number;               // 1-5

  // Sales
  salesChannels: SalesChannelState[];
  bizDevDeals: BizDevDeal[];

  // People
  workers: Worker[];
  managers: Manager[];
  happiness: number;            // 0-100
  productivityMultiplier: number;

  // Buildings (city grid)
  buildings: PlacedBuilding[];
  gridZones: GridZoneState[];
  gridTiles: GridTile[];
  camera: CameraState;
  zoneConnections: ZoneConnectionState[];

  // Reports
  unlockedReports: string[];

  // Market
  marketShare: number;          // 0-1
  demandPerTick: number;

  // Milestones
  earnedMilestones: string[];

  // Paused
  paused: boolean;
}
