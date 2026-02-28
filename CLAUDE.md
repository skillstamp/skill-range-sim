# Skill Range — Prototype Brief for Claude Code

## What This Is

A **playable 2D block prototype** of an idle business simulation game called Skill Range. No graphics — just colored rectangles, text, and simple animations. The goal is to feel the game loop, test the economy, and validate progression before investing in isometric art.

This will eventually become a Flutter mobile game with isometric graphics. But right now we need a **web-based prototype** (React + TypeScript) that we can play in a browser, iterate fast, and put on git.

## Tech Stack

- **React 18 + TypeScript**
- **Vite** for dev server and build
- **Tailwind CSS** for styling (utility classes only, no component library)
- **No other dependencies** — keep it lean
- **Single-page app** — no routing needed, use tabs/panels

## Project Structure

```
skill-range-prototype/
├── CLAUDE.md              (this file)
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── game/
│   │   ├── GameState.ts       # Core game state type + initial state factory
│   │   ├── GameEngine.ts      # Tick loop, all game logic
│   │   ├── EconomyEngine.ts   # Market share calc, revenue, costs
│   │   ├── CompetitorAI.ts    # Competitor behavior
│   │   ├── PrestigeSystem.ts  # Tier progression, prestige reset
│   │   ├── GridSystem.ts      # Zone definitions, unlock logic, tile management
│   │   ├── ProgressionSystem.ts # Feature unlock checks, level triggers, progressive disclosure
│   │   ├── types.ts           # All TypeScript interfaces/enums
│   │   ├── config.ts          # All tuning constants, tier configs, costs
│   │   └── tooltips.ts        # All tooltip content (layer 2 + layer 3), contextual triggers
│   ├── components/
│   │   ├── GameLayout.tsx     # Main layout with tab navigation
│   │   ├── CityView.tsx       # The "isometric" grid of colored blocks
│   │   ├── ProductPanel.tsx   # KBFs, price, competitor comparison
│   │   ├── RDPanel.tsx        # R&D lab interface
│   │   ├── MarketingPanel.tsx # Marketing channels, social media
│   │   ├── FinancePanel.tsx   # Cash, investments, debt, IPO
│   │   ├── ProductionPanel.tsx# Factory, warehouse, logistics
│   │   ├── SalesPanel.tsx     # Channels, biz dev deals
│   │   ├── StaffPanel.tsx     # Hiring, salaries, happiness
│   │   ├── ReportsPanel.tsx   # Unlockable market reports
│   │   ├── PrestigePanel.tsx  # Tier selection, prestige button
│   │   ├── HUD.tsx            # Top bar: cash, SB, market share, tier
│   │   ├── GameTooltip.tsx    # Reusable 3-layer tooltip component
│   │   └── UnlockToast.tsx    # "Feature unlocked" notification toast
│   └── hooks/
│       ├── useGameLoop.ts     # requestAnimationFrame game tick
│       └── useFeatureUnlock.ts # Checks FEATURE_UNLOCKS against playerLevel
```

## Visual Style

**NO GRAPHICS. This is a block prototype.** Everything is rectangles, borders, text, and color.

- Buildings on the city grid = colored rectangles with text labels ("Factory Lv3", "Warehouse", "R&D Lab", "Park")
- Pipes between buildings = dashed borders or simple lines connecting blocks
- Balls flowing through pipes = small colored dots that animate position using CSS transitions
- Progress bars = simple div-width animations
- Charts/graphs = simple bar charts made of divs (no charting library)
- Use a dark theme (bg-gray-900, text-gray-100) with colored accents per system

