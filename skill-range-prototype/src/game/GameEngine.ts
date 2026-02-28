// ============================================================
// GameEngine.ts — Master tick + all player action functions
// Pure functions. Zero React. Zero DOM.
// ============================================================

import { tickSales, tickMarketing, tickFinance } from './EconomyEngine';
import { updateCompetitors } from './CompetitorAI';
import { checkLevelUp } from './ProgressionSystem';
import type {
  GameState,
  ManagerRole,
  WorkerDepartment,
  DebtType,
  InvestmentType,
  MarketingChannelId,
} from './types';
import {
  TIER_CONFIGS,
  FACTORY_COSTS,
  WAREHOUSE_COSTS,
  FACTORY_CAPACITY_PER_TIER,
  WAREHOUSE_CAPACITY_PER_TIER,
  MANAGER_CONFIGS,
  WORKER_CONFIG,
  DEBT_OPTIONS,
  INVESTMENTS,
  SB_MILESTONES,
  HAPPINESS_BUILDINGS,
  MARKETING_CHANNELS,
  kbfUpgradeCost,
} from './config';

// ============================================================
// MASTER TICK — called once per game tick
// ============================================================

export function tick(state: GameState): GameState {
  if (state.paused) return state;

  let s = { ...state };
  const tierConfig = TIER_CONFIGS[s.currentTierId];

  // --- 0. Apply workforce effects (workers + managers modifiers for this tick) ---
  s = applyWorkforceEffects(s);

  // --- 1. Auto-production (workers in production dept enable auto-production) ---
  // Foreman manager auto-buys inputs when raw materials are low.
  const hasProductionWorkers = s.workers.some(w => w.assignedDept === 'production');
  const hasForeman = s.managers.some(m => m.role === 'foreman');

  // Foreman auto-buys inputs when raw materials drop below 25% of capacity
  if (hasForeman && s.warehouse.rawMaterials < s.warehouse.totalCapacity * 0.25) {
    const autoBuyAmount = Math.min(
      Math.floor(s.warehouse.totalCapacity * 0.5),
      Math.floor(s.cash / (s.product.costToProduce * 0.5)),
      s.warehouse.totalCapacity - s.warehouse.rawMaterials - s.warehouse.finishedGoods,
    );
    if (autoBuyAmount > 0) {
      s = buyInputs(s, autoBuyAmount);
    }
  }

  // Workers in production department enable auto-production
  if (hasProductionWorkers) {
    s = tickProduction(s);
  }

  // --- 2. Sales ---
  s = tickSales(s);

  // --- 3. Marketing ---
  s = tickMarketing(s);

  // --- 4. R&D ---
  s = tickRD(s, tierConfig.kbfCeiling, tierConfig.costMultiplier);

  // --- 5. Finance ---
  s = tickFinance(s);

  // --- 6. Competitors ---
  s = updateCompetitors(s);

  // --- 7. Market Share ---
  s = {
    ...s,
    demandPerTick: s.marketShare * (s.awareness / 100) * tierConfig.marketSize / 100,
  };

  // --- 8. Happiness ---
  s = tickHappiness(s);

  // --- 9. Milestones ---
  s = tickMilestones(s);

  // --- 10. Level Check ---
  s = checkLevelUp(s);

  // --- 11. Sync channel unlocks from player level ---
  s = syncChannelUnlocks(s);

  // Increment tick
  s = { ...s, tick: s.tick + 1 };

  return s;
}

// Workforce effects: workers provide scaling bonuses per department,
// managers provide unique automation/multiplier bonuses.
function applyWorkforceEffects(state: GameState): GameState {
  let s = { ...state };

  // Count workers per department
  const workerCount = (dept: WorkerDepartment) =>
    s.workers.filter(w => w.assignedDept === dept).length;

  // Helper: check if a manager role is hired
  const hasManager = (role: ManagerRole) => s.managers.some(m => m.role === role);

  // --- Production: workers + managers ---
  const prodWorkers = workerCount('production');
  let prodBonus = 1.0 + prodWorkers * WORKER_CONFIG.deptBonus.production;
  if (hasManager('vpOps')) prodBonus *= 1.25;

  let costReduction = 1.0;
  if (hasManager('plantManager')) costReduction *= 0.95;

  s = {
    ...s,
    productivityMultiplier: s.productivityMultiplier * prodBonus,
    product: {
      ...s.product,
      costToProduce: TIER_CONFIGS[s.currentTierId].baseCostToProduce * costReduction,
    },
  };

  // --- Marketing: managers ---
  if (hasManager('socialMediaMgr') && !s.socialMedia.autoPosting) {
    s = { ...s, socialMedia: { ...s.socialMedia, autoPosting: true } };
  }
  if (hasManager('brandManager')) {
    s = { ...s, brandEquity: Math.min(100, s.brandEquity + 1) };
  }

  // --- Finance, Sales, R&D staff bonuses applied in their respective tick functions ---

  return s;
}

