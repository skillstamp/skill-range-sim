// ============================================================
// EconomyEngine.ts — Market share, revenue, costs, finance
// Pure functions. No React. No DOM. No side effects.
// (state, ...args) => newState
// ============================================================

import type {
  GameState,
  Product,
  Competitor,
  CustomerSegment,
} from './types';
import { SEGMENTS, TIER_CONFIGS, WORKER_CONFIG } from './config';

// ----- Utility & Market Share -----

/**
 * Multinomial logit utility for one firm in one customer segment.
 * U = priceWeight * price + sum(kbfWeights[i] * kbfs[i])
 */
export function calculateUtility(
  price: number,
  kbfs: number[],
  segment: CustomerSegment,
): number {
  let u = segment.priceWeight * price;
  for (let i = 0; i < kbfs.length; i++) {
    u += segment.kbfWeights[i] * kbfs[i];
  }
  return u;
}

/**
 * Weighted market share (0-1) for the player across all customer segments.
 * For each segment: playerShare = exp(playerUtil) / sum(exp(allUtils))
 * Overall share = sum(segmentShare * segment.pct)
 */
export function calculateMarketShares(
  player: Pick<Product, 'price' | 'kbfs'>,
  competitors: Competitor[],
  segments: CustomerSegment[] = SEGMENTS,
): number {
  let playerShare = 0;

  for (const seg of segments) {
    const playerUtil = calculateUtility(player.price, player.kbfs, seg);

    // Gather all utilities: player first, then each competitor
    const allUtils = [playerUtil];
    for (const c of competitors) {
      allUtils.push(calculateUtility(c.price, c.kbfs, seg));
    }

    // Softmax — guard against overflow by subtracting the max
    const maxU = Math.max(...allUtils);
    const expUtils = allUtils.map((u) => Math.exp(u - maxU));
    const sumExp = expUtils.reduce((a, b) => a + b, 0);

    const segShare = expUtils[0] / sumExp;
    playerShare += segShare * seg.pct;
  }

  return playerShare;
}

/**
 * Units demanded per tick.
 * demand = marketShare * (awareness / 100) * (tierMarketSize / 100)
 *
 * tierMarketSize is TIER_CONFIGS[tier].marketSize — total addressable units
 * at 100% share and 100% awareness. Dividing by 100 keeps per-tick demand
 * in a playable range (the full market is "per 100 ticks").
 */
export function calculateDemand(
  marketShare: number,
  awareness: number,
  tierMarketSize: number,
): number {
  return marketShare * (awareness / 100) * (tierMarketSize / 100);
}

// ----- Tick: Sales -----

/**
 * Sell finished goods, earn revenue.
 * sold = min(demand, finishedGoods, shipmentCapacity)
 * revenue = sold * price
 *
 * FIX: COGS was already paid when buying raw materials (buyInputs charges
 * costToProduce * 0.5 per unit). Deducting COGS here was double-charging.
 * Revenue goes straight to cash. Logistics cost deducted for shipping.
 */
export function tickSales(state: GameState): GameState {
  const tierConfig = TIER_CONFIGS[state.currentTierId];

  // Sales workers boost demand volume, VP Sales manager adds on top
  const salesWorkers = state.workers.filter(w => w.assignedDept === 'sales').length;
  let salesBonus = 1.0 + salesWorkers * WORKER_CONFIG.deptBonus.sales;
  if (state.managers.some(m => m.role === 'vpSales')) salesBonus += 0.30;

  const demand = calculateDemand(state.marketShare, state.awareness, tierConfig.marketSize) * salesBonus;
  const sold = Math.min(
    Math.floor(demand),
    state.warehouse.finishedGoods,
    state.logistics.shipmentCapacity,
  );

  if (sold <= 0) return state;

  const revenue = sold * state.product.price;
  // FIX: Deduct only logistics/shipping cost, not COGS (already paid at buy time)
  const shippingCost = sold * state.logistics.costPerUnit;

  return {
    ...state,
    cash: state.cash + revenue - shippingCost,
    totalRevenue: state.totalRevenue + revenue,
    totalUnitsSold: state.totalUnitsSold + sold,
    warehouse: {
      ...state.warehouse,
      finishedGoods: state.warehouse.finishedGoods - sold,
    },
  };
}

// ----- Tick: Marketing -----

/**
 * Awareness gain from active channels, awareness decay, paid channel costs.
 *
 * For each active channel:
 *   - awarenessGain += channel.efficiency * channel.level
 *   - If the channel has a budget > 0 (paid channel):
 *       costThisTick = channel.budget * tierCostMultiplier
 *       If we can afford it, deduct from cash. Otherwise skip the channel.
 *
 * After all channels: decay awareness by 0.5.
 * Clamp 0-100.
 */
