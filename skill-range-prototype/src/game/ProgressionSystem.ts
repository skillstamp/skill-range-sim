// ============================================================
// ProgressionSystem.ts — Level checks + feature unlock logic
// Pure functions. Zero React. Zero DOM.
// ============================================================

import { LEVEL_TRIGGERS, FEATURE_UNLOCKS } from './config';
import type { GameState } from './types';

// ------------------------------------------------------------
// Condition evaluator — parses the string DSL in LEVEL_TRIGGERS
// ------------------------------------------------------------

function evaluateCondition(condition: string, state: GameState): boolean {
  if (condition === 'firstSale') {
    return state.totalUnitsSold > 0;
  }

  // 'cash >= X'
  const cashMatch = condition.match(/^cash\s*>=\s*(\d+(?:\.\d+)?)$/);
  if (cashMatch) {
    return state.cash >= parseFloat(cashMatch[1]);
  }

  // 'marketShare >= X'
  const shareMatch = condition.match(/^marketShare\s*>=\s*(\d+(?:\.\d+)?)$/);
  if (shareMatch) {
    return state.marketShare >= parseFloat(shareMatch[1]);
  }

  // 'totalRevenue >= X'
  const revenueMatch = condition.match(/^totalRevenue\s*>=\s*(\d+(?:\.\d+)?)$/);
  if (revenueMatch) {
    return state.totalRevenue >= parseFloat(revenueMatch[1]);
  }

  // 'anyKBF >= X'
  const kbfMatch = condition.match(/^anyKBF\s*>=\s*(\d+(?:\.\d+)?)$/);
  if (kbfMatch) {
    return Math.max(...state.product.kbfs) >= parseFloat(kbfMatch[1]);
  }

  // 'strategyBlocks >= X'
  const sbMatch = condition.match(/^strategyBlocks\s*>=\s*(\d+(?:\.\d+)?)$/);
  if (sbMatch) {
    return state.strategyBlocks >= parseFloat(sbMatch[1]);
  }

  // Unknown condition — fail safe (do not unlock)
  return false;
}

// ------------------------------------------------------------
// checkLevelUp — evaluate triggers, return state with updated
// playerLevel and recentUnlocks
// ------------------------------------------------------------

export function checkLevelUp(state: GameState): GameState {
  const oldLevel = state.playerLevel;

  // Player level = highest level where ALL conditions up to and
  // including that level are met.  LEVEL_TRIGGERS is sorted by
  // level ascending, and there may be gaps (e.g. 8 then 10).
  // We walk the array and stop at the first failed condition.
  let newLevel = 0;
  for (const trigger of LEVEL_TRIGGERS) {
    if (evaluateCondition(trigger.condition, state)) {
      newLevel = trigger.level;
    } else {
      break;
    }
  }

  if (newLevel === oldLevel) {
    return state;
  }

  // Gather newly unlocked feature IDs
  const newUnlocks = getNewlyUnlockedFeatures(oldLevel, newLevel);

  return {
    ...state,
    playerLevel: newLevel,
    recentUnlocks: [...state.recentUnlocks, ...newUnlocks],
  };
}

// ------------------------------------------------------------
// isFeatureUnlocked — check if a single feature is available
// at the given player level
// ------------------------------------------------------------

export function isFeatureUnlocked(featureId: string, playerLevel: number): boolean {
  const unlock = FEATURE_UNLOCKS[featureId];
  if (!unlock) return false;
  return playerLevel >= unlock.level;
}

// ------------------------------------------------------------
// getNewlyUnlockedFeatures — features that unlock between
// oldLevel (exclusive) and newLevel (inclusive)
// ------------------------------------------------------------

export function getNewlyUnlockedFeatures(oldLevel: number, newLevel: number): string[] {
  const features: string[] = [];
  for (const [featureId, unlock] of Object.entries(FEATURE_UNLOCKS)) {
    if (unlock.level > oldLevel && unlock.level <= newLevel) {
      features.push(featureId);
    }
  }
  return features;
}

// ------------------------------------------------------------
// getUnlockedFeatures — Set of all feature IDs unlocked at
// the given player level
// ------------------------------------------------------------

export function getUnlockedFeatures(playerLevel: number): Set<string> {
  const unlocked = new Set<string>();
  for (const [featureId, unlock] of Object.entries(FEATURE_UNLOCKS)) {
    if (playerLevel >= unlock.level) {
      unlocked.add(featureId);
    }
  }
  return unlocked;
}