**Color coding for systems:**
- Production: blue (#4A90D9)
- Marketing: pink (#D94A8A)
- R&D: green (#4AD9A5)
- Finance: gold (#D9B44A)
- Sales: orange (#E67E22)
- Happiness: purple (#9B59B6)
- Strategy Blocks: bright cyan (#00E5FF)

## Core Game Loop

The game runs on a **tick system**. One tick = 1 second of real time. Everything happens per tick.

```
Each Tick:
  1. Production: If factory has raw materials + capacity → produce finished goods
  2. Sales: Based on market share × demand → sell finished goods → earn revenue
  3. Marketing: Active campaigns generate awareness → feeds into demand
  4. R&D: Active projects make progress → increment KBF points
  5. Finance: Interest accrues on debt. Returns accrue on investments. Salaries deducted.
  6. Competitors: AI competitors slowly adapt their KBFs and prices
  7. Market Share: Recalculate using multinomial logit model
  8. Happiness: Recalculate from buildings → affects productivity multiplier
  9. Strategy Blocks: Check milestone triggers, award if earned
  10. Check for prestige availability
```

## Game State

All mutable game state lives in a single object. This makes save/load trivial (JSON serialize).

```typescript
interface GameState {
  // Meta
  tick: number;
  currentTierId: number;
  playerLevel: number;             // derived from milestones, drives feature unlocks
  totalRevenue: number;            // cumulative, used for level triggers
  strategyBlocks: number;          // persists across prestige
  completedCourses: string[];      // persists across prestige
  unlockedTiers: number[];         // persists across prestige
  totalPrestiges: number;
  dismissedTooltips: string[];     // tooltip IDs the player has seen layer 3 for
  recentUnlocks: string[];         // feature IDs unlocked this session (for "new!" badges)

  // Cash & Finance
  cash: number;
  investments: Investment[];
  debts: Debt[];
  isPublic: boolean;               // post-IPO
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
  brandEquity: number;             // 0-100, permanent-ish within tier
  awareness: number;               // 0-100, decays without marketing

  // R&D
  rdProjects: RDProject[];
  rdTier: number;                  // 1-5

  // Sales
  salesChannels: SalesChannelState[];
  bizDevDeals: BizDevDeal[];
  
  // People
  staff: StaffMember[];
  happiness: number;               // 0-100
  productivityMultiplier: number;  // derived from happiness

  // Buildings (city grid)
  buildings: PlacedBuilding[];
  gridZones: GridZoneState[];
  gridTiles: GridTile[];
  camera: CameraState;
  zoneConnections: ZoneConnectionState[];

  // Reports
  unlockedReports: string[];

  // Market
  marketShare: number;             // 0-1
  demandPerTick: number;           // calculated
  
  // Milestones (track what's been earned)
  earnedMilestones: string[];
}
```

## Type Definitions

```typescript
interface Product {
  name: string;
  price: number;
  affordability: number;           // 1-100 (higher = cheaper to produce)
  serviceLevel: number;            // 1-100
  kbfs: number[];                  // 5 values, each 1-100 [comfort, quality, innovation, design, sustainability]
  costToProduce: number;           // derived from affordability + tier multiplier
}

interface Competitor {
  id: string;
  name: string;
  archetype: "price_leader" | "premium" | "niche" | "balanced" | "aggressive";
  price: number;
  kbfs: number[];
  marketShare: number;
  adaptRate: number;               // 0.01-0.1, how fast they chase your best KBFs
}

interface Factory {
  tier: number;                    // 1-6
  productionLines: number;
  capacityPerTick: number;
  activeLines: number;             // how many currently running
}

interface Warehouse {
  tier: number;
  totalCapacity: number;
  rawMaterials: number;
  finishedGoods: number;
}

interface Logistics {
  loaderTier: number;              // 1=manual, 2=forklift, 3=automated
  truckTier: number;               // 1=van, 2=box, 3=semi
  fleetSize: number;
  shipmentCapacity: number;        // derived
  costPerUnit: number;             // derived
}

interface Investment {
  type: "checking" | "cd5" | "cd10" | "cd30" | "bonds" | "stocks" | "realEstate";
  principal: number;
  returnRate: number;              // per tick (already converted from annual)
  lockupTicks: number;
  ticksRemaining: number;
}

interface Debt {
  type: "revolver" | "termShort" | "termLong" | "bondIssuance" | "equity";
  principal: number;
  balance: number;
  interestRatePerTick: number;
  termTicks: number;
  ticksRemaining: number;
}

interface MarketingChannelState {
  channel: "wordOfMouth" | "socialMedia" | "flyers" | "onlineAds" | "tvAds" | "influencer" | "contentMarketing" | "adAgency" | "brandCampaign";
  unlocked: boolean;
  active: boolean;
  budget: number;                  // cash per tick
  efficiency: number;              // awareness generated per cash spent
  level: number;                   // upgradeable
}

interface SocialMediaState {
  followers: number;
  engagementRate: number;          // 0-1
  postsToday: number;
  autoPosting: boolean;            // has social media manager
}

interface RDProject {
  targetKbfIndex: number;          // 0-4
  progress: number;                // 0-100 toward next point
  speed: number;                   // progress per tick
}

interface SalesChannelState {
  channel: "direct" | "localRetail" | "regional" | "national" | "export" | "enterprise" | "franchise";
  unlocked: boolean;
  active: boolean;
  conversionRate: number;          // 0-1
  marginMultiplier: number;        // 1.0 = full, 0.7 = 30% cut
  volumeCapacity: number;
}

interface BizDevDeal {
  id: string;
  name: string;
  description: string;
  stage: "available" | "pitching" | "negotiating" | "active" | "expired";
  progressTicks: number;
  ticksToClose: number;
  requirements: { kbfIndex?: number; kbfMin?: number; minMarketShare?: number };
  rewards: { volumeBonus?: number; costReduction?: number; brandBoost?: number };
}

interface StaffMember {
  id: string;
  name: string;
  role: string;
  department: "production" | "marketing" | "finance" | "sales" | "rnd" | "general";
  level: number;                   // 1-5
  salary: number;                  // per tick
  effect: string;                  // human-readable description
}

interface PlacedBuilding {
  id: string;
  type: "factory" | "warehouse" | "rdLab" | "marketingOffice" | "salesOffice" | "financeOffice" | "park" | "arcade" | "gym" | "cafe" | "skydiveCenter" | "empty";
  gridX: number;
  gridY: number;
  zoneId: string;
  tier: number;
  label: string;
  color: string;
  happinessBonus: number;
}

interface GridZoneState {
  zoneId: string;
  unlocked: boolean;
  unlockedAtTick: number | null;
}

interface GridTile {
  gridX: number;
  gridY: number;
  zoneId: string;
  slotType: "any" | "factory" | "warehouse" | "happiness" | "office" | "road" | "decoration";
  building: PlacedBuilding | null;
}

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

interface ZoneConnectionState {
  fromZone: string;
  toZone: string;
  fromTile: { x: number; y: number };
  toTile: { x: number; y: number };
  active: boolean;
}

type StaffRole = 
  // Production
  | "lineWorker" | "foreman" | "plantManager" | "vpOps" | "coo"
  // Marketing  
  | "socialMediaMgr" | "marketingCoord" | "brandManager" | "cmo"
  // Finance
  | "bookkeeper" | "accountant" | "financialAnalyst" | "cfo" | "treasurer"
  // Sales
  | "salesRep" | "accountMgr" | "bizDevMgr" | "vpSales" | "cro"
  // R&D
  | "researcher" | "srResearcher" | "labDirector" | "cto"
  // General
  | "officeManager" | "hrDirector" | "ceo";
```

## Economy Engine — Market Share Calculation

This is the strategic heart of the game. Use a **multinomial logit model** (same as the Wharton marketing sim).

```typescript
// Customer segments with different preferences
const SEGMENTS = [
  { name: "Budget",    pct: 0.35, priceWeight: -0.08, kbfWeights: [0.02, 0.02, 0.01, 0.01, 0.01] },
  { name: "Premium",   pct: 0.25, priceWeight: -0.02, kbfWeights: [0.04, 0.06, 0.03, 0.05, 0.02] },
  { name: "Green",     pct: 0.15, priceWeight: -0.03, kbfWeights: [0.01, 0.03, 0.02, 0.02, 0.08] },
  { name: "Adopters",  pct: 0.15, priceWeight: -0.03, kbfWeights: [0.02, 0.03, 0.07, 0.04, 0.02] },
  { name: "Mainstream",pct: 0.10, priceWeight: -0.05, kbfWeights: [0.04, 0.04, 0.02, 0.03, 0.01] },
];

function calculateUtility(price: number, kbfs: number[], segment: Segment): number {
  let u = segment.priceWeight * price;
  for (let i = 0; i < 5; i++) {
    u += segment.kbfWeights[i] * kbfs[i];
  }
  return u;
}

function calculateMarketShares(player: Product, competitors: Competitor[]): number {
  // For each segment, calculate share using logit
  // Then weight by segment size
  let playerShare = 0;
  
  for (const seg of SEGMENTS) {
    const playerUtil = calculateUtility(player.price, player.kbfs, seg);
    const allUtils = [playerUtil, ...competitors.map(c => calculateUtility(c.price, c.kbfs, seg))];
    const expUtils = allUtils.map(u => Math.exp(u));
    const sumExp = expUtils.reduce((a, b) => a + b, 0);
    const segShare = expUtils[0] / sumExp;
    playerShare += segShare * seg.pct;
  }
  
  return playerShare;
}
```

**Market share × awareness × total market size = demand per tick.**

Awareness is 0–100 and decays by 0.5/tick without marketing. So marketing is required to maintain demand even if your product is superior.

## Competitor AI

Competitors slowly adapt toward the player's strengths:

```typescript
function updateCompetitor(c: Competitor, playerKbfs: number[], dt: number) {
  for (let i = 0; i < 5; i++) {
    if (playerKbfs[i] > c.kbfs[i]) {
      // Slowly chase the player's best attributes
      c.kbfs[i] += c.adaptRate * (playerKbfs[i] - c.kbfs[i]) * dt;
    }
  }
  // Price competition: slowly undercut if losing share
  if (c.marketShare < 0.15) {
    c.price *= 0.999; // small price drops when desperate
  }
}
```

## Tier Configuration

```typescript
const TIER_CONFIGS = [
  {
    id: 0,
    name: "Headphones",
    productName: "Basic Headphones",
    costMultiplier: 1,
    competitorCount: 2,
    marketSize: 10000,        // units purchasable per tick at 100% share + 100% awareness
    kbfCeiling: 60,
    ipoAvailable: false,
    maxFactoryTier: 3,
    sbToEnter: 0,
    sbEarnable: 25,
    startingCash: 1000,
    baseCostToProduce: 10,
    basePrice: 25,
    startingKbfs: [20, 20, 20, 20, 20],
    competitors: [
      { name: "SoundBasic", archetype: "price_leader", price: 18, kbfs: [25, 20, 15, 15, 10], adaptRate: 0.02 },
      { name: "AudioLux", archetype: "premium", price: 35, kbfs: [30, 35, 25, 30, 15], adaptRate: 0.01 },
    ],
  },
  {
    id: 1,
    name: "Fitness Wearables",
    productName: "Fitness Band",
    costMultiplier: 2.5,
    competitorCount: 3,
    marketSize: 25000,
    kbfCeiling: 70,
    ipoAvailable: false,
    maxFactoryTier: 4,
    sbToEnter: 10,
    sbEarnable: 40,
    startingCash: 2000,
    baseCostToProduce: 25,
    basePrice: 60,
    startingKbfs: [20, 20, 20, 20, 20],
    competitors: [
      { name: "FitCheap", archetype: "price_leader", price: 40, kbfs: [30, 25, 20, 15, 10], adaptRate: 0.03 },
      { name: "VitalPro", archetype: "premium", price: 80, kbfs: [35, 40, 35, 30, 20], adaptRate: 0.02 },
      { name: "GreenFit", archetype: "niche", price: 55, kbfs: [20, 30, 25, 25, 45], adaptRate: 0.02 },
    ],
  },
  {
    id: 2,
    name: "Smart Home",
    productName: "Smart Hub",
    costMultiplier: 5,
    competitorCount: 4,
    marketSize: 50000,
    kbfCeiling: 80,
    ipoAvailable: false,
    maxFactoryTier: 4,
    sbToEnter: 25,
    sbEarnable: 55,
    startingCash: 5000,
    baseCostToProduce: 50,
    basePrice: 120,
    startingKbfs: [20, 20, 20, 20, 20],
    competitors: [
      { name: "HomeBudget", archetype: "price_leader", price: 80, kbfs: [25, 20, 30, 15, 10], adaptRate: 0.03 },
      { name: "LuxLiving", archetype: "premium", price: 160, kbfs: [40, 45, 35, 40, 20], adaptRate: 0.02 },
      { name: "EcoHome", archetype: "niche", price: 110, kbfs: [25, 35, 30, 30, 50], adaptRate: 0.02 },
      { name: "TechRush", archetype: "aggressive", price: 100, kbfs: [20, 25, 50, 35, 15], adaptRate: 0.04 },
    ],
  },
  {
    id: 3,
    name: "Medical Devices",
    productName: "Diagnostic Scanner",
    costMultiplier: 25,
    competitorCount: 5,
    marketSize: 200000,
    kbfCeiling: 95,
    ipoAvailable: true,
    maxFactoryTier: 6,
    sbToEnter: 100,
    sbEarnable: 120,
    startingCash: 20000,
    baseCostToProduce: 500,
    basePrice: 1200,
    startingKbfs: [15, 15, 15, 15, 15],
    competitors: [
      { name: "MedValue", archetype: "price_leader", price: 900, kbfs: [30, 35, 25, 20, 15], adaptRate: 0.02 },
      { name: "PrecisionMed", archetype: "premium", price: 1800, kbfs: [45, 55, 45, 35, 25], adaptRate: 0.015 },
      { name: "GreenHealth", archetype: "niche", price: 1100, kbfs: [30, 40, 30, 25, 55], adaptRate: 0.02 },
      { name: "MedTech+", archetype: "aggressive", price: 1000, kbfs: [25, 35, 50, 30, 20], adaptRate: 0.03 },
      { name: "ReliaMed", archetype: "balanced", price: 1300, kbfs: [40, 45, 35, 35, 30], adaptRate: 0.02 },
    ],
  },
  {
    id: 4,
    name: "Electric Vehicles",
    productName: "City EV",
    costMultiplier: 100,
    competitorCount: 6,
    marketSize: 1000000,
    kbfCeiling: 100,
    ipoAvailable: true,
    maxFactoryTier: 6,
    sbToEnter: 150,
    sbEarnable: 200,
    startingCash: 100000,
    baseCostToProduce: 5000,
    basePrice: 12000,
    startingKbfs: [10, 10, 10, 10, 10],
    competitors: [
      { name: "BudgetEV", archetype: "price_leader", price: 8000, kbfs: [25, 20, 20, 15, 20], adaptRate: 0.02 },
      { name: "LuxDrive", archetype: "premium", price: 25000, kbfs: [50, 55, 45, 55, 35], adaptRate: 0.015 },
      { name: "GreenWheels", archetype: "niche", price: 11000, kbfs: [30, 35, 30, 25, 60], adaptRate: 0.02 },
      { name: "VoltRacer", archetype: "aggressive", price: 10000, kbfs: [25, 30, 55, 40, 25], adaptRate: 0.03 },
      { name: "AutoBalance", archetype: "balanced", price: 13000, kbfs: [40, 40, 35, 40, 35], adaptRate: 0.02 },
      { name: "MassMotion", archetype: "price_leader", price: 7500, kbfs: [20, 25, 15, 10, 15], adaptRate: 0.025 },
    ],
  },
];
```

## Cost Curves (The IPO Wall)

Upgrades get exponentially expensive. Late-tier upgrades require IPO-scale capital.

```typescript
// KBF improvement cost (per point)
function kbfUpgradeCost(currentValue: number, tierMultiplier: number): number {
  return Math.round(10 * tierMultiplier * Math.pow(1.12, currentValue));
}

// At tier 1 (mult=1):  KBF 20→21 = ~96,  KBF 50→51 = ~2,890
// At tier 3 (mult=25): KBF 20→21 = ~2,400, KBF 80→81 = ~1,450,000 (needs IPO)
// At tier 4 (mult=100): KBF 20→21 = ~9,600, KBF 90→91 = ~18,000,000 (massive IPO)

// Affordability improvement cost
function affordabilityUpgradeCost(currentValue: number, tierMultiplier: number): number {
  return Math.round(15 * tierMultiplier * Math.pow(1.15, currentValue));
}

// Factory upgrade cost
const FACTORY_COSTS = [0, 500, 2000, 10000, 100000, 1000000, 10000000];
// Multiply by tier costMultiplier

// Warehouse upgrade cost  
const WAREHOUSE_COSTS = [0, 300, 1500, 8000, 50000, 500000, 5000000];

// Staff salary (per tick)
const STAFF_SALARIES = {
  lineWorker: 1, foreman: 3, plantManager: 8, vpOps: 20, coo: 50,
  socialMediaMgr: 2, marketingCoord: 5, brandManager: 12, cmo: 40,
  bookkeeper: 2, accountant: 5, financialAnalyst: 12, cfo: 40, treasurer: 25,
  salesRep: 2, accountMgr: 5, bizDevMgr: 10, vpSales: 25, cro: 45,
  researcher: 3, srResearcher: 8, labDirector: 15, cto: 45,
  officeManager: 3, hrDirector: 10, ceo: 60,
};
// Multiply by tier costMultiplier
```

## Production & Warehouse Mechanics

```
Raw Materials → [Factory] → Finished Goods → [Logistics] → Sales

Warehouse constraint:
  rawMaterials + finishedGoods <= totalCapacity
  
  If raw materials full → can't buy inputs → production starves
  If finished goods full → can't produce → lines idle
  Player must manage the balance
  
Buy Inputs: costs cash, fills raw materials
Produce: consumes raw materials, creates finished goods (if space available)
Sell: demand removes finished goods, generates revenue
```

```typescript
function tickProduction(state: GameState) {
  const canProduce = Math.min(
    state.factory.activeLines * state.factory.capacityPerTick,
    state.warehouse.rawMaterials,
    state.warehouse.totalCapacity - state.warehouse.finishedGoods  // room for output
  );
  
  state.warehouse.rawMaterials -= canProduce;
  state.warehouse.finishedGoods += canProduce;
}

function tickSales(state: GameState) {
  const demand = state.marketShare * state.awareness / 100 * tierConfig.marketSize / 100;
  const sold = Math.min(demand, state.warehouse.finishedGoods, state.logistics.shipmentCapacity);
  
  state.warehouse.finishedGoods -= sold;
  const revenue = sold * state.product.price;
  const cogs = sold * state.product.costToProduce;
  state.cash += (revenue - cogs);
}
```

## Marketing Mechanics

```typescript
const MARKETING_CHANNELS = [
  { id: "wordOfMouth",      name: "Word of Mouth",    costPerTick: 0,    baseEfficiency: 0.1,  unlockLevel: 0 },
  { id: "socialMedia",      name: "Social Media",     costPerTick: 0,    baseEfficiency: 0.3,  unlockLevel: 0 },  // free but needs engagement
  { id: "flyers",           name: "Local Flyers",     costPerTick: 5,    baseEfficiency: 0.5,  unlockLevel: 3 },
  { id: "onlineAds",        name: "Online Ads (PPC)", costPerTick: 20,   baseEfficiency: 1.0,  unlockLevel: 5 },
  { id: "tvAds",            name: "TV Ads",           costPerTick: 100,  baseEfficiency: 2.5,  unlockLevel: 8 },
  { id: "influencer",       name: "Influencers",      costPerTick: 50,   baseEfficiency: 2.0,  unlockLevel: 10 },
  { id: "contentMarketing", name: "Content Marketing", costPerTick: 15,  baseEfficiency: 1.5,  unlockLevel: 12 },
  { id: "adAgency",         name: "Ad Agency",        costPerTick: 200,  baseEfficiency: 5.0,  unlockLevel: 15 },
  { id: "brandCampaign",    name: "Brand Campaign",   costPerTick: 500,  baseEfficiency: 8.0,  unlockLevel: 20 },
];
// costPerTick multiplied by tier costMultiplier

// Awareness per tick = sum of (channel.efficiency * channel.level) for active channels
// Awareness decays by 0.5 per tick
// Awareness capped at 100
```

## Finance Mechanics

```typescript
// Investment options
const INVESTMENTS = [
  { type: "checking",   name: "Checking Account", returnPerTick: 0.0001,  lockupTicks: 0,    unlockLevel: 0 },
  { type: "cd5",        name: "5-Day CD",         returnPerTick: 0.0006,  lockupTicks: 300,  unlockLevel: 3 },   // 300 ticks ≈ 5 min
  { type: "cd10",       name: "10-Day CD",        returnPerTick: 0.001,   lockupTicks: 600,  unlockLevel: 5 },
  { type: "cd30",       name: "30-Day CD",        returnPerTick: 0.0015,  lockupTicks: 1800, unlockLevel: 8 },
  { type: "bonds",      name: "Corporate Bonds",  returnPerTick: 0.001,   lockupTicks: 1800, unlockLevel: 12 },  // with risk
  { type: "stocks",     name: "Stock Index",       returnPerTick: 0.0015,  lockupTicks: 0,    unlockLevel: 15 },  // with volatility
  { type: "realEstate", name: "Real Estate",       returnPerTick: 0.002,   lockupTicks: 5400, unlockLevel: 18 },
];

// Debt options
const DEBT_OPTIONS = [
  { type: "revolver",    name: "Credit Line",     interestPerTick: 0.0003, maxAmount: 5000,    termTicks: 0,    unlockLevel: 0 },  // revolving
  { type: "termShort",   name: "Short-Term Loan", interestPerTick: 0.0002, maxAmount: 25000,   termTicks: 1800, unlockLevel: 5 },
  { type: "termLong",    name: "Long-Term Loan",  interestPerTick: 0.00015,maxAmount: 100000,  termTicks: 5400, unlockLevel: 10 },
  { type: "bondIssuance",name: "Issue Bonds",     interestPerTick: 0.0001, maxAmount: 1000000, termTicks: 10800,unlockLevel: 18 },
  { type: "equity",      name: "IPO / Equity",    interestPerTick: 0,      maxAmount: 10000000,termTicks: 0,    unlockLevel: 25 },  // dilution instead
];
// maxAmount multiplied by tier costMultiplier

// IPO mechanics
function doIPO(state: GameState, sharesOffered: number, pricePerShare: number) {
  state.cash += sharesOffered * pricePerShare;
  state.sharesOutstanding = sharesOffered;
  state.sharePrice = pricePerShare;
  state.isPublic = true;
  // Share price = net income per tick * PE multiple
  // PE multiple = 10 + (growthRate * 50) + (brandEquity / 10)
}
```

## Happiness Buildings

```typescript
const HAPPINESS_BUILDINGS = [
  { type: "park",          name: "Park",           happiness: 5,  cost: 200,    category: "nature",        unlockLevel: 0 },
  { type: "cafe",          name: "Café",           happiness: 6,  cost: 400,    category: "food",          unlockLevel: 3 },
  { type: "arcade",        name: "Arcade",         happiness: 8,  cost: 600,    category: "entertainment", unlockLevel: 4 },
  { type: "gym",           name: "Gym",            happiness: 10, cost: 1000,   category: "fitness",       unlockLevel: 8 },
  { type: "restaurant",    name: "Restaurant",     happiness: 12, cost: 2000,   category: "food",          unlockLevel: 12 },
  { type: "spa",           name: "Spa",            happiness: 15, cost: 5000,   category: "luxury",        unlockLevel: 18 },
  { type: "skydiveCenter", name: "Skydive Center", happiness: 22, cost: 20000,  category: "vanity",        unlockLevel: 24 },
  { type: "observatory",   name: "Observatory",    happiness: 25, cost: 50000,  category: "vanity",        unlockLevel: 28 },
  { type: "spaceLaunch",   name: "Launch Pad",     happiness: 35, cost: 200000, category: "vanity",        unlockLevel: 30 },
];
// Costs multiplied by tier costMultiplier

// Diminishing returns by category
// 1st in category: 100% happiness, 2nd: 70%, 3rd: 40%, 4th+: 20%
```

## Strategy Blocks — Earning

```typescript
const SB_MILESTONES = [
  { id: "share_25",    condition: "marketShare >= 0.25",  reward: 3,  once: true },
  { id: "share_50",    condition: "marketShare >= 0.50",  reward: 6,  once: true },
  { id: "share_75",    condition: "marketShare >= 0.75",  reward: 12, once: true },
  { id: "share_90",    condition: "marketShare >= 0.90",  reward: 20, once: true },
  { id: "first_ipo",   condition: "isPublic === true",    reward: 15, once: true },
  { id: "revenue_1k",  condition: "revenueTotal >= 1000", reward: 2,  once: true },
  { id: "revenue_10k", condition: "revenueTotal >= 10000",reward: 3,  once: true },
  { id: "revenue_100k",condition: "revenueTotal >= 100000",reward: 5, once: true },
  // R&D breakthroughs: 5% chance per R&D tick to earn 1-3 SB
];
```

## Prestige Mechanics

```typescript
function canPrestige(state: GameState): boolean {
  // Can prestige once you've earned at least 50% of the tier's earnable SB
  // OR reached 75% market share
  return state.earnedMilestones.length >= 3 || state.marketShare >= 0.75;
}

function prestige(state: GameState, nextTierId: number): GameState {
  const tierCost = TIER_CONFIGS[nextTierId].sbToEnter;
  if (state.strategyBlocks < tierCost) return state; // can't afford
  
  return {
    ...createInitialState(nextTierId),
    strategyBlocks: state.strategyBlocks - tierCost,  // KEEP minus cost
    completedCourses: state.completedCourses,          // KEEP
    unlockedTiers: [...state.unlockedTiers, nextTierId], // KEEP
    totalPrestiges: state.totalPrestiges + 1,
  };
}
```

## City Grid — Expandable Map with Zones

The city is a **scrollable/pannable grid** that starts small and expands as the player unlocks new zones. This is critical for progression — players start on a tight 4×4 core zone and unlock outward, gaining more building slots for factories, warehouses, and happiness buildings.

### Grid Architecture

The full grid is **16×12 tiles** but most of it is locked at start. The grid is divided into **zones** — each zone is a rectangular region with its own build slots and pipe connections.

```typescript
interface GridZone {
  id: string;
  name: string;
  gridX: number;          // top-left corner on the master grid
  gridY: number;
  width: number;          // zone size in tiles
  height: number;
  unlocked: boolean;
  unlockCost: number;     // cash to unlock
  unlockSBCost: number;   // strategy blocks to unlock (0 for early zones)
  unlockLevel: number;    // minimum player level
  buildSlots: number;     // how many tiles can have buildings
  description: string;
}

const GRID_ZONES = [
  {
    id: "core",
    name: "Startup Campus",
    gridX: 4, gridY: 4, width: 4, height: 4,
    unlocked: true,         // always available
    unlockCost: 0, unlockSBCost: 0, unlockLevel: 0,
    buildSlots: 10,         // 16 tiles, 10 buildable (rest are roads/decoration)
    description: "Your starting campus. Factory, warehouse, and a few slots for growth."
  },
  {
    id: "north",
    name: "Industrial District",
    gridX: 4, gridY: 0, width: 4, height: 4,
    unlocked: false,
    unlockCost: 5000, unlockSBCost: 0, unlockLevel: 5,
    buildSlots: 8,
    description: "Room for bigger factories and a second warehouse."
  },
  {
    id: "east",
    name: "Commerce Park",
    gridX: 8, gridY: 4, width: 4, height: 4,
    unlocked: false,
    unlockCost: 8000, unlockSBCost: 0, unlockLevel: 8,
    buildSlots: 8,
    description: "Sales offices, marketing HQ, and retail space."
  },
  {
    id: "south",
    name: "Innovation Quarter",
    gridX: 4, gridY: 8, width: 4, height: 4,
    unlocked: false,
    unlockCost: 15000, unlockSBCost: 5, unlockLevel: 12,
    buildSlots: 8,
    description: "R&D labs, tech campus, and space for advanced research."
  },
  {
    id: "west",
    name: "Lifestyle Village",
    gridX: 0, gridY: 4, width: 4, height: 4,
    unlocked: false,
    unlockCost: 10000, unlockSBCost: 3, unlockLevel: 10,
    buildSlots: 10,
    description: "Parks, gyms, cafés — all the happiness buildings your people need."
  },
  {
    id: "northeast",
    name: "Logistics Hub",
    gridX: 8, gridY: 0, width: 4, height: 4,
    unlocked: false,
    unlockCost: 30000, unlockSBCost: 8, unlockLevel: 16,
    buildSlots: 6,
    description: "Truck depots, distribution center, shipping routes."
  },
  {
    id: "southeast",
    name: "Financial District",
    gridX: 8, gridY: 8, width: 4, height: 4,
    unlocked: false,
    unlockCost: 50000, unlockSBCost: 10, unlockLevel: 20,
    buildSlots: 6,
    description: "Stock exchange, bank HQ. Required for IPO."
  },
  {
    id: "northwest",
    name: "Vanity Heights",
    gridX: 0, gridY: 0, width: 4, height: 4,
    unlocked: false,
    unlockCost: 100000, unlockSBCost: 20, unlockLevel: 25,
    buildSlots: 8,
    description: "Skydive center, observatory, launch pad. Pure flex."
  },
  {
    id: "southwest",
    name: "Executive Retreat",
    gridX: 0, gridY: 8, width: 4, height: 4,
    unlocked: false,
    unlockCost: 75000, unlockSBCost: 15, unlockLevel: 22,
    buildSlots: 6,
    description: "Spa, rooftop bar, executive perks. Maximum happiness."
  },
];
// Zone costs multiplied by tier costMultiplier
```

### Full Grid Layout (16×12)

```
┌──────────────┬──────────────┬──────────────┬──────────────┐
│              │              │              │              │
│   🔒 Vanity  │   🔒 Indust- │   🔒 Indust- │  🔒 Logistics│
│   Heights    │   rial Dist. │   rial Dist. │     Hub      │
│              │              │              │              │
├──────────────┼──────────────┼──────────────┼──────────────┤
│              │              │              │              │
│  🔒 Lifestyle│   ✅ STARTUP │   ✅ STARTUP │  🔒 Commerce │
│   Village    │    CAMPUS    │    CAMPUS    │    Park      │
│              │    (core)    │    (core)    │              │
├──────────────┼──────────────┼──────────────┼──────────────┤
│              │              │              │              │
│  🔒 Executive│  🔒 Innovat- │  🔒 Innovat- │ 🔒 Financial │
│   Retreat    │  ion Quarter │  ion Quarter │   District   │
│              │              │              │              │
└──────────────┴──────────────┴──────────────┴──────────────┘
```

Player starts in the center. Expands outward. Each zone they unlock = new building slots + new pipe connections to existing zones + feeling of growing empire.

### Scrolling / Pan / Zoom (Prototype)

The city grid is larger than the viewport. Implement scrolling:

```typescript
// React prototype: use CSS transform + drag handlers
// The city container is a large div (e.g., 1600px × 1200px for 16×12 grid at 100px/tile)
// Viewport clips to screen size
// Click-drag to pan, scroll-wheel to zoom

interface CameraState {
  x: number;       // pan offset X
  y: number;       // pan offset Y
  zoom: number;    // 0.5 to 2.0
}

// Start camera centered on the core zone
const initialCamera: CameraState = {
  x: -400,   // offset to center the 4×4 core in viewport
  y: -400,
  zoom: 1.0,
};
```

For the prototype, implement pan with mouse drag and zoom with scroll wheel. Mobile pinch-zoom is not needed for the web prototype.

### Locked Zone Display

Locked zones render as a **dimmed overlay** with the zone name and unlock cost visible. Clicking a locked zone shows an unlock confirmation modal:

```
┌─────────────────────────────────────┐
│                                     │
│   🔒 Industrial District            │
│                                     │
│   Unlock for $5,000?                │
│   +8 building slots                 │
│   Room for bigger factories         │
│                                     │
│      [Unlock]      [Not Yet]        │
│                                     │
└─────────────────────────────────────┘
```

If the player doesn't meet the level requirement, show it greyed out: "Requires Level 5"
If they can't afford it, show cost in red.

### Building Placement

- Clicking an empty tile **within an unlocked zone** shows a build menu (filtered by what's unlocked/affordable)
- Clicking a building tile opens its management panel
- Functional buildings (Factory, Warehouse, etc.) are placed automatically when first purchased, OR player can place manually
- Happiness buildings are always player-placed
- Some zones have **pre-designated slots** for specific building types (e.g., the Industrial District has 2 factory-only slots and 1 warehouse-only slot). Other slots are flexible.

```typescript
interface GridTile {
  gridX: number;
  gridY: number;
  zoneId: string;
  slotType: "any" | "factory" | "warehouse" | "happiness" | "office" | "road" | "decoration";
  building: PlacedBuilding | null;
}
```

### Pipe Connections Between Zones

When a new zone is unlocked, pre-defined pipe connections appear linking it to adjacent zones. In the prototype, these are simple dashed lines between zone border tiles:

```typescript
interface ZoneConnection {
  fromZone: string;
  toZone: string;
  fromTile: { x: number; y: number };  // border tile in source zone
  toTile: { x: number; y: number };    // border tile in target zone
  active: boolean;                      // lights up when both zones have relevant buildings
}

const ZONE_CONNECTIONS = [
  { fromZone: "core", toZone: "north", fromTile: {x:5, y:4}, toTile: {x:5, y:3}, active: false },
  { fromZone: "core", toZone: "east",  fromTile: {x:7, y:5}, toTile: {x:8, y:5}, active: false },
  { fromZone: "core", toZone: "south", fromTile: {x:5, y:7}, toTile: {x:5, y:8}, active: false },
  { fromZone: "core", toZone: "west",  fromTile: {x:4, y:5}, toTile: {x:3, y:5}, active: false },
  // Diagonal zones connect through their adjacent cardinal zones
  { fromZone: "north", toZone: "northeast", fromTile: {x:7, y:1}, toTile: {x:8, y:1}, active: false },
  { fromZone: "east", toZone: "southeast",  fromTile: {x:9, y:7}, toTile: {x:9, y:8}, active: false },
  // etc.
];
```

When active (both zones have connected buildings), animate small colored dots moving along the dashed lines — same as intra-zone pipes but between zones. CSS animation, simple translate.

### Zone Unlocks in GameState

Add to the main GameState:

```typescript
// Add to GameState interface
  gridZones: GridZoneState[];    // which zones are unlocked
  gridTiles: GridTile[];         // full 16×12 tile array
  camera: CameraState;           // current pan/zoom
  zoneConnections: ZoneConnection[];

interface GridZoneState {
  zoneId: string;
  unlocked: boolean;
  unlockedAtTick: number | null;
}
```

### Zone Unlock Logic

```typescript
function canUnlockZone(state: GameState, zone: GridZone): { canUnlock: boolean; reason?: string } {
  if (zone.unlocked) return { canUnlock: false, reason: "Already unlocked" };
  
  const tierMult = TIER_CONFIGS[state.currentTierId].costMultiplier;
  const cashCost = zone.unlockCost * tierMult;
  const sbCost = zone.unlockSBCost;
  
  if (state.level < zone.unlockLevel) {
    return { canUnlock: false, reason: `Requires Level ${zone.unlockLevel}` };
  }
  if (state.cash < cashCost) {
    return { canUnlock: false, reason: `Need $${cashCost.toLocaleString()}` };
  }
  if (state.strategyBlocks < sbCost) {
    return { canUnlock: false, reason: `Need ${sbCost} Strategy Blocks` };
  }
  
  // Must have at least one adjacent zone unlocked (connected expansion)
  const adjacentUnlocked = ZONE_CONNECTIONS.some(
    c => (c.fromZone === zone.id || c.toZone === zone.id) &&
         state.gridZones.find(z => z.zoneId === (c.fromZone === zone.id ? c.toZone : c.fromZone))?.unlocked
  );
  if (!adjacentUnlocked) {
    return { canUnlock: false, reason: "Must connect to an unlocked zone" };
  }
  
  return { canUnlock: true };
}

function unlockZone(state: GameState, zoneId: string): GameState {
  const zone = GRID_ZONES.find(z => z.id === zoneId)!;
  const tierMult = TIER_CONFIGS[state.currentTierId].costMultiplier;
  
  return {
    ...state,
    cash: state.cash - (zone.unlockCost * tierMult),
    strategyBlocks: state.strategyBlocks - zone.unlockSBCost,
    gridZones: state.gridZones.map(z =>
      z.zoneId === zoneId ? { ...z, unlocked: true, unlockedAtTick: state.tick } : z
    ),
  };
}
```

### Prestige Reset for Grid

When the player prestiges to a new product tier, the grid resets:
- All zones re-lock except the core
- All buildings removed
- Camera resets to center
- Zone unlock costs are multiplied by the new tier's costMultiplier (so expanding is proportionally harder in later tiers)

## UI Layout

```
┌──────────────────────────────────────────────────────┐
│  HUD: [💰 $12,450] [🔷 SB: 7] [📊 Share: 34%]      │
│        [🏭 Tier: Headphones] [⏱ Tick: 1,247]        │
├──────────┬───────────────────────────────────────────┤
│          │                                           │
│  City    │  Detail Panel                             │
│  Grid    │  (changes based on what's selected)       │
│          │                                           │
│  16×12   │  Shows: Product / R&D / Marketing /       │
│  scroll- │  Finance / Production / Sales / Staff /   │
│  able    │  Reports / Prestige / Zone Unlock         │
│  pan+zoom│                                           │
├──────────┴───────────────────────────────────────────┤
│  Tab Bar: [Product] [R&D] [Mktg] [Finance] [Prod]   │
│           [Sales] [Staff] [Reports] [Prestige]       │
└──────────────────────────────────────────────────────┘
```

The city grid panel supports click-drag to pan and scroll-wheel to zoom. Locked zones are visible but dimmed. Clicking a locked zone opens the unlock modal in the detail panel.

On mobile-width, stack vertically: HUD on top, then tabs, then panel, then city grid at bottom (scrollable).

## Key Interaction Patterns

### Buy Raw Materials
Click "Buy Inputs" button on Production panel. Costs cash. Fills warehouse raw materials. Amount limited by warehouse space and cash.

### Produce
Automatic each tick if factory has raw materials and warehouse has room for finished goods. Speed depends on factory tier + production lines + staff + productivity multiplier.

### Set Price
Slider on Product panel. Higher price = more revenue per unit but less demand (via logit model). Player finds the sweet spot.

### Upgrade KBF
On R&D panel, click a KBF to start improving it. Shows cost for next point. Progress bar fills over ticks. Cost escalates exponentially.

### Hire Staff
Staff panel shows available roles (filtered by what's unlocked). Click to hire. Salary deducted per tick. Shows effect description.

### Take Debt / Invest
Finance panel shows available instruments. Click to open amount input. For investments, cash goes in, returns over time. For debt, cash comes in, interest deducted per tick.

### Activate Marketing
Marketing panel shows channels. Toggle on/off. Set budget for paid channels. See awareness trend.

### Place Buildings
Click empty city tile → build menu appears → select building → placed. Happiness buildings cost cash and optionally Strategy Blocks for vanity tier.

### Prestige
Prestige panel shows current tier, Strategy Blocks earned, and available next tiers. Big "Prestige" button with confirmation. Shows what you keep and what resets.

## Save/Load

Auto-save GameState to localStorage every 30 seconds. Load on startup. Provide "Export Save" (JSON download) and "Import Save" buttons for backup.

## Progressive Disclosure — Feature Unlocking

Complexity is introduced gradually. A new player sees a minimal UI. Systems unlock based on game progression (tick count, cash thresholds, tier, milestones). The player should never see 12 tabs on their first session.

### Unlock Schedule

The game tracks a `playerLevel` derived from cumulative milestones. Features unlock at specific levels:

```typescript
const FEATURE_UNLOCKS = {
  // === FIRST 60 SECONDS (Level 0) — Just the core idle loop ===
  production:       { level: 0,  label: "Production" },        // Buy inputs, produce, sell — the game
  pricing:          { level: 0,  label: "Set Price" },          // Price slider on product panel

  // === 60–180 SECONDS (Level 1–3) — Start seeing the market ===
  marketShare:      { level: 1,  label: "Market Share" },       // Competitors become visible
  wordOfMouth:      { level: 1,  label: "Word of Mouth" },      // First free marketing channel
  socialMedia:      { level: 2,  label: "Social Media" },       // Second free marketing channel
  warehouseUpgrade: { level: 2,  label: "Warehouse Upgrade" },  // Capacity becomes a bottleneck
  factoryUpgrade:   { level: 3,  label: "Factory Upgrade" },    // Production speed matters now

  // === 3–5 MINUTES (Level 4–8) — Real decisions start ===
  rdLab:            { level: 4,  label: "R&D Lab" },            // KBF improvement
  flyers:           { level: 5,  label: "Local Flyers" },       // First paid marketing
  hiring:           { level: 5,  label: "Hire Staff" },         // First staff hires
  zoneUnlocking:    { level: 5,  label: "Zone Expansion" },     // Grid expansion visible
  creditLine:       { level: 6,  label: "Credit Line" },        // First debt instrument
  onlineAds:        { level: 7,  label: "Online Ads" },         // Paid marketing escalation
  salesChannels:    { level: 8,  label: "Sales Channels" },     // Beyond direct sales

  // === 5–15 MINUTES (Level 9–18) — Mid-game complexity ===
  tvAds:            { level: 9,  label: "TV Ads" },
  influencers:      { level: 10, label: "Influencers" },
  happinessBuildings: { level: 10, label: "Campus Buildings" },
  shortTermLoan:    { level: 10, label: "Short-Term Loan" },
  contentMarketing: { level: 12, label: "Content Marketing" },
  investChecking:   { level: 12, label: "Investments" },        // First investment option
  bizDev:           { level: 14, label: "Biz Dev Deals" },
  adAgency:         { level: 15, label: "Ad Agency" },
  stocks:           { level: 15, label: "Stock Index" },
  longTermLoan:     { level: 16, label: "Long-Term Loan" },
  realEstate:       { level: 18, label: "Real Estate" },

  // === LATE GAME (Level 20+) — Endgame systems ===
  brandCampaign:    { level: 20, label: "Brand Campaign" },
  bondIssuance:     { level: 20, label: "Issue Bonds" },
  prestige:         { level: 22, label: "Prestige" },           // Only visible when meaningful
  ipo:              { level: 25, label: "Go Public — IPO" },    // The big moment
  reports:          { level: 15, label: "Market Reports" },
};
```

### Level Progression

Player level is derived from cumulative achievement, NOT from tick count (so AFK doesn't unlock things):

```typescript
// Level increases when milestones are hit
const LEVEL_TRIGGERS = [
  { level: 1,  condition: "first sale" },               // Sold at least 1 unit
  { level: 2,  condition: "cash >= 500" },               // Some revenue accumulated
  { level: 3,  condition: "cash >= 2000" },
  { level: 4,  condition: "marketShare >= 0.10" },       // Competing meaningfully
  { level: 5,  condition: "cash >= 5000" },
  { level: 6,  condition: "totalRevenue >= 10000" },
  { level: 7,  condition: "marketShare >= 0.20" },
  { level: 8,  condition: "anyKBF >= 30" },
  { level: 10, condition: "marketShare >= 0.30" },
  { level: 12, condition: "totalRevenue >= 50000" },
  { level: 15, condition: "marketShare >= 0.50" },
  { level: 18, condition: "totalRevenue >= 200000" },
  { level: 20, condition: "marketShare >= 0.70" },
  { level: 22, condition: "strategyBlocks >= 10" },
  { level: 25, condition: "totalRevenue >= 1000000" },   // IPO territory
];
```

### UI Behavior for Locked Features

- **Tabs/panels** for locked features are simply **not rendered**. No greyed-out tabs, no "coming soon" placeholders. The UI is clean and only shows what's available.
- **Exception**: The next feature about to unlock can show a subtle teaser. E.g., when at level 4, the R&D tab might pulse once when it first appears at level 5 — a "new!" badge that dismisses on first click.
- **New feature notification**: When a feature unlocks mid-play, a brief toast appears: "R&D Lab unlocked" — dismisses automatically after 3 seconds.

### First 60 Seconds — The Core Loop

When a brand new game starts, the player sees ONLY:
1. **HUD**: Cash, Tick counter
2. **Production panel**: Buy Inputs button, warehouse bars, "Sell" is automatic
3. **Product panel**: Price slider only (no KBFs visible yet)
4. **City grid**: Core zone with factory and warehouse blocks

That's it. No marketing tab. No finance tab. No R&D. No competitors visible. Just: buy materials → factory makes products → products sell → cash goes up. They learn the core loop without distraction.

At ~tick 30 (30 seconds), they've made their first sale. Level 1 unlocks. Competitors become visible on the product panel. Word of Mouth marketing appears. Now they see market share and realize they're not alone.

---

## Pull-Based Learning System — Three-Layer Tooltips

All game concepts use a **pull-based learning model**. Education is opt-in, never forced. Players who ignore tooltips can still play — they'll just play worse.

### Three Layers

**Layer 1: The Label Itself** — Must be self-explanatory enough to play without help.
- "Go Public — IPO"
- "Buy Inputs"
- "Awareness: 34%"
- "Comfort: 45/100"

**Layer 2: One-Line Tooltip** — Hover (desktop) or long-press (mobile). Max 15 words.
- IPO: "Sell shares of your company to raise massive capital. One-time event."
- Awareness: "How many people know your product exists. Decays without marketing."
- KBF: "How comfortable your product is. Higher = more appeal to comfort-seeking buyers."
- Market Share: "Your slice of total customer demand. Competitors take the rest."

**Layer 3: Tap-to-Expand Deep Dive** — 3–4 sentences. Mechanics, tradeoffs, real-world parallel.
- IPO: "An Initial Public Offering lets you sell ownership shares to raise capital. Uber raised $8.1B in their IPO. The catch: shareholders now own part of your company, and your share price becomes public pressure. Most successful IPOs happen when market share is above 30% — going public too early means a weak valuation."
- Awareness: "Marketing spend builds awareness. Stop spending and it decays — people forget. This is why Coca-Cola still spends $4B/year on ads despite being the most recognized brand on Earth. In-game: awareness × market share = actual demand."

### Implementation

```typescript
interface TooltipContent {
  id: string;                    // e.g., "ipo", "awareness", "kbf_comfort"
  layer2: string;                // one-line hover tooltip (max 15 words)
  layer3: string;                // deep dive (3-4 sentences)
  contextTrigger?: {             // optional: when to pulse/highlight
    condition: string;           // game state condition
    message: string;             // contextual tension, not just definition
  };
}

// Stored in a flat lookup, separate from game logic
const TOOLTIP_CONTENT: Record<string, TooltipContent> = {
  ipo: {
    layer2: "Sell shares of your company to raise massive capital. One-time event.",
    layer3: "An Initial Public Offering lets you sell ownership shares to raise capital. Uber raised $8.1B in their IPO. The catch: shareholders now own part of your company, and your share price becomes public pressure. Most successful IPOs happen when market share is above 30% — going public too early means a weak valuation.",
    contextTrigger: {
      condition: "cash >= ipoThreshold * 0.5 && !isPublic",
      message: "You could IPO now, but your market share is only {marketShare}% — most successful IPOs happen above 30%.",
    },
  },
  // ... all other tooltips
};
```

### Tooltip Component — Reusable

```typescript
// A single reusable component wrapping any interactive element
<GameTooltip id="ipo">
  <button>Go Public — IPO</button>
</GameTooltip>

// Renders:
// - Hover/long-press → layer 2 appears as floating tooltip
// - Click "?" icon or tap tooltip → expands to layer 3
// - If contextTrigger fires → subtle pulse animation on the "?" icon
```

### Anti-Tooltip-Blindness Rules

1. **Contextual triggering** — Tooltips only pulse/highlight when the concept becomes relevant for the FIRST TIME. The IPO tooltip doesn't glow until the player actually has enough cash to consider it.
2. **Tension over definition** — Context triggers surface a strategic tension: "You could IPO now, but your market share is only 18%" > "An IPO is when a company sells shares."
3. **Brutal brevity** — Layer 2 is 15 words max. Layer 3 is 4 sentences max. The moment it reads like a paragraph, it's dead.
4. **Sparse activation** — Max 1 contextual tooltip active at a time. If two trigger simultaneously, queue the second. No tooltip Christmas tree.
5. **Dismiss and remember** — Once a player dismisses a layer 3 deep dive, it never auto-triggers again (they can still manually open it). Stored in `GameState.dismissedTooltips: string[]`.
6. **No tooltip on obvious things** — "Buy Inputs" doesn't need a tooltip. "Awareness" does. Use judgment. If the label is sufficient for Layer 1 play, skip layers 2–3.

### Tooltip Content Separation

All tooltip text lives in a single data file (`src/game/tooltips.ts`), NOT embedded in components. This enables:
- Easy editing/iteration on copy without touching UI code
- Future: localization
- Future: A/B testing different tooltip phrasings
- Reuse in Flutter/Dart (same content, different renderer)

---

## Modularity — Flutter/Dart Reuse

### Architecture Rule: Logic ≠ UI

All game logic is in `src/game/` as **pure functions** operating on plain objects. Zero React imports. Zero DOM references. This means:

1. **`types.ts`** — TypeScript interfaces map directly to Dart classes
2. **`config.ts`** — Constants map directly to Dart constants
3. **`GameEngine.ts`** — `tick(state): state` is a pure function. Dart equivalent is trivial.
4. **`EconomyEngine.ts`** — Logit model, market share calc — pure math, portable.
5. **`CompetitorAI.ts`** — Pure state transforms.
6. **`tooltips.ts`** — Content data, works in any renderer.

### What's NOT portable (and shouldn't be)
- React components (replaced by Flutter widgets)
- CSS/Tailwind (replaced by Flutter styling)
- useGameLoop hook (replaced by Flutter's Ticker/Timer)
- Pan/zoom implementation (replaced by InteractiveViewer in Flutter)
- localStorage save (replaced by SharedPreferences/Hive in Dart)

### Naming Convention
Keep game logic function signatures generic. Use `GameState` as input/output everywhere. Avoid React patterns (hooks, context, effects) in the game/ directory.

---

## Things NOT to Build Yet

- Sound effects
- Animations beyond simple CSS transitions for pipe balls
- Tutorial / onboarding flow
- Course integration (just show locked/unlocked as booleans)
- IAP / real money
- Multiplayer / leaderboards
- Complex Biz Dev negotiation UI (just show deal cards with accept/reject)
- Detailed P&L financial statements (just show cash flow summary)

## Priority Order for Building

1. **GameState + types + config** — data model including grid zones, feature unlocks, tooltip content
2. **Game tick loop** — core engine that advances state + level progression
3. **HUD + basic layout** — see the numbers (only unlocked systems visible)
4. **Tooltip system** — `<GameTooltip>` component, tooltip data file, contextual triggers
5. **Progressive disclosure engine** — feature unlock checks, "new!" badges, toast notifications
6. **City grid with zones + pan/zoom** — scrollable map, core zone visible, locked zones dimmed
7. **Production flow** — buy inputs → produce → sell (the core idle loop, the ONLY thing visible at start)
8. **Product + KBF panel** — see and adjust your product (price slider at level 0, KBFs at level 4)
9. **Market share engine** — competitors + logit model (visible at level 1)
10. **Marketing channels** — awareness system (Word of Mouth at level 1, paid at level 5+)
11. **Finance panel** — investments + debt (credit line at level 6, IPO at level 25)
12. **R&D panel** — KBF improvement (unlocks at level 4)
13. **Zone unlocking** — buy expansion zones (unlocks at level 5)
14. **Staff panel** — hiring + automation (unlocks at level 5)
15. **Prestige system** — tier progression (unlocks at level 22)
16. **Happiness buildings** — campus building (unlocks at level 10)
17. **Sales channels + Biz Dev** — (level 8 / level 14)
18. **Reports** — (level 15)

## Testing the Economy

After the core loop works, verify:

### Core Loop (First 60 seconds)
- Can you profitably produce and sell in Tier 0 within 60 seconds of starting?
- Does the UI feel minimal and non-overwhelming? (Only production + price slider visible)
- Does the first sale trigger level 1? (Competitors + Word of Mouth appear)
- Is the progression from "just production" → "oh there are competitors" → "I need marketing" natural?

### Progressive Disclosure
- Does a new player see ONLY production + pricing at game start?
- Do features unlock at a pace that feels like discovery, not information overload?
- Does each unlock feel like it arrived "just in time" (not too early, not too late)?
- At level 5, does the player have a manageable set of tools (not 12 tabs)?
- Does the "new!" badge on freshly unlocked features draw attention without being annoying?

### Tooltip System
- Can you play the entire game without ever opening a tooltip? (Layer 1 labels sufficient)
- Do contextual triggers fire at the right moment? (IPO tooltip when cash is in range, not before)
- Is there never more than 1 contextual tooltip active?
- Are layer 2 tooltips genuinely 15 words or fewer?
- Do layer 3 deep dives feel like "oh that's interesting" not "oh god a wall of text"?

### Market & Competition
- Does market share respond meaningfully to KBF changes?
- Is the IPO wall real in Tier 3+? (Can you NOT afford late upgrades without going public?)
- Do competitors feel like they're reacting, not static?
- Is there always a visible "next thing to do" pulling the player forward?

### Prestige & Progression
- Does the prestige decision feel meaningful? (Hoard SB vs. spend now)
- Does the first zone unlock feel achievable within 3–5 minutes of play?
- Does the locked zone tease feel motivating, not frustrating?
- Does expanding into a new zone give a satisfying bump in capability?
- Does the grid feel too cramped with just the core zone? (Pressure to expand)

### Technical
- Can you pan/zoom smoothly? Does the camera recenter well after zooming?
- Is game logic fully separated from React UI? (Could swap renderer without touching game/)
- Does save/load preserve all state including dismissed tooltips and unlocked features?
