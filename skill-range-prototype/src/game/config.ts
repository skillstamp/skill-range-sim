// ============================================================
// config.ts — All constants and tuning data for Skill Range
// Pure data. Zero React. Zero DOM.
// ============================================================

import type {
  TierConfig,
  CustomerSegment,
  MarketingChannelConfig,
  InvestmentConfig,
  DebtConfig,
  HappinessBuildingConfig,
  SBMilestone,
  GridZone,
  ZoneConnection,
  SalesChannelConfig,
  ManagerConfig,
  WorkerConfig,
  FeatureUnlock,
  LevelTrigger,
} from './types';

// === KBF Labels ===
export const KBF_LABELS = ['Comfort', 'Quality', 'Innovation', 'Design', 'Sustainability'];

// === Customer Segments ===
export const SEGMENTS: CustomerSegment[] = [
  { name: 'Budget',     pct: 0.35, priceWeight: -0.08, kbfWeights: [0.02, 0.02, 0.01, 0.01, 0.01] },
  { name: 'Premium',    pct: 0.25, priceWeight: -0.02, kbfWeights: [0.04, 0.06, 0.03, 0.05, 0.02] },
  { name: 'Green',      pct: 0.15, priceWeight: -0.03, kbfWeights: [0.01, 0.03, 0.02, 0.02, 0.08] },
  { name: 'Adopters',   pct: 0.15, priceWeight: -0.03, kbfWeights: [0.02, 0.03, 0.07, 0.04, 0.02] },
  { name: 'Mainstream', pct: 0.10, priceWeight: -0.05, kbfWeights: [0.04, 0.04, 0.02, 0.03, 0.01] },
];

