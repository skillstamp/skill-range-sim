// ============================================================
// PrestigeSystem.ts — Prestige checks, info, and selective reset
// Pure functions. Zero React. Zero DOM.
// ============================================================

import { TIER_CONFIGS } from './config';
import { createInitialState } from './GameState';
import type { GameState, TierConfig } from './types';

// --- canPrestige ---

/**
 * Can prestige when earned at least 3 milestones OR market share >= 0.75
 */
export function canPrestige(state: GameState): boolean {
  return state.earnedMilestones.length >= 3 || state.marketShare >= 0.75;
}

// --- getPrestigeInfo ---

export interface PrestigeInfo {
  canPrestige: boolean;
  availableTiers: TierConfig[];
  currentSB: number;
  sbAfterPrestige: (tierId: number) => number;
}

/**
 * Returns prestige readiness, available tiers, and SB projections.
 *
 * availableTiers: TIER_CONFIGS where sbToEnter <= state.strategyBlocks,
 * filtered to tiers the player is not currently on.
 */
export function getPrestigeInfo(state: GameState): PrestigeInfo {
  const prestigeAllowed = canPrestige(state);

  const availableTiers = TIER_CONFIGS.filter(tier => {
    // Cannot prestige into the current tier
    if (tier.id === state.currentTierId) return false;
    // Must be able to afford the SB entry cost
    if (tier.sbToEnter > state.strategyBlocks) return false;
    return true;
  });

  return {
    canPrestige: prestigeAllowed,
    availableTiers,
    currentSB: state.strategyBlocks,
    sbAfterPrestige: (tierId: number) => {
      const tier = TIER_CONFIGS.find(t => t.id === tierId);
      if (!tier) return state.strategyBlocks;
      return state.strategyBlocks - tier.sbToEnter;
    },
  };
}

// --- prestige ---

/**
 * Selective reset: creates a fresh state for the next tier while
 * preserving cross-prestige progress.
 *
 * KEEP: strategyBlocks (minus tier cost), completedCourses,
 *       unlockedTiers (add new), totalPrestiges (+1), dismissedTooltips
 * RESET: everything else (cash, factory, warehouse, grid, etc.)
 */
export function prestige(state: GameState, nextTierId: number): GameState {
  // Validate: can prestige
  if (!canPrestige(state)) return state;

  // Validate: tier exists
  const nextTier = TIER_CONFIGS.find(t => t.id === nextTierId);
  if (!nextTier) return state;

  // Validate: have enough SB for the tier
  if (state.strategyBlocks < nextTier.sbToEnter) return state;

  // Cannot prestige into current tier
  if (nextTierId === state.currentTierId) return state;

  // Create a fresh state for the new tier
  const freshState = createInitialState(nextTierId);

  // Merge persisted fields into the fresh state
  const remainingSB = state.strategyBlocks - nextTier.sbToEnter;
  const mergedUnlockedTiers = state.unlockedTiers.includes(nextTierId)
    ? [...state.unlockedTiers]
    : [...state.unlockedTiers, nextTierId];

  return {
    ...freshState,
    strategyBlocks: remainingSB,
    completedCourses: [...state.completedCourses],
    unlockedTiers: mergedUnlockedTiers,
    totalPrestiges: state.totalPrestiges + 1,
    dismissedTooltips: [...state.dismissedTooltips],
  };
}
