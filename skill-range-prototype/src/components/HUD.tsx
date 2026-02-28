// ============================================================
// HUD.tsx — Minimal overlay HUD for idle layout.
// Menu button, product name, rates, cash, demand bar.
// Semi-transparent gradient, pointer-events-none container.
// Speed/pause controls moved to MenuSheet.
// ============================================================

import type { GameState } from '../game/types';
import { TIER_CONFIGS } from '../game/config';

interface Props {
  state: GameState;
  onOpenMenu: () => void;
}

function formatCash(value: number): string {
  if (value < 0) return '-$' + Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (value >= 1_000_000) return '$' + (value / 1_000_000).toFixed(1) + 'M';
  if (value >= 100_000) return '$' + (value / 1_000).toFixed(0) + 'K';
  return '$' + value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export default function HUD({ state, onOpenMenu }: Props) {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const level = state.playerLevel;

  const showSB = state.strategyBlocks > 0 || level >= 5;
  const showRates = level >= 1;

  const productionRate = state.factory.activeLines * state.factory.capacityPerTick;
  const salesRate = Math.min(state.demandPerTick, state.warehouse.finishedGoods);

  return (
    <div
      className="pointer-events-none"
      style={{
        background: 'linear-gradient(to bottom, rgba(17,24,39,0.85) 0%, rgba(17,24,39,0.4) 70%, transparent 100%)',
      }}
    >
      {/* Top row: menu, product name, rates, cash */}
      <div className="flex items-center gap-3 px-3 pt-2 pb-1 text-sm">
        {/* Menu button — top left */}
        <button
          onClick={onOpenMenu}
          className="pointer-events-auto w-9 h-9 flex items-center justify-center rounded-lg bg-gray-800/70 hover:bg-gray-700/80 text-gray-300 hover:text-gray-100 transition-colors text-lg"
        >
          ☰
        </button>

        {/* Product name */}
        <span className="text-gray-300 font-medium text-xs">
          {tierConfig?.productName ?? 'Product'}
        </span>

        {/* Rates */}
        {showRates && (
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block" />
              <span className="text-blue-300">{productionRate}/tick</span>
            </span>
            <span className="flex items-center gap-1 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
              <span className="text-green-300">{salesRate.toFixed(1)}/tick</span>
            </span>
          </div>
        )}

        <div className="flex-1" />

        {/* Cash */}
        <span className="pointer-events-auto text-sm font-bold tabular-nums" style={{ color: '#D9B44A' }}>
          {formatCash(state.cash)}
        </span>

        {/* Strategy Blocks */}
        {showSB && (
          <span className="text-xs font-semibold tabular-nums" style={{ color: '#00E5FF' }}>
            {state.strategyBlocks} SB
          </span>
        )}
      </div>

      {/* Demand / awareness bar — full width, thin */}
      {level >= 1 && (
        <div className="px-3 pb-2">
          <div className="h-1 rounded-full bg-gray-700/50 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(state.awareness, 100)}%`,
                backgroundColor: '#D94A8A',
              }}
            />
          </div>
        </div>
      )}

      {/* Paused indicator */}
      {state.paused && (
        <div className="pointer-events-auto flex justify-center pb-1">
          <span className="px-3 py-0.5 text-xs font-medium bg-red-900/60 text-red-300 rounded-full">
            PAUSED
          </span>
        </div>
      )}
    </div>
  );
}