// === Tier Configs ===
export const TIER_CONFIGS: TierConfig[] = [
  {
    id: 0, name: 'Headphones', productName: 'Basic Headphones',
    costMultiplier: 1, competitorCount: 2, marketSize: 10000,
    kbfCeiling: 60, ipoAvailable: false, maxFactoryTier: 3,
    sbToEnter: 0, sbEarnable: 25, startingCash: 1000,
    baseCostToProduce: 10, basePrice: 25, startingKbfs: [20, 20, 20, 20, 20],
    competitors: [
      { name: 'SoundBasic', archetype: 'price_leader', price: 18, kbfs: [25, 20, 15, 15, 10], adaptRate: 0.02 },
      { name: 'AudioLux',   archetype: 'premium',      price: 35, kbfs: [30, 35, 25, 30, 15], adaptRate: 0.01 },
    ],
  },
  {
    id: 1, name: 'Fitness Wearables', productName: 'Fitness Band',
    costMultiplier: 2.5, competitorCount: 3, marketSize: 25000,
    kbfCeiling: 70, ipoAvailable: false, maxFactoryTier: 4,
    sbToEnter: 10, sbEarnable: 40, startingCash: 2000,
    baseCostToProduce: 25, basePrice: 60, startingKbfs: [20, 20, 20, 20, 20],
    competitors: [
      { name: 'FitCheap', archetype: 'price_leader', price: 40, kbfs: [30, 25, 20, 15, 10], adaptRate: 0.03 },
      { name: 'VitalPro', archetype: 'premium',      price: 80, kbfs: [35, 40, 35, 30, 20], adaptRate: 0.02 },
      { name: 'GreenFit', archetype: 'niche',        price: 55, kbfs: [20, 30, 25, 25, 45], adaptRate: 0.02 },
    ],
  },
  {
    id: 2, name: 'Smart Home', productName: 'Smart Hub',
    costMultiplier: 5, competitorCount: 4, marketSize: 50000,
    kbfCeiling: 80, ipoAvailable: false, maxFactoryTier: 4,
    sbToEnter: 25, sbEarnable: 55, startingCash: 5000,
    baseCostToProduce: 50, basePrice: 120, startingKbfs: [20, 20, 20, 20, 20],
    competitors: [
      { name: 'HomeBudget', archetype: 'price_leader', price: 80,  kbfs: [25, 20, 30, 15, 10], adaptRate: 0.03 },
      { name: 'LuxLiving',  archetype: 'premium',      price: 160, kbfs: [40, 45, 35, 40, 20], adaptRate: 0.02 },
      { name: 'EcoHome',    archetype: 'niche',        price: 110, kbfs: [25, 35, 30, 30, 50], adaptRate: 0.02 },
      { name: 'TechRush',   archetype: 'aggressive',   price: 100, kbfs: [20, 25, 50, 35, 15], adaptRate: 0.04 },
    ],
  },
  {
    id: 3, name: 'Medical Devices', productName: 'Diagnostic Scanner',
    costMultiplier: 25, competitorCount: 5, marketSize: 200000,
    kbfCeiling: 95, ipoAvailable: true, maxFactoryTier: 6,
    sbToEnter: 100, sbEarnable: 120, startingCash: 20000,
    baseCostToProduce: 500, basePrice: 1200, startingKbfs: [15, 15, 15, 15, 15],
    competitors: [
      { name: 'MedValue',     archetype: 'price_leader', price: 900,  kbfs: [30, 35, 25, 20, 15], adaptRate: 0.02 },
      { name: 'PrecisionMed', archetype: 'premium',      price: 1800, kbfs: [45, 55, 45, 35, 25], adaptRate: 0.015 },
      { name: 'GreenHealth',  archetype: 'niche',        price: 1100, kbfs: [30, 40, 30, 25, 55], adaptRate: 0.02 },
      { name: 'MedTech+',     archetype: 'aggressive',   price: 1000, kbfs: [25, 35, 50, 30, 20], adaptRate: 0.03 },
      { name: 'ReliaMed',     archetype: 'balanced',     price: 1300, kbfs: [40, 45, 35, 35, 30], adaptRate: 0.02 },
    ],
  },
  {
    id: 4, name: 'Electric Vehicles', productName: 'City EV',
    costMultiplier: 100, competitorCount: 6, marketSize: 1000000,
    kbfCeiling: 100, ipoAvailable: true, maxFactoryTier: 6,
    sbToEnter: 150, sbEarnable: 200, startingCash: 100000,
    baseCostToProduce: 5000, basePrice: 12000, startingKbfs: [10, 10, 10, 10, 10],
    competitors: [
      { name: 'BudgetEV',    archetype: 'price_leader', price: 8000,  kbfs: [25, 20, 20, 15, 20], adaptRate: 0.02 },
      { name: 'LuxDrive',    archetype: 'premium',      price: 25000, kbfs: [50, 55, 45, 55, 35], adaptRate: 0.015 },
      { name: 'GreenWheels', archetype: 'niche',        price: 11000, kbfs: [30, 35, 30, 25, 60], adaptRate: 0.02 },
      { name: 'VoltRacer',   archetype: 'aggressive',   price: 10000, kbfs: [25, 30, 55, 40, 25], adaptRate: 0.03 },
      { name: 'AutoBalance', archetype: 'balanced',     price: 13000, kbfs: [40, 40, 35, 40, 35], adaptRate: 0.02 },
      { name: 'MassMotion',  archetype: 'price_leader', price: 7500,  kbfs: [20, 25, 15, 10, 15], adaptRate: 0.025 },
    ],
  },
];

// === Marketing Channels ===
export const MARKETING_CHANNELS: MarketingChannelConfig[] = [
  // PACING: WoM at 0.8 with 0.5 decay = +0.3 net awareness/tick. Awareness slowly
  // grows on its own so auto-sales ramp up. Social Media and paid channels add on top.
  { id: 'wordOfMouth',      name: 'Word of Mouth',     costPerTick: 0,   baseEfficiency: 0.8, unlockLevel: 0 },
  { id: 'socialMedia',      name: 'Social Media',      costPerTick: 0,   baseEfficiency: 0.5, unlockLevel: 2 },
  { id: 'flyers',           name: 'Local Flyers',      costPerTick: 5,   baseEfficiency: 0.5, unlockLevel: 5 },
  { id: 'onlineAds',        name: 'Online Ads (PPC)',  costPerTick: 20,  baseEfficiency: 1.0, unlockLevel: 7 },
  { id: 'tvAds',            name: 'TV Ads',            costPerTick: 100, baseEfficiency: 2.5, unlockLevel: 9 },
  { id: 'influencer',       name: 'Influencers',       costPerTick: 50,  baseEfficiency: 2.0, unlockLevel: 10 },
  { id: 'contentMarketing', name: 'Content Marketing', costPerTick: 15,  baseEfficiency: 1.5, unlockLevel: 12 },
  { id: 'adAgency',         name: 'Ad Agency',         costPerTick: 200, baseEfficiency: 5.0, unlockLevel: 15 },
  { id: 'brandCampaign',    name: 'Brand Campaign',    costPerTick: 500, baseEfficiency: 8.0, unlockLevel: 20 },
];

