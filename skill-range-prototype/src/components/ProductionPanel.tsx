import { useState } from 'react';
import type { GameState } from '../game/types';
import { FACTORY_COSTS, WAREHOUSE_COSTS, FACTORY_CAPACITY_PER_TIER, WAREHOUSE_CAPACITY_PER_TIER, TIER_CONFIGS } from '../game/config';

const PRODUCTION_COLOR = '#4A90D9';

interface ProductionPanelProps {
  state: GameState;
  onBuyInputs: (amount: number) => void;
  onUpgradeFactory: () => void;
  onUpgradeWarehouse: () => void;
  playerLevel: number;
}

export default function ProductionPanel({
  state,
  onBuyInputs,
  onUpgradeFactory,
  onUpgradeWarehouse,
  playerLevel,
}: ProductionPanelProps) {
  const [buyAmount, setBuyAmount] = useState(10);

  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const costPerUnit = state.product.costToProduce * 0.5;
  const totalBuyCost = buyAmount * costPerUnit;
  const maxAffordable = Math.floor(state.cash / costPerUnit);
  const warehouseRoom = state.warehouse.totalCapacity - state.warehouse.rawMaterials - state.warehouse.finishedGoods;
  const maxBuyable = Math.min(maxAffordable, warehouseRoom);

  const factoryUpgradeCost = state.factory.tier < FACTORY_COSTS.length - 1
    ? FACTORY_COSTS[state.factory.tier + 1] * tierConfig.costMultiplier
    : null;

  const warehouseUpgradeCost = state.warehouse.tier < WAREHOUSE_COSTS.length - 1
    ? WAREHOUSE_COSTS[state.warehouse.tier + 1] * tierConfig.costMultiplier
    : null;

  const nextFactoryCapacity = state.factory.tier < FACTORY_CAPACITY_PER_TIER.length - 1
    ? FACTORY_CAPACITY_PER_TIER[state.factory.tier + 1]
    : null;

  const nextWarehouseCapacity = state.warehouse.tier < WAREHOUSE_CAPACITY_PER_TIER.length - 1
    ? WAREHOUSE_CAPACITY_PER_TIER[state.warehouse.tier + 1]
    : null;

  const rawPct = state.warehouse.totalCapacity > 0
    ? (state.warehouse.rawMaterials / state.warehouse.totalCapacity) * 100
    : 0;
  const finishedPct = state.warehouse.totalCapacity > 0
    ? (state.warehouse.finishedGoods / state.warehouse.totalCapacity) * 100
    : 0;

  const loaderLabels = ['', 'Manual', 'Forklift', 'Automated'];
  const truckLabels = ['', 'Van', 'Box Truck', 'Semi'];

  function handleSetMax() {
    setBuyAmount(Math.max(0, maxBuyable));
  }

  function handleQuickBuy(amount: number) {
    setBuyAmount(Math.min(amount, maxBuyable));
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <h2 className="text-lg font-bold" style={{ color: PRODUCTION_COLOR }}>
        Production
      </h2>

      {/* Factory Section */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Factory</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="text-gray-400">Tier</div>
          <div className="text-white font-medium">{state.factory.tier}</div>
          <div className="text-gray-400">Production Lines</div>
          <div className="text-white font-medium">{state.factory.activeLines} / {state.factory.productionLines}</div>
          <div className="text-gray-400">Capacity / Tick</div>
          <div className="text-white font-medium">{state.factory.capacityPerTick.toLocaleString()}</div>
        </div>

        {playerLevel >= 3 && factoryUpgradeCost !== null && (
          <div className="pt-2 border-t border-gray-700">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-400">
                Upgrade to Tier {state.factory.tier + 1}
                {nextFactoryCapacity !== null && (
                  <span className="text-gray-500 ml-1">({nextFactoryCapacity}/tick)</span>
                )}
              </div>
              <button
                onClick={onUpgradeFactory}
                disabled={state.cash < factoryUpgradeCost || state.factory.tier >= tierConfig.maxFactoryTier}
                className="px-3 py-1 rounded text-sm bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ borderColor: PRODUCTION_COLOR, borderWidth: '1px' }}
              >
                ${factoryUpgradeCost.toLocaleString()}
              </button>
            </div>
            {state.factory.tier >= tierConfig.maxFactoryTier && (
              <div className="text-xs text-gray-500 mt-1">Max tier for this product</div>
            )}
          </div>
        )}
      </div>

      {/* Warehouse Section */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Warehouse</h3>
        <div className="text-sm text-gray-400 mb-1">
          Tier {state.warehouse.tier} &mdash; Capacity: {state.warehouse.totalCapacity.toLocaleString()}
        </div>

        {/* Raw Materials Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Raw Materials</span>
            <span>{state.warehouse.rawMaterials.toLocaleString()} / {state.warehouse.totalCapacity.toLocaleString()}</span>
          </div>
          <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(rawPct, 100)}%`, backgroundColor: '#4A90D9' }}
            />
          </div>
        </div>

        {/* Finished Goods Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Finished Goods</span>
            <span>{state.warehouse.finishedGoods.toLocaleString()} / {state.warehouse.totalCapacity.toLocaleString()}</span>
          </div>
          <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(finishedPct, 100)}%`, backgroundColor: '#27AE60' }}
            />
          </div>
        </div>

        {/* Combined usage indicator */}
        <div className="text-xs text-gray-500">
          Total used: {(state.warehouse.rawMaterials + state.warehouse.finishedGoods).toLocaleString()} / {state.warehouse.totalCapacity.toLocaleString()}
          {' '}({Math.round(rawPct + finishedPct)}%)
        </div>

        {playerLevel >= 2 && warehouseUpgradeCost !== null && (
          <div className="pt-2 border-t border-gray-700">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-400">
                Upgrade to Tier {state.warehouse.tier + 1}
                {nextWarehouseCapacity !== null && (
                  <span className="text-gray-500 ml-1">({nextWarehouseCapacity.toLocaleString()} cap)</span>
                )}
              </div>
              <button
                onClick={onUpgradeWarehouse}
                disabled={state.cash < warehouseUpgradeCost}
                className="px-3 py-1 rounded text-sm bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ borderColor: PRODUCTION_COLOR, borderWidth: '1px' }}
              >
                ${warehouseUpgradeCost.toLocaleString()}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Buy Inputs Section */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Buy Inputs</h3>

        <div className="text-xs text-gray-400">
          Cost per unit: ${costPerUnit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>

        {/* Quick buttons */}
        <div className="flex gap-2">
          {[10, 50, 100].map((amt) => (
            <button
              key={amt}
              onClick={() => handleQuickBuy(amt)}
              className="px-3 py-1 rounded text-sm bg-gray-700 hover:bg-gray-600 text-gray-300"
            >
              +{amt}
            </button>
          ))}
          <button
            onClick={handleSetMax}
            className="px-3 py-1 rounded text-sm bg-gray-700 hover:bg-gray-600 text-gray-300"
          >
            Max
          </button>
        </div>

        {/* Amount input */}
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={maxBuyable}
            value={buyAmount}
            onChange={(e) => setBuyAmount(Math.max(0, parseInt(e.target.value) || 0))}
            className="w-24 bg-gray-700 text-white px-2 py-1 rounded text-sm border border-gray-600 focus:outline-none focus:border-blue-500"
          />
          <span className="text-sm text-gray-400">units</span>
        </div>

        {/* Cost display + buy button */}
        <div className="flex items-center justify-between">
          <div className="text-sm">
            <span className="text-gray-400">Total: </span>
            <span
              className="font-medium"
              style={{ color: totalBuyCost > state.cash ? '#F45532' : '#fff' }}
            >
              ${totalBuyCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <button
            onClick={() => onBuyInputs(Math.min(buyAmount, maxBuyable))}
            disabled={buyAmount <= 0 || totalBuyCost > state.cash || warehouseRoom <= 0}
            className="px-4 py-1.5 rounded text-sm font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: PRODUCTION_COLOR }}
          >
            Buy
          </button>
        </div>

        {warehouseRoom <= 0 && (
          <div className="text-xs text-red-400">Warehouse full -- upgrade to buy more.</div>
        )}
      </div>

      {/* Logistics Section */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Logistics</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="text-gray-400">Loader</div>
          <div className="text-white font-medium">
            Tier {state.logistics.loaderTier} ({loaderLabels[state.logistics.loaderTier] || 'Unknown'})
          </div>
          <div className="text-gray-400">Truck</div>
          <div className="text-white font-medium">
            Tier {state.logistics.truckTier} ({truckLabels[state.logistics.truckTier] || 'Unknown'})
          </div>
          <div className="text-gray-400">Fleet Size</div>
          <div className="text-white font-medium">{state.logistics.fleetSize}</div>
          <div className="text-gray-400">Shipment Capacity</div>
          <div className="text-white font-medium">{state.logistics.shipmentCapacity.toLocaleString()} / tick</div>
          <div className="text-gray-400">Shipping Cost</div>
          <div className="text-white font-medium">
            ${state.logistics.costPerUnit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / unit
          </div>
        </div>
      </div>
    </div>
  );
}