export function tickMarketing(state: GameState): GameState {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  let awareness = state.awareness;
  let cash = state.cash;

  // Marketing workers + manager bonuses
  const mktWorkers = state.workers.filter(w => w.assignedDept === 'marketing').length;
  let marketingEfficiencyBonus = 1.0 + mktWorkers * WORKER_CONFIG.deptBonus.marketing;
  if (state.managers.some(m => m.role === 'marketingCoord')) marketingEfficiencyBonus += 0.20;

  for (const ch of state.marketingChannels) {
    if (!ch.active || !ch.unlocked) continue;

    // Paid channels: check budget and cash
    if (ch.budget > 0) {
      const cost = ch.budget * tierConfig.costMultiplier;
      if (cash < cost) continue; // can't afford, skip this channel
      cash -= cost;
    }

    // Accumulate awareness with staff bonus
    awareness += ch.efficiency * ch.level * marketingEfficiencyBonus;
  }

  // Decay
  awareness -= 0.5;

  // Clamp
  awareness = Math.max(0, Math.min(100, awareness));

  return {
    ...state,
    awareness,
    cash,
  };
}

// ----- Tick: Finance -----

/**
 * Interest on debt, returns on investments, salary deductions.
 *
 * Debts:
 *   - Each debt accrues interest: balance += balance * interestRatePerTick
 *   - If termTicks > 0, decrement ticksRemaining
 *
 * Investments:
 *   - Each investment earns: cash += principal * returnRate
 *   - If lockupTicks > 0, decrement ticksRemaining
 *   - Remove matured investments (lockupTicks > 0 AND ticksRemaining <= 0),
 *     return principal to cash
 *
 * Staff salaries:
 *   - Each staff member: deduct salary * tierCostMultiplier
 */
export function tickFinance(state: GameState): GameState {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  let cash = state.cash;

  // Finance workers + manager bonuses
  const finWorkers = state.workers.filter(w => w.assignedDept === 'finance').length;
  const hasAccountant = state.managers.some(m => m.role === 'accountant');
  const hasFinAnalyst = state.managers.some(m => m.role === 'financialAnalyst');
  const hasTreasurer = state.managers.some(m => m.role === 'treasurer');
  const hasHRDirector = state.managers.some(m => m.role === 'hrDirector');

  // Accountant: -5% interest
  let interestReduction = 1.0;
  if (hasAccountant) interestReduction *= 0.95;

  // Financial Analyst: +10% returns, Treasurer: +15%, finance workers: +8% each
  let returnBonus = 1.0 + finWorkers * WORKER_CONFIG.deptBonus.finance;
  if (hasFinAnalyst) returnBonus += 0.10;
  if (hasTreasurer) returnBonus += 0.15;

  // HR Director: -10% all salaries
  const salaryReduction = hasHRDirector ? 0.90 : 1.0;

  // --- Debts: accrue interest, tick down term ---
  const updatedDebts = state.debts.map((debt) => {
    const interest = debt.balance * debt.interestRatePerTick * interestReduction;
    const newBalance = debt.balance + interest;
    const newTicksRemaining =
      debt.termTicks > 0 ? debt.ticksRemaining - 1 : debt.ticksRemaining;

    return {
      ...debt,
      balance: newBalance,
      ticksRemaining: newTicksRemaining,
    };
  });

  // --- Investments: earn returns, tick down lockup ---
  let investmentsAfterTick = state.investments.map((inv) => {
    const returns = inv.principal * inv.returnRate * returnBonus;
    cash += returns;

    const newTicksRemaining =
      inv.lockupTicks > 0 ? inv.ticksRemaining - 1 : inv.ticksRemaining;

    return {
      ...inv,
      ticksRemaining: newTicksRemaining,
    };
  });

  // Remove matured investments (lockup > 0 and ticksRemaining <= 0), return principal
  const activeInvestments = [];
  for (const inv of investmentsAfterTick) {
    if (inv.lockupTicks > 0 && inv.ticksRemaining <= 0) {
      // Matured — return principal
      cash += inv.principal;
    } else {
      activeInvestments.push(inv);
    }
  }

  // --- Manager salaries ---
  for (const mgr of state.managers) {
    cash -= mgr.salary * tierConfig.costMultiplier * salaryReduction;
  }

  // --- Worker salaries ---
  const workerSalary = WORKER_CONFIG.baseSalary * tierConfig.costMultiplier * salaryReduction;
  cash -= state.workers.length * workerSalary;

  return {
    ...state,
    cash,
    debts: updatedDebts,
    investments: activeInvestments,
  };
}