// === Investment Options ===
export const INVESTMENTS: InvestmentConfig[] = [
  { type: 'checking',   name: 'Checking Account', returnPerTick: 0.0001,  lockupTicks: 0,    unlockLevel: 12 },
  { type: 'cd5',        name: '5-Day CD',         returnPerTick: 0.0006,  lockupTicks: 300,  unlockLevel: 12 },
  { type: 'cd10',       name: '10-Day CD',        returnPerTick: 0.001,   lockupTicks: 600,  unlockLevel: 12 },
  { type: 'cd30',       name: '30-Day CD',        returnPerTick: 0.0015,  lockupTicks: 1800, unlockLevel: 12 },
  { type: 'bonds',      name: 'Corporate Bonds',  returnPerTick: 0.001,   lockupTicks: 1800, unlockLevel: 12 },
  { type: 'stocks',     name: 'Stock Index',       returnPerTick: 0.0015, lockupTicks: 0,    unlockLevel: 15 },
  { type: 'realEstate', name: 'Real Estate',       returnPerTick: 0.002,  lockupTicks: 5400, unlockLevel: 18 },
];

// === Debt Options ===
export const DEBT_OPTIONS: DebtConfig[] = [
  { type: 'revolver',     name: 'Credit Line',     interestPerTick: 0.0003,  maxAmount: 5000,    termTicks: 0,     unlockLevel: 6 },
  { type: 'termShort',    name: 'Short-Term Loan', interestPerTick: 0.0002,  maxAmount: 25000,   termTicks: 1800,  unlockLevel: 10 },
  { type: 'termLong',     name: 'Long-Term Loan',  interestPerTick: 0.00015, maxAmount: 100000,  termTicks: 5400,  unlockLevel: 16 },
  { type: 'bondIssuance', name: 'Issue Bonds',     interestPerTick: 0.0001,  maxAmount: 1000000, termTicks: 10800, unlockLevel: 20 },
  { type: 'equity',       name: 'IPO / Equity',    interestPerTick: 0,       maxAmount: 10000000,termTicks: 0,     unlockLevel: 25 },
];

// === Happiness Buildings ===
export const HAPPINESS_BUILDINGS: HappinessBuildingConfig[] = [
  { type: 'park',          name: 'Park',           happiness: 5,  cost: 200,    category: 'nature',        unlockLevel: 0 },
  { type: 'cafe',          name: 'Cafe',           happiness: 6,  cost: 400,    category: 'food',          unlockLevel: 3 },
  { type: 'arcade',        name: 'Arcade',         happiness: 8,  cost: 600,    category: 'entertainment', unlockLevel: 4 },
  { type: 'gym',           name: 'Gym',            happiness: 10, cost: 1000,   category: 'fitness',       unlockLevel: 8 },
  { type: 'restaurant',    name: 'Restaurant',     happiness: 12, cost: 2000,   category: 'food',          unlockLevel: 12 },
  { type: 'spa',           name: 'Spa',            happiness: 15, cost: 5000,   category: 'luxury',        unlockLevel: 18 },
  { type: 'skydiveCenter', name: 'Skydive Center', happiness: 22, cost: 20000,  category: 'vanity',        unlockLevel: 24 },
  { type: 'observatory',   name: 'Observatory',    happiness: 25, cost: 50000,  category: 'vanity',        unlockLevel: 28 },
  { type: 'spaceLaunch',   name: 'Launch Pad',     happiness: 35, cost: 200000, category: 'vanity',        unlockLevel: 30 },
];