// ============================================================
// INTERNAL TICK HELPERS
// ============================================================

export function syncChannelUnlocks(state: GameState): GameState {
  let changed = false;
  const updated = state.marketingChannels.map(ch => {
    const config = MARKETING_CHANNELS.find(c => c.id === ch.channel);
    if (config && !ch.unlocked && config.unlockLevel <= state.playerLevel) {
      changed = true;
      return { ...ch, unlocked: true };
    }
    return ch;
  });
  return changed ? { ...state, marketingChannels: updated } : state;
}

function tickProduction(state: GameState): GameState {
  const warehouseSpace = state.warehouse.totalCapacity - state.warehouse.finishedGoods;
  const canProduce = Math.min(
    state.factory.activeLines * state.factory.capacityPerTick * state.productivityMultiplier,
    state.warehouse.rawMaterials,
    warehouseSpace,
  );

  if (canProduce <= 0) return state;

  const produced = Math.floor(canProduce);

  return {
    ...state,
    warehouse: {
      ...state.warehouse,
      rawMaterials: state.warehouse.rawMaterials - produced,
      finishedGoods: state.warehouse.finishedGoods + produced,
    },
  };
}

function tickRD(
  state: GameState,
  kbfCeiling: number,
  costMultiplier: number,
): GameState {
  let s = { ...state };
  const newKbfs = [...s.product.kbfs];
  let cash = s.cash;
  let sb = s.strategyBlocks;

  // R&D workers + manager speed bonuses
  const rdWorkers = s.workers.filter(w => w.assignedDept === 'rnd').length;
  let rdSpeedBonus = 1.0 + rdWorkers * WORKER_CONFIG.deptBonus.rnd;
  if (s.managers.some(m => m.role === 'researcher')) rdSpeedBonus += 0.25;
  if (s.managers.some(m => m.role === 'srResearcher')) rdSpeedBonus += 0.50;
  if (s.managers.some(m => m.role === 'labDirector')) rdSpeedBonus += 0.25; // Lab Director also boosts speed slightly

  // Lab Director: -10% R&D cost
  let rdCostMultiplier = 1.0;
  if (s.managers.some(m => m.role === 'labDirector')) rdCostMultiplier *= 0.90;

  const updatedProjects = s.rdProjects.map(proj => {
    if (!proj.active) return proj;

    let progress = proj.progress + proj.speed * s.productivityMultiplier * rdSpeedBonus; // FIX: apply R&D speed bonus
    const targetIdx = proj.targetKbfIndex;

    // Check if project completes a point
    if (progress >= 100) {
      const currentVal = newKbfs[targetIdx];
      if (currentVal < kbfCeiling) {
        const cost = kbfUpgradeCost(currentVal, costMultiplier) * rdCostMultiplier; // FIX: apply R&D cost reduction from staff
        if (cash >= cost) {
          cash -= cost;
          newKbfs[targetIdx] = currentVal + 1;
        }
      }
      progress -= 100; // carry over excess
    }

    // 5% chance per active project to earn 1-3 SB (R&D breakthrough)
    if (Math.random() < 0.05) {
      const bonus = Math.floor(Math.random() * 3) + 1;
      sb += bonus;
    }

    return { ...proj, progress };
  });

  return {
    ...s,
    rdProjects: updatedProjects,
    product: { ...s.product, kbfs: newKbfs },
    cash,
    strategyBlocks: sb,
  };
}

