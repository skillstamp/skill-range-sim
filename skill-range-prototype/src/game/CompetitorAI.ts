// ============================================================
// CompetitorAI.ts — Competitor behavior and adaptation
// Pure functions. No React. No DOM. No side effects.
// (state, ...args) => newState
// ============================================================

import type { GameState, Competitor, CompetitorArchetype } from './types';
import { SEGMENTS, TIER_CONFIGS } from './config';
import { calculateUtility } from './EconomyEngine';

/**
 * Calculate individual competitor market shares after AI updates.
 * Uses the same multinomial logit model as the player share calculation,
 * but returns an array of shares for all firms (player + competitors).
 */
function recalculateCompetitorShares(
  playerPrice: number,
  playerKbfs: number[],
  competitors: Competitor[],
): number[] {
  // shares[0] = player, shares[1..n] = competitors
  const firmCount = 1 + competitors.length;
  const shares = new Array(firmCount).fill(0);

  for (const seg of SEGMENTS) {
    const playerUtil = calculateUtility(playerPrice, playerKbfs, seg);
    const allUtils = [playerUtil];
    for (const c of competitors) {
      allUtils.push(calculateUtility(c.price, c.kbfs, seg));
    }

    // Softmax with overflow guard
    const maxU = Math.max(...allUtils);
    const expUtils = allUtils.map((u) => Math.exp(u - maxU));
    const sumExp = expUtils.reduce((a, b) => a + b, 0);

    for (let f = 0; f < firmCount; f++) {
      shares[f] += (expUtils[f] / sumExp) * seg.pct;
    }
  }

  return shares;
}

/**
 * Update all competitors for one tick.
 *
 * Each competitor:
 *   - Chases the player's best KBFs: kbf[i] += adaptRate * (playerKbf[i] - kbf[i]) when player is higher
 *   - Archetype-specific behavior modifies chase speed and pricing aggression
 *   - If market share < 0.15: small price drops (price *= 0.999)
 *
 * After all updates, recalculate competitor market shares.
 * Returns new state with updated competitors array and updated player marketShare.
 */
export function updateCompetitors(state: GameState): GameState {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const playerKbfs = state.product.kbfs;

  const updatedCompetitors = state.competitors.map((comp) => {
    const baseAdaptRate = comp.adaptRate;
    let newKbfs = [...comp.kbfs];
    let newPrice = comp.price;

    // --- KBF chasing ---
    for (let i = 0; i < newKbfs.length; i++) {
      if (playerKbfs[i] <= newKbfs[i]) continue;

      let rate = baseAdaptRate;

      // Archetype-specific KBF chase multipliers
      switch (comp.archetype as CompetitorArchetype) {
        case 'premium':
          // 1.5x adaptRate for quality (index 1) and design (index 3)
          if (i === 1 || i === 3) rate *= 1.5;
          break;
        case 'niche':
          // 2x adaptRate for sustainability (index 4)
          if (i === 4) rate *= 2.0;
          break;
        case 'aggressive':
          // 1.3x everything
          rate *= 1.3;
          break;
        // 'price_leader' and 'balanced': standard rate
      }

      const delta = playerKbfs[i] - newKbfs[i];
      newKbfs[i] += rate * delta;

      // Clamp to tier KBF ceiling
      newKbfs[i] = Math.min(newKbfs[i], tierConfig.kbfCeiling);
    }

    // --- Archetype-specific pricing ---
    switch (comp.archetype as CompetitorArchetype) {
      case 'price_leader':
        // Aggressively undercut when losing share
        if (comp.marketShare < 0.20) {
          newPrice *= 0.998;
        }
        break;
      case 'aggressive':
        // Both undercut AND chase KBFs (KBF already handled above with 1.3x)
        if (comp.marketShare < 0.20) {
          newPrice *= 0.998;
        }
        break;
      // premium, niche, balanced: no extra price aggression
    }

    // --- Desperation pricing: any competitor below 15% share ---
    if (comp.marketShare < 0.15) {
      newPrice *= 0.999;
    }

    // Floor price at 1 to avoid zero/negative prices
    newPrice = Math.max(1, newPrice);

    return {
      ...comp,
      kbfs: newKbfs,
      price: newPrice,
    };
  });

  // --- Recalculate all market shares ---
  const allShares = recalculateCompetitorShares(
    state.product.price,
    state.product.kbfs,
    updatedCompetitors,
  );

  // allShares[0] is the player, allShares[1..n] are competitors
  const playerMarketShare = allShares[0];
  const competitorsWithShares = updatedCompetitors.map((comp, idx) => ({
    ...comp,
    marketShare: allShares[idx + 1],
  }));

  return {
    ...state,
    marketShare: playerMarketShare,
    competitors: competitorsWithShares,
  };
}