// === Strategy Block Milestones ===
export const SB_MILESTONES: SBMilestone[] = [
  { id: 'share_25',    condition: 'marketShare >= 0.25',   reward: 3,  once: true },
  { id: 'share_50',    condition: 'marketShare >= 0.50',   reward: 6,  once: true },
  { id: 'share_75',    condition: 'marketShare >= 0.75',   reward: 12, once: true },
  { id: 'share_90',    condition: 'marketShare >= 0.90',   reward: 20, once: true },
  { id: 'first_ipo',   condition: 'isPublic === true',     reward: 15, once: true },
  { id: 'revenue_1k',  condition: 'totalRevenue >= 1000',  reward: 2,  once: true },
  { id: 'revenue_10k', condition: 'totalRevenue >= 10000', reward: 3,  once: true },
  { id: 'revenue_100k',condition: 'totalRevenue >= 100000',reward: 5,  once: true },
];

// === Cost Curves ===
export function kbfUpgradeCost(currentValue: number, tierMultiplier: number): number {
  return Math.round(10 * tierMultiplier * Math.pow(1.12, currentValue));
}

export function affordabilityUpgradeCost(currentValue: number, tierMultiplier: number): number {
  return Math.round(15 * tierMultiplier * Math.pow(1.15, currentValue));
}

export const FACTORY_COSTS = [0, 500, 2000, 10000, 100000, 1000000, 10000000];
export const WAREHOUSE_COSTS = [0, 300, 1500, 8000, 50000, 500000, 5000000];

export const FACTORY_CAPACITY_PER_TIER = [0, 5, 10, 20, 40, 80, 150]; // PACING: Higher base capacity, steeper scaling
export const WAREHOUSE_CAPACITY_PER_TIER = [0, 500, 1500, 4000, 10000, 30000, 100000]; // PACING: Tier 1 holds enough for a 2-min sell phase

// === Worker Config ===
// Workers are fungible generic employees assigned to departments.
// Idle workers (unassigned) drift to happiness zones — no cap.
export const WORKER_CONFIG: WorkerConfig = {
  baseSalary: 0.5,     // per tick at tier 0, scaled by tierConfig.costMultiplier
  deptCapacity: {
    production: 10,    // max workers in factory dept (upgrade via buildings later)
    marketing: 6,
    sales: 8,
    rnd: 4,
    finance: 4,
  },
  deptBonus: {
    production: 0.15,  // +15% production throughput per worker
    marketing: 0.10,   // +10% marketing efficiency per worker
    sales: 0.12,       // +12% sales volume per worker
    rnd: 0.20,         // +20% R&D speed per worker
    finance: 0.08,     // +8% investment returns per worker
  },
  happinessPerIdleWorker: 0.5, // added to happiness per idle worker (diminishing via cap at 100)
};

// === Manager Configs ===
// Managers are unique hires — one per role. They unlock automation and multipliers.
// C-suite (CEO, CFO, CMO, COO, CRO, CTO) are advisors, not hirable.
export const MANAGER_CONFIGS: ManagerConfig[] = [
  // Production
  { role: 'foreman',       name: 'Foreman',           department: 'production', salary: 3,  effect: 'Auto-buys inputs when low',      unlockLevel: 7 },
  { role: 'plantManager',  name: 'Plant Manager',     department: 'production', salary: 8,  effect: '-5% production cost',            unlockLevel: 12 },
  { role: 'vpOps',         name: 'VP Operations',     department: 'production', salary: 20, effect: '+25% factory efficiency',        unlockLevel: 18 },
  // Marketing
  { role: 'socialMediaMgr',  name: 'Social Media Mgr',  department: 'marketing', salary: 2,  effect: 'Auto-posting, +50% social reach', unlockLevel: 5 },
  { role: 'marketingCoord',  name: 'Marketing Coord',   department: 'marketing', salary: 5,  effect: '+20% all marketing efficiency',   unlockLevel: 8 },
  { role: 'brandManager',    name: 'Brand Manager',     department: 'marketing', salary: 12, effect: '+1 brand equity per tick',        unlockLevel: 15 },
  // Finance
  { role: 'bookkeeper',       name: 'Bookkeeper',        department: 'finance', salary: 2,  effect: 'Unlock basic reports',            unlockLevel: 5 },
  { role: 'accountant',       name: 'Accountant',        department: 'finance', salary: 5,  effect: '-5% interest on debt',            unlockLevel: 10 },
  { role: 'financialAnalyst', name: 'Financial Analyst', department: 'finance', salary: 12, effect: '+10% investment returns',         unlockLevel: 15 },
  { role: 'treasurer',        name: 'Treasurer',         department: 'finance', salary: 25, effect: '+15% investment returns',         unlockLevel: 18 },
  // Sales
  { role: 'accountMgr', name: 'Account Manager', department: 'sales', salary: 5,  effect: '+20% deal close rate',    unlockLevel: 12 },
  { role: 'bizDevMgr',  name: 'Biz Dev Manager', department: 'sales', salary: 10, effect: 'Unlock biz dev deals',    unlockLevel: 14 },
  { role: 'vpSales',    name: 'VP Sales',        department: 'sales', salary: 25, effect: '+30% all sales channels',  unlockLevel: 20 },
  // R&D
  { role: 'researcher',   name: 'Researcher',     department: 'rnd', salary: 3,  effect: '+25% R&D speed',           unlockLevel: 5 },
  { role: 'srResearcher', name: 'Sr. Researcher',  department: 'rnd', salary: 8,  effect: '+50% R&D speed',          unlockLevel: 10 },
  { role: 'labDirector',  name: 'Lab Director',   department: 'rnd', salary: 15, effect: '-10% R&D cost',            unlockLevel: 15 },
  // General
  { role: 'officeManager', name: 'Office Manager', department: 'general', salary: 3,  effect: '+5 base happiness',        unlockLevel: 5 },
  { role: 'hrDirector',    name: 'HR Director',    department: 'general', salary: 10, effect: '-10% all salaries',         unlockLevel: 12 },
];