function tickHappiness(state: GameState): GameState {
  // FIX: Base happiness of 50 (neutral) so productivity isn't halved at game start.
  // Buildings add on top of this base. Without buildings, productivity = 1.0 (neutral).
  const BASE_HAPPINESS = 50;

  // Sum building happiness bonuses with diminishing returns by category
  const categoryCounts: Record<string, number> = {};
  let buildingHappiness = 0;

  for (const building of state.buildings) {
    // Find happiness config for this building type
    const config = HAPPINESS_BUILDINGS.find(hb => hb.type === building.type);
    if (!config || config.happiness <= 0) continue;

    const cat = config.category;
    const countInCat = (categoryCounts[cat] ?? 0) + 1;
    categoryCounts[cat] = countInCat;

    // Diminishing returns: 1st 100%, 2nd 70%, 3rd 40%, 4th+ 20%
    let multiplier: number;
    if (countInCat === 1) multiplier = 1.0;
    else if (countInCat === 2) multiplier = 0.7;
    else if (countInCat === 3) multiplier = 0.4;
    else multiplier = 0.2;

    buildingHappiness += building.happinessBonus * multiplier;
  }

  // Manager bonus: Office Manager = +5 base happiness
  const hasOfficeManager = state.managers.some(m => m.role === 'officeManager');
  const managerHappinessBonus = hasOfficeManager ? 5 : 0;

  // Idle workers chill in happiness zones — they boost happiness
  const idleWorkers = state.workers.filter(w => w.assignedDept === null).length;
  const idleWorkerHappiness = idleWorkers * WORKER_CONFIG.happinessPerIdleWorker;

  // Clamp to 0-100
  const happiness = Math.max(0, Math.min(100, BASE_HAPPINESS + buildingHappiness + managerHappinessBonus + idleWorkerHappiness));

  // productivityMultiplier = 0.5 + (happiness / 100), range 0.5 to 1.5
  const productivityMultiplier = 0.5 + happiness / 100;

  return {
    ...state,
    happiness,
    productivityMultiplier,
  };
}

function tickMilestones(state: GameState): GameState {
  let sb = state.strategyBlocks;
  const earned = [...state.earnedMilestones];

  for (const milestone of SB_MILESTONES) {
    // Skip already-earned one-time milestones
    if (milestone.once && earned.includes(milestone.id)) continue;

    if (evaluateMilestoneCondition(milestone.condition, state)) {
      sb += milestone.reward;
      earned.push(milestone.id);
    }
  }

  if (earned.length === state.earnedMilestones.length) return state;

  return {
    ...state,
    strategyBlocks: sb,
    earnedMilestones: earned,
  };
}

function evaluateMilestoneCondition(condition: string, state: GameState): boolean {
  // 'marketShare >= X'
  const shareMatch = condition.match(/^marketShare\s*>=\s*(\d+(?:\.\d+)?)$/);
  if (shareMatch) return state.marketShare >= parseFloat(shareMatch[1]);

  // 'isPublic === true'
  if (condition === 'isPublic === true') return state.isPublic === true;

  // 'totalRevenue >= X'
  const revenueMatch = condition.match(/^totalRevenue\s*>=\s*(\d+(?:\.\d+)?)$/);
  if (revenueMatch) return state.totalRevenue >= parseFloat(revenueMatch[1]);

  return false;
}

// ============================================================
// PLAYER ACTION FUNCTIONS — all pure: (state, ...args) => state
// ============================================================

/**
 * Direct sell — tap to personally sell 1 finished good.
 * This is the early-game "direct outreach" mechanic.
 * Later, auto-channels (social media+) replace manual clicking.
 *
 * FIX: Revenue is just price per unit. COGS was already paid when buying
 * raw materials (buyInputs charges costToProduce * 0.5). Deducting COGS
 * again here was double-charging the player.
 */
export function directSell(state: GameState): GameState {
  if (state.warehouse.finishedGoods <= 0) return state;

  const sold = 1;
  const revenue = sold * state.product.price;

  return {
    ...state,
    cash: state.cash + revenue,
    totalRevenue: state.totalRevenue + revenue,
    totalUnitsSold: state.totalUnitsSold + sold,
    warehouse: {
      ...state.warehouse,
      finishedGoods: state.warehouse.finishedGoods - sold,
    },
  };
}

/**
 * Manual produce — tap to convert raw materials into finished goods.
 * Produces one cycle: activeLines * capacityPerTick * productivityMultiplier.
 */
export function manualProduce(state: GameState): GameState {
  const warehouseSpace = state.warehouse.totalCapacity - state.warehouse.finishedGoods;
  const canProduce = Math.min(
    state.factory.activeLines * state.factory.capacityPerTick * state.productivityMultiplier,
    state.warehouse.rawMaterials,
    warehouseSpace,
  );

  if (canProduce <= 0) return state;

  const produced = Math.floor(canProduce);

  return {
    ...state,
    warehouse: {
      ...state.warehouse,
      rawMaterials: state.warehouse.rawMaterials - produced,
      finishedGoods: state.warehouse.finishedGoods + produced,
    },
  };
}

