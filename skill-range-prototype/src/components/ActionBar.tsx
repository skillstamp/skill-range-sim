// ============================================================
// ActionBar.tsx — 3 primary idle game buttons at the bottom.
// Buy Inputs (green), Produce (blue), Sell (pink).
// FIX: Renamed from "Promote" to "Sell". Removed confusing dual-mode behavior.
// ============================================================

import { useCallback, useRef } from 'react';
import type { GameState } from '../game/types';

interface ActionBarProps {
  state: GameState;
  onBuyInputs: (amount: number) => void;
  onProduce: () => void;
  onDirectSell: () => void;
}

function formatCash(value: number): string {
  if (value >= 1_000_000) return '$' + (value / 1_000_000).toFixed(1) + 'M';
  if (value >= 10_000) return '$' + (value / 1_000).toFixed(1) + 'K';
  return '$' + Math.round(value).toLocaleString();
}

export default function ActionBar({ state, onBuyInputs, onProduce, onDirectSell }: ActionBarProps) {
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- Buy Inputs logic ---
  // FIX: Use product.costToProduce (which may be modified by staff) instead of baseCostToProduce
  const inputCost = state.product.costToProduce * 0.5; // raw material cost per unit
  const warehouseSpace = state.warehouse.totalCapacity - state.warehouse.rawMaterials - state.warehouse.finishedGoods;
  const maxAffordable = Math.floor(state.cash / inputCost);
  const maxBuyable = Math.min(maxAffordable, warehouseSpace);
  const buyAmount = Math.min(10, maxBuyable);
  const buyDisabled = buyAmount <= 0;
  const rawPct = state.warehouse.totalCapacity > 0
    ? (state.warehouse.rawMaterials / state.warehouse.totalCapacity) * 100
    : 0;

  const handleBuyTap = useCallback(() => {
    if (!buyDisabled) onBuyInputs(buyAmount);
  }, [buyAmount, buyDisabled, onBuyInputs]);

  const handleBuyLongStart = useCallback(() => {
    longPressTimer.current = setTimeout(() => {
      if (maxBuyable > 0) onBuyInputs(maxBuyable);
      longPressTimer.current = null;
    }, 500);
  }, [maxBuyable, onBuyInputs]);

  const handleBuyLongEnd = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
      // Short press — buy standard amount
      handleBuyTap();
    }
  }, [handleBuyTap]);

  // --- Produce logic ---
  const productionRate = state.factory.activeLines * state.factory.capacityPerTick;
  const fgPct = state.warehouse.totalCapacity > 0
    ? (state.warehouse.finishedGoods / state.warehouse.totalCapacity) * 100
    : 0;
  const canProduce = state.warehouse.rawMaterials > 0 &&
    state.warehouse.finishedGoods < state.warehouse.totalCapacity;

  // --- Promote / Sell logic ---
  // PACING: The Promote button does ONE thing: sell goods directly.
  // Marketing channel activation happens through the marketing panel.
  // This keeps the core loop (Buy → Produce → Sell) crystal clear.
  const hasFinishedGoods = state.warehouse.finishedGoods > 0;
  const sellDisabled = !hasFinishedGoods;

  // FIX: Promote button now ALWAYS does direct sell. No confusing mode switching.
  const handlePromoteTap = useCallback(() => {
    onDirectSell();
  }, [onDirectSell]);

  const soldPct = state.warehouse.totalCapacity > 0
    ? ((state.warehouse.totalCapacity - state.warehouse.finishedGoods - state.warehouse.rawMaterials) / state.warehouse.totalCapacity) * 100
    : 0;

  // PACING: Simple subtext — just show what you have to sell
  const promoteSubtext = !hasFinishedGoods
    ? 'No goods'
    : `${state.warehouse.finishedGoods} to sell`;

  return (
    <div className="bg-gradient-to-t from-gray-900 via-gray-900/95 to-gray-900/0 pt-6 pb-3 px-3">
      <div className="flex gap-2">
        {/* Buy Inputs */}
        <ActionButton
          label="Buy Inputs"
          subtext={buyDisabled ? 'Full' : formatCash(buyAmount * inputCost)}
          color="#4AD9A5"
          progressPct={rawPct}
          disabled={buyDisabled}
          onMouseDown={handleBuyLongStart}
          onMouseUp={handleBuyLongEnd}
          onTouchStart={handleBuyLongStart}
          onTouchEnd={handleBuyLongEnd}
        />

        {/* Produce — tap to convert raw materials → finished goods */}
        <ActionButton
          label="Produce"
          subtext={canProduce ? `${productionRate}/tick` : 'No inputs'}
          color="#4A90D9"
          progressPct={fgPct}
          disabled={!canProduce}
          onClick={onProduce}
        />

        {/* PACING: Renamed from "Promote" to "Sell" — clear, actionable, no confusion */}
        <ActionButton
          label="Sell"
          subtext={promoteSubtext}
          color="#D94A8A"
          progressPct={soldPct}
          disabled={sellDisabled}
          onClick={handlePromoteTap}
        />
      </div>
    </div>
  );
}

// --- Individual action button ---
interface ActionButtonProps {
  label: string;
  subtext: string;
  color: string;
  progressPct: number;
  disabled: boolean;
  onClick?: () => void;
  onMouseDown?: () => void;
  onMouseUp?: () => void;
  onTouchStart?: () => void;
  onTouchEnd?: () => void;
}

function ActionButton({
  label,
  subtext,
  color,
  progressPct,
  disabled,
  onClick,
  onMouseDown,
  onMouseUp,
  onTouchStart,
  onTouchEnd,
}: ActionButtonProps) {
  return (
    <button
      className={`
        flex-1 rounded-xl px-3 py-2.5 text-left transition-all
        ${disabled
          ? 'opacity-40 cursor-not-allowed'
          : 'active:scale-95 cursor-pointer'
        }
      `}
      style={{
        backgroundColor: `${color}15`,
        border: `1px solid ${color}40`,
      }}
      disabled={disabled}
      onClick={onClick}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="text-sm font-semibold text-gray-100 leading-tight">{label}</div>
      <div className="text-xs mt-0.5 leading-tight" style={{ color }}>{subtext}</div>

      {/* Progress bar */}
      <div className="mt-1.5 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: `${color}20` }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.min(progressPct, 100)}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </button>
  );
}