// === Sales Channels ===
export const SALES_CHANNELS: SalesChannelConfig[] = [
  { id: 'direct',      name: 'Direct Sales',    conversionRate: 1.0, marginMultiplier: 1.0, volumeCapacity: 100,   unlockLevel: 0 },
  { id: 'localRetail', name: 'Local Retail',    conversionRate: 0.8, marginMultiplier: 0.8, volumeCapacity: 300,   unlockLevel: 8 },
  { id: 'regional',    name: 'Regional Chain',  conversionRate: 0.7, marginMultiplier: 0.7, volumeCapacity: 1000,  unlockLevel: 12 },
  { id: 'national',    name: 'National Chain',  conversionRate: 0.6, marginMultiplier: 0.6, volumeCapacity: 5000,  unlockLevel: 16 },
  { id: 'export',      name: 'Export',          conversionRate: 0.5, marginMultiplier: 0.5, volumeCapacity: 10000, unlockLevel: 20 },
  { id: 'enterprise',  name: 'Enterprise',      conversionRate: 0.4, marginMultiplier: 0.9, volumeCapacity: 2000,  unlockLevel: 14 },
  { id: 'franchise',   name: 'Franchise',       conversionRate: 0.3, marginMultiplier: 0.4, volumeCapacity: 20000, unlockLevel: 25 },
];

