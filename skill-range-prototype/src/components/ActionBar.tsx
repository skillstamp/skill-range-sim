// ============================================================
// ActionBar.tsx — Progressive reveal: Sell → Produce → Buy Inputs
//
// Player starts with a full warehouse of finished goods.
// Phase 1: Only "Sell" visible. Cash goes up, inventory drains.
// Phase 2: Inventory low → "Produce" appears. Player discovers production.
// Phase 3: Raw materials empty → "Buy Inputs" appears. Full cycle learned.
//
// Each mechanic reveals itself through scarcity, not through tutorial.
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

  // --- Progressive reveal state ---
  // "Produce" appears once the player has ever had 0 finished goods (inventory crisis)
  // "Buy Inputs" appears once the player has ever tapped Produce with 0 raw materials
  // We track this via game state: if totalUnitsSold > 0 and finishedGoods are low, they've been selling
  const finishedLow = state.warehouse.finishedGoods <= state.warehouse.totalCapacity * 0.2;
  const finishedEmpty = state.warehouse.finishedGoods === 0;
  const rawEmpty = state.warehouse.rawMaterials === 0;

  // Show Produce once finished goods start running low (< 20% capacity)
  // Always show if player has ever produced (totalUnitsSold > 0 means game is past intro)
  const showProduce = finishedLow || state.totalUnitsSold > 0;

  // Show Buy Inputs once Produce is visible AND raw materials are empty
  // Or if they've already been buying (raw materials > 0 means they've used it before)
  const showBuyInputs = (showProduce && rawEmpty) || state.warehouse.rawMaterials > 0 || state.totalUnitsSold > 10;

  // --- Buy Inputs logic ---
  const inputCost = state.product.costToProduce * 0.5;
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

  // --- Sell logic ---
  const hasFinishedGoods = state.warehouse.finishedGoods > 0;
  const sellDisabled = !hasFinishedGoods;

  const handlePromoteTap = useCallback(() => {
    onDirectSell();
  }, [onDirectSell]);

  const soldPct = state.warehouse.totalCapacity > 0
    ? ((state.warehouse.totalCapacity - state.warehouse.finishedGoods - state.warehouse.rawMaterials) / state.warehouse.totalCapacity) * 100
    : 0;

  const promoteSubtext = !hasFinishedGoods
    ? 'No goods'
    : `${state.warehouse.finishedGoods} to sell`;

  // Count visible buttons for layout
  const visibleCount = 1 + (showProduce ? 1 : 0) + (showBuyInputs ? 1 : 0);

  return (
    <div className="bg-gradient-to-t from-gray-900 via-gray-900/95 to-gray-900/0 pt-6 pb-3 px-3">
      <div className="flex gap-2">
        {/* Buy Inputs — appears last (Phase 3) */}
        {showBuyInputs && (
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
            isNew={visibleCount === 3 && state.totalUnitsSold <= 15}
          />
        )}

        {/* Produce — appears second (Phase 2) */}
        {showProduce && (
          <ActionButton
            label="Produce"
            subtext={canProduce ? `${productionRate}/tick` : 'No inputs'}
            color="#4A90D9"
            progressPct={fgPct}
            disabled={!canProduce}
            onClick={onProduce}
            isNew={!showBuyInputs && finishedLow}
          />
        )}

        {/* Sell — always visible (Phase 1) */}
        <ActionButton
          label="Sell"
          subtext={promoteSubtext}
          color="#D94A8A"
          progressPct={soldPct}
          disabled={sellDisabled}
          onClick={handlePromoteTap}
          primary={visibleCount === 1}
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
  primary?: boolean;
  isNew?: boolean;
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
  primary,
  isNew,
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
        ${isNew ? 'animate-pulse' : ''}
      `}
      style={{
        backgroundColor: primary ? `${color}25` : `${color}15`,
        border: `1px solid ${primary ? `${color}60` : `${color}40`}`,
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