/**
 * Buy raw materials.
 * cost = amount * product.costToProduce * 0.5 (raw materials cost half)
 * Clamp to affordable + warehouse space available.
 */
export function buyInputs(state: GameState, amount: number): GameState {
  const unitCost = state.product.costToProduce * 0.5;
  const warehouseSpace = state.warehouse.totalCapacity -
    state.warehouse.rawMaterials - state.warehouse.finishedGoods;
  const affordable = Math.floor(state.cash / unitCost);
  const clamped = Math.max(0, Math.min(amount, affordable, warehouseSpace));

  if (clamped <= 0) return state;

  const cost = clamped * unitCost;

  return {
    ...state,
    cash: state.cash - cost,
    warehouse: {
      ...state.warehouse,
      rawMaterials: state.warehouse.rawMaterials + clamped,
    },
  };
}

/**
 * Upgrade factory tier.
 * Check: factory.tier < tierConfig.maxFactoryTier
 * Deduct cash, increment tier, update capacityPerTick, add a production line.
 */
export function upgradeFactory(state: GameState): GameState {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const nextTier = state.factory.tier + 1;

  if (nextTier > tierConfig.maxFactoryTier) return state;
  if (nextTier >= FACTORY_COSTS.length) return state;

  const cost = FACTORY_COSTS[nextTier] * tierConfig.costMultiplier;
  if (state.cash < cost) return state;

  return {
    ...state,
    cash: state.cash - cost,
    factory: {
      ...state.factory,
      tier: nextTier,
      capacityPerTick: FACTORY_CAPACITY_PER_TIER[nextTier],
      productionLines: state.factory.productionLines + 1,
      activeLines: state.factory.activeLines + 1,
    },
  };
}

/**
 * Upgrade warehouse tier.
 * Deduct cash, increment tier, update totalCapacity.
 */
export function upgradeWarehouse(state: GameState): GameState {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const nextTier = state.warehouse.tier + 1;

  if (nextTier >= WAREHOUSE_COSTS.length) return state;

  const cost = WAREHOUSE_COSTS[nextTier] * tierConfig.costMultiplier;
  if (state.cash < cost) return state;

  return {
    ...state,
    cash: state.cash - cost,
    warehouse: {
      ...state.warehouse,
      tier: nextTier,
      totalCapacity: WAREHOUSE_CAPACITY_PER_TIER[nextTier],
    },
  };
}

/**
 * Hire a manager (unique role — one per role max).
 */
export function hireManager(state: GameState, role: ManagerRole): GameState {
  const config = MANAGER_CONFIGS.find(mc => mc.role === role);
  if (!config) return state;

  // Already hired this role? Can't have duplicates.
  if (state.managers.some(m => m.role === role)) return state;

  const newManager = {
    id: `mgr_${Date.now()}_${role}`,
    role: config.role,
    department: config.department,
    salary: config.salary,
    effect: config.effect,
  };

  return {
    ...state,
    managers: [...state.managers, newManager],
  };
}

/**
 * Fire a manager by id.
 */
export function fireManager(state: GameState, managerId: string): GameState {
  return {
    ...state,
    managers: state.managers.filter(m => m.id !== managerId),
  };
}

/**
 * Hire a generic worker. Starts idle (unassigned).
 */
export function hireWorker(state: GameState): GameState {
  const newWorker = {
    id: `worker_${Date.now()}_${state.workers.length}`,
    assignedDept: null as WorkerDepartment | null,
  };

  return {
    ...state,
    workers: [...state.workers, newWorker],
  };
}

/**
 * Fire a worker by id.
 */
export function fireWorker(state: GameState, workerId: string): GameState {
  return {
    ...state,
    workers: state.workers.filter(w => w.id !== workerId),
  };
}

/**
 * Assign a worker to a department (or null to unassign → idle).
 * Enforces department capacity limits for productive departments.
 */
export function assignWorker(
  state: GameState,
  workerId: string,
  dept: WorkerDepartment | null,
): GameState {
  // If assigning to a productive department, check capacity
  if (dept) {
    const currentInDept = state.workers.filter(w => w.assignedDept === dept).length;
    const capacity = WORKER_CONFIG.deptCapacity[dept];
    if (currentInDept >= capacity) return state; // department full
  }

  return {
    ...state,
    workers: state.workers.map(w =>
      w.id === workerId ? { ...w, assignedDept: dept } : w,
    ),
  };
}