// === Grid Zones ===
export const GRID_ZONES: GridZone[] = [
  {
    id: 'core', name: 'Startup Campus',
    gridX: 4, gridY: 4, width: 4, height: 4,
    unlockCost: 0, unlockSBCost: 0, unlockLevel: 0,
    buildSlots: 10,
    description: 'Your starting campus. Factory, warehouse, and a few slots for growth.',
  },
  {
    id: 'north', name: 'Industrial District',
    gridX: 4, gridY: 0, width: 4, height: 4,
    unlockCost: 5000, unlockSBCost: 0, unlockLevel: 5,
    buildSlots: 8,
    description: 'Room for bigger factories and a second warehouse.',
  },
  {
    id: 'east', name: 'Commerce Park',
    gridX: 8, gridY: 4, width: 4, height: 4,
    unlockCost: 8000, unlockSBCost: 0, unlockLevel: 8,
    buildSlots: 8,
    description: 'Sales offices, marketing HQ, and retail space.',
  },
  {
    id: 'south', name: 'Innovation Quarter',
    gridX: 4, gridY: 8, width: 4, height: 4,
    unlockCost: 15000, unlockSBCost: 5, unlockLevel: 12,
    buildSlots: 8,
    description: 'R&D labs, tech campus, and space for advanced research.',
  },
  {
    id: 'west', name: 'Lifestyle Village',
    gridX: 0, gridY: 4, width: 4, height: 4,
    unlockCost: 10000, unlockSBCost: 3, unlockLevel: 10,
    buildSlots: 10,
    description: 'Parks, gyms, cafes — all the happiness buildings your people need.',
  },
  {
    id: 'northeast', name: 'Logistics Hub',
    gridX: 8, gridY: 0, width: 4, height: 4,
    unlockCost: 30000, unlockSBCost: 8, unlockLevel: 16,
    buildSlots: 6,
    description: 'Truck depots, distribution center, shipping routes.',
  },
  {
    id: 'southeast', name: 'Financial District',
    gridX: 8, gridY: 8, width: 4, height: 4,
    unlockCost: 50000, unlockSBCost: 10, unlockLevel: 20,
    buildSlots: 6,
    description: 'Stock exchange, bank HQ. Required for IPO.',
  },
  {
    id: 'northwest', name: 'Vanity Heights',
    gridX: 0, gridY: 0, width: 4, height: 4,
    unlockCost: 100000, unlockSBCost: 20, unlockLevel: 25,
    buildSlots: 8,
    description: 'Skydive center, observatory, launch pad. Pure flex.',
  },
  {
    id: 'southwest', name: 'Executive Retreat',
    gridX: 0, gridY: 8, width: 4, height: 4,
    unlockCost: 75000, unlockSBCost: 15, unlockLevel: 22,
    buildSlots: 6,
    description: 'Spa, rooftop bar, executive perks. Maximum happiness.',
  },
];

// === Zone Connections ===
export const ZONE_CONNECTIONS: ZoneConnection[] = [
  { fromZone: 'core', toZone: 'north',     fromTile: { x: 5, y: 4 }, toTile: { x: 5, y: 3 } },
  { fromZone: 'core', toZone: 'east',      fromTile: { x: 7, y: 5 }, toTile: { x: 8, y: 5 } },
  { fromZone: 'core', toZone: 'south',     fromTile: { x: 5, y: 7 }, toTile: { x: 5, y: 8 } },
  { fromZone: 'core', toZone: 'west',      fromTile: { x: 4, y: 5 }, toTile: { x: 3, y: 5 } },
  { fromZone: 'north', toZone: 'northeast', fromTile: { x: 7, y: 1 }, toTile: { x: 8, y: 1 } },
  { fromZone: 'east',  toZone: 'northeast', fromTile: { x: 9, y: 4 }, toTile: { x: 9, y: 3 } },
  { fromZone: 'east',  toZone: 'southeast', fromTile: { x: 9, y: 7 }, toTile: { x: 9, y: 8 } },
  { fromZone: 'south', toZone: 'southeast', fromTile: { x: 7, y: 9 }, toTile: { x: 8, y: 9 } },
  { fromZone: 'south', toZone: 'southwest', fromTile: { x: 4, y: 9 }, toTile: { x: 3, y: 9 } },
  { fromZone: 'west',  toZone: 'southwest', fromTile: { x: 1, y: 7 }, toTile: { x: 1, y: 8 } },
  { fromZone: 'west',  toZone: 'northwest', fromTile: { x: 1, y: 4 }, toTile: { x: 1, y: 3 } },
  { fromZone: 'north', toZone: 'northwest', fromTile: { x: 4, y: 1 }, toTile: { x: 3, y: 1 } },
];

