import { useState } from 'react';
import type { GameState } from '../game/types';
import { TIER_CONFIGS, SB_MILESTONES } from '../game/config';

const PRESTIGE_COLOR = '#00E5FF';

interface PrestigePanelProps {
  state: GameState;
  onPrestige: (nextTierId: number) => void;
}

export default function PrestigePanel({ state, onPrestige }: PrestigePanelProps) {
  const [confirmingTierId, setConfirmingTierId] = useState<number | null>(null);

  const currentTier = TIER_CONFIGS[state.currentTierId];

  // All tiers except current (to show locked ones too)
  const otherTiers = TIER_CONFIGS.filter((tier) => tier.id !== state.currentTierId);

  // Earned milestones with details
  const milestoneDetails = SB_MILESTONES.filter((m) =>
    state.earnedMilestones.includes(m.id)
  );

  const unEarnedMilestones = SB_MILESTONES.filter(
    (m) => !state.earnedMilestones.includes(m.id)
  );

  function handlePrestigeClick(tierId: number) {
    if (confirmingTierId === tierId) {
      // Second click -- confirm
      onPrestige(tierId);
      setConfirmingTierId(null);
    } else {
      // First click -- ask for confirmation
      setConfirmingTierId(tierId);
    }
  }

  function handleCancel() {
    setConfirmingTierId(null);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <h2 className="text-lg font-bold" style={{ color: PRESTIGE_COLOR }}>
        Prestige
      </h2>

      {/* Current Tier */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Current Tier
        </h3>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xl text-white font-bold">{currentTier.name}</div>
            <div className="text-sm text-gray-400">Product: {currentTier.productName}</div>
          </div>
          <div className="text-right text-sm text-gray-400">
            <div>Market Size: {currentTier.marketSize.toLocaleString()}</div>
            <div>KBF Ceiling: {currentTier.kbfCeiling}</div>
            <div>Max Factory: Tier {currentTier.maxFactoryTier}</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-gray-700 rounded p-2">
            <div className="text-gray-500">Prestiges</div>
            <div className="text-white font-medium text-sm">{state.totalPrestiges}</div>
          </div>
          <div className="bg-gray-700 rounded p-2">
            <div className="text-gray-500">Market Share</div>
            <div className="text-white font-medium text-sm">
              {Math.round(state.marketShare * 100)}%
            </div>
          </div>
          <div className="bg-gray-700 rounded p-2">
            <div className="text-gray-500">Total Revenue</div>
            <div className="text-white font-medium text-sm">
              ${state.totalRevenue.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Strategy Blocks */}
      <div className="bg-gray-800 rounded-lg p-4 text-center">
        <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">
          Strategy Blocks
        </div>
        <div
          className="text-4xl font-bold"
          style={{ color: PRESTIGE_COLOR }}
        >
          {state.strategyBlocks}
        </div>
        <div className="text-xs text-gray-500 mt-1">
          Persist across prestiges. Spend to enter higher tiers.
        </div>
      </div>

      {/* Earned Milestones */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Milestones
        </h3>

        {milestoneDetails.length === 0 && unEarnedMilestones.length > 0 && (
          <div className="text-sm text-gray-500">No milestones earned yet.</div>
        )}

        {/* Earned */}
        {milestoneDetails.map((m) => (
          <div
            key={m.id}
            className="flex items-center justify-between bg-gray-700 rounded px-3 py-2"
          >
            <div className="text-sm text-white">{formatCondition(m.condition)}</div>
            <div className="text-sm font-medium" style={{ color: PRESTIGE_COLOR }}>
              +{m.reward} SB
            </div>
          </div>
        ))}

        {/* Unearned (dimmed) */}
        {unEarnedMilestones.map((m) => (
          <div
            key={m.id}
            className="flex items-center justify-between bg-gray-700/50 rounded px-3 py-2 opacity-40"
          >
            <div className="text-sm text-gray-400">{formatCondition(m.condition)}</div>
            <div className="text-sm text-gray-500">+{m.reward} SB</div>
          </div>
        ))}
      </div>

      {/* Available Tiers */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Available Tiers
        </h3>

        {otherTiers.length === 0 && (
          <div className="text-sm text-gray-500">No other tiers available.</div>
        )}

        {otherTiers.map((tier) => {
          const canAfford = tier.sbToEnter <= state.strategyBlocks;
          const isConfirming = confirmingTierId === tier.id;

          return (
            <div
              key={tier.id}
              className="bg-gray-700 rounded p-3 space-y-2"
              style={canAfford ? { borderLeft: `3px solid ${PRESTIGE_COLOR}` } : { borderLeft: '3px solid #4B5563' }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm text-white font-medium">{tier.name}</div>
                  <div className="text-xs text-gray-400">
                    Product: {tier.productName}
                  </div>
                </div>
                <div
                  className="text-sm font-medium"
                  style={{ color: canAfford ? PRESTIGE_COLOR : '#6B7280' }}
                >
                  {tier.sbToEnter} SB
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-400">
                <span>Market Size: {tier.marketSize.toLocaleString()}</span>
                <span>Starting Cash: ${tier.startingCash.toLocaleString()}</span>
                <span>Cost Multiplier: {tier.costMultiplier}x</span>
                <span>Competitors: {tier.competitorCount}</span>
                <span>Earnable SB: {tier.sbEarnable}</span>
                <span>KBF Ceiling: {tier.kbfCeiling}</span>
              </div>

              {canAfford && !isConfirming && (
                <button
                  onClick={() => handlePrestigeClick(tier.id)}
                  className="w-full px-3 py-2 rounded text-sm font-medium text-black mt-1"
                  style={{ backgroundColor: PRESTIGE_COLOR }}
                >
                  Prestige to {tier.name}
                </button>
              )}

              {canAfford && isConfirming && (
                <div className="space-y-2 mt-1">
                  <div className="bg-gray-800 rounded p-2 text-xs space-y-1">
                    <div className="text-yellow-400 font-medium">Are you sure?</div>
                    <div className="text-gray-400">
                      This will reset your cash, factory, warehouse, staff, marketing,
                      R&D, sales channels, buildings, and grid zones.
                    </div>
                    <div className="text-gray-400">
                      <span className="text-white">Keeps:</span> Strategy Blocks (minus {tier.sbToEnter} cost),
                      completed courses, unlocked tiers, total prestiges.
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handlePrestigeClick(tier.id)}
                      className="flex-1 px-3 py-2 rounded text-sm font-bold text-black"
                      style={{ backgroundColor: PRESTIGE_COLOR }}
                    >
                      Confirm Prestige
                    </button>
                    <button
                      onClick={handleCancel}
                      className="px-3 py-2 rounded text-sm bg-gray-600 hover:bg-gray-500 text-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {!canAfford && (
                <div className="text-xs text-gray-500 mt-1">
                  Need {tier.sbToEnter - state.strategyBlocks} more Strategy Blocks
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* What resets / persists */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-2 text-xs">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Prestige Reset Info
        </h3>
        <div>
          <span className="text-red-400 font-medium">Resets: </span>
          <span className="text-gray-400">
            Cash, factory, warehouse, logistics, staff, marketing channels, R&D projects,
            sales channels, biz dev deals, buildings, grid zones, market share, awareness,
            brand equity, investments, debts, IPO status.
          </span>
        </div>
        <div>
          <span style={{ color: PRESTIGE_COLOR }} className="font-medium">
            Persists:{' '}
          </span>
          <span className="text-gray-400">
            Strategy Blocks (minus entry cost), completed courses, unlocked tier list,
            prestige count, dismissed tooltips.
          </span>
        </div>
      </div>
    </div>
  );
}

/** Format a milestone condition string for display */
function formatCondition(condition: string): string {
  return condition
    .replace('marketShare >= ', 'Market Share >= ')
    .replace('isPublic === true', 'Go Public (IPO)')
    .replace('totalRevenue >= ', 'Total Revenue >= $')
    .replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1,');
}