/**
 * Set the product price. Clamp to minimum of 1.
 */
export function setPrice(state: GameState, newPrice: number): GameState {
  const clamped = Math.max(1, newPrice);
  return {
    ...state,
    product: {
      ...state.product,
      price: clamped,
    },
  };
}

/**
 * Toggle a marketing channel active/inactive.
 */
export function toggleMarketing(state: GameState, channelId: MarketingChannelId): GameState {
  return {
    ...state,
    marketingChannels: state.marketingChannels.map(ch =>
      ch.channel === channelId
        ? { ...ch, active: !ch.active }
        : ch,
    ),
  };
}

/**
 * Toggle an R&D project active/inactive by KBF index (0-4).
 */
export function startRDProject(state: GameState, kbfIndex: number): GameState {
  if (kbfIndex < 0 || kbfIndex > 4) return state;

  return {
    ...state,
    rdProjects: state.rdProjects.map(proj =>
      proj.targetKbfIndex === kbfIndex
        ? { ...proj, active: !proj.active }
        : proj,
    ),
  };
}

/**
 * Take on debt.
 * Look up debtType in DEBT_OPTIONS.
 * maxAmount = config.maxAmount * tierConfig.costMultiplier.
 * Clamp amount to maxAmount. Add cash, create Debt object.
 */
export function takeDebt(state: GameState, debtType: DebtType, amount: number): GameState {
  const config = DEBT_OPTIONS.find(d => d.type === debtType);
  if (!config) return state;

  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const maxAmount = config.maxAmount * tierConfig.costMultiplier;
  const clamped = Math.max(0, Math.min(amount, maxAmount));

  if (clamped <= 0) return state;

  const newDebt = {
    type: debtType,
    principal: clamped,
    balance: clamped,
    interestRatePerTick: config.interestPerTick,
    termTicks: config.termTicks,
    ticksRemaining: config.termTicks,
  };

  return {
    ...state,
    cash: state.cash + clamped,
    debts: [...state.debts, newDebt],
  };
}

/**
 * Repay debt at a given index.
 * Clamp to min(amount, cash, debt.balance).
 * Deduct cash, reduce balance. If balance <= 0, remove debt.
 */
export function repayDebt(state: GameState, debtIndex: number, amount: number): GameState {
  if (debtIndex < 0 || debtIndex >= state.debts.length) return state;

  const debt = state.debts[debtIndex];
  const payment = Math.max(0, Math.min(amount, state.cash, debt.balance));

  if (payment <= 0) return state;

  const newBalance = debt.balance - payment;

  if (newBalance <= 0) {
    // Remove the debt entirely
    return {
      ...state,
      cash: state.cash - payment,
      debts: state.debts.filter((_, i) => i !== debtIndex),
    };
  }

  return {
    ...state,
    cash: state.cash - payment,
    debts: state.debts.map((d, i) =>
      i === debtIndex ? { ...d, balance: newBalance } : d,
    ),
  };
}

/**
 * Make an investment.
 * Look up type in INVESTMENTS config.
 * Deduct cash, create Investment object, add to investments array.
 */
export function makeInvestment(state: GameState, investmentType: InvestmentType, amount: number): GameState {
  const config = INVESTMENTS.find(inv => inv.type === investmentType);
  if (!config) return state;
  if (amount <= 0 || state.cash < amount) return state;

  const newInvestment = {
    type: investmentType,
    principal: amount,
    returnRate: config.returnPerTick,
    lockupTicks: config.lockupTicks,
    ticksRemaining: config.lockupTicks,
  };

  return {
    ...state,
    cash: state.cash - amount,
    investments: [...state.investments, newInvestment],
  };
}

/**
 * Go public — IPO.
 * Only if tierConfig.ipoAvailable && !state.isPublic.
 * cash += sharesOffered * pricePerShare.
 * Set isPublic, sharePrice, sharesOutstanding.
 */
export function doIPO(state: GameState, sharesOffered: number, pricePerShare: number): GameState {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  if (!tierConfig.ipoAvailable) return state;
  if (state.isPublic) return state;
  if (sharesOffered <= 0 || pricePerShare <= 0) return state;

  return {
    ...state,
    cash: state.cash + sharesOffered * pricePerShare,
    isPublic: true,
    sharePrice: pricePerShare,
    sharesOutstanding: sharesOffered,
  };
}