// === Feature Unlocks ===
export const FEATURE_UNLOCKS: Record<string, FeatureUnlock> = {
  // Level 0 — core loop (all three click mechanics available from start)
  production:         { level: 0,  label: 'Production' },
  pricing:            { level: 0,  label: 'Set Price' },
  wordOfMouth:        { level: 0,  label: 'Word of Mouth' },
  // Level 1-3 — start seeing market
  marketShare:        { level: 1,  label: 'Market Share' },
  socialMedia:        { level: 2,  label: 'Social Media' },
  warehouseUpgrade:   { level: 2,  label: 'Warehouse Upgrade' },
  factoryUpgrade:     { level: 3,  label: 'Factory Upgrade' },
  // Level 4-8 — real decisions
  rdLab:              { level: 4,  label: 'R&D Lab' },
  flyers:             { level: 5,  label: 'Local Flyers' },
  hiring:             { level: 5,  label: 'Hire Staff' },
  zoneUnlocking:      { level: 5,  label: 'Zone Expansion' },
  creditLine:         { level: 6,  label: 'Credit Line' },
  onlineAds:          { level: 7,  label: 'Online Ads' },
  salesChannels:      { level: 8,  label: 'Sales Channels' },
  // Level 9-18 — mid-game
  tvAds:              { level: 9,  label: 'TV Ads' },
  influencers:        { level: 10, label: 'Influencers' },
  happinessBuildings: { level: 10, label: 'Campus Buildings' },
  shortTermLoan:      { level: 10, label: 'Short-Term Loan' },
  contentMarketing:   { level: 12, label: 'Content Marketing' },
  investChecking:     { level: 12, label: 'Investments' },
  bizDev:             { level: 14, label: 'Biz Dev Deals' },
  adAgency:           { level: 15, label: 'Ad Agency' },
  stocks:             { level: 15, label: 'Stock Index' },
  longTermLoan:       { level: 16, label: 'Long-Term Loan' },
  realEstate:         { level: 18, label: 'Real Estate' },
  // Level 20+ — endgame
  brandCampaign:      { level: 20, label: 'Brand Campaign' },
  bondIssuance:       { level: 20, label: 'Issue Bonds' },
  prestige:           { level: 22, label: 'Prestige' },
  ipo:                { level: 25, label: 'Go Public — IPO' },
  reports:            { level: 15, label: 'Market Reports' },
};

// === Level Triggers ===
// FIX: Added missing levels (9, 11, 13, 14, 16, 17, 19, 21, 23, 24) so features
// that unlock at those levels are actually reachable. Conditions are progressive
// and require active play (not time-based).
export const LEVEL_TRIGGERS: LevelTrigger[] = [
  { level: 1,  condition: 'firstSale' },
  { level: 2,  condition: 'cash >= 500' },
  { level: 3,  condition: 'cash >= 2000' },
  { level: 4,  condition: 'marketShare >= 0.10' },
  { level: 5,  condition: 'cash >= 5000' },
  { level: 6,  condition: 'totalRevenue >= 10000' },
  { level: 7,  condition: 'marketShare >= 0.20' },
  { level: 8,  condition: 'anyKBF >= 30' },
  { level: 9,  condition: 'totalRevenue >= 25000' },
  { level: 10, condition: 'marketShare >= 0.30' },
  { level: 11, condition: 'totalRevenue >= 35000' },
  { level: 12, condition: 'totalRevenue >= 50000' },
  { level: 13, condition: 'marketShare >= 0.40' },
  { level: 14, condition: 'totalRevenue >= 75000' },
  { level: 15, condition: 'marketShare >= 0.50' },
  { level: 16, condition: 'totalRevenue >= 125000' },
  { level: 17, condition: 'anyKBF >= 45' },
  { level: 18, condition: 'totalRevenue >= 200000' },
  { level: 19, condition: 'marketShare >= 0.60' },
  { level: 20, condition: 'marketShare >= 0.70' },
  { level: 21, condition: 'totalRevenue >= 500000' },
  { level: 22, condition: 'strategyBlocks >= 10' },
  { level: 23, condition: 'totalRevenue >= 750000' },
  { level: 24, condition: 'marketShare >= 0.80' },
  { level: 25, condition: 'totalRevenue >= 1000000' },
];

// === Building Colors ===
export const BUILDING_COLORS: Record<string, string> = {
  factory:         '#4A90D9',
  warehouse:       '#6B7DB3',
  rdLab:           '#4AD9A5',
  marketingOffice: '#D94A8A',
  salesOffice:     '#E67E22',
  financeOffice:   '#D9B44A',
  corporateHQ:     '#8E44AD',
  park:            '#27AE60',
  cafe:            '#8B6914',
  arcade:          '#E74C3C',
  gym:             '#3498DB',
  restaurant:      '#D35400',
  spa:             '#9B59B6',
  skydiveCenter:   '#1ABC9C',
  observatory:     '#2C3E50',
  spaceLaunch:     '#F39C12',
  empty:           '#374151',
};
