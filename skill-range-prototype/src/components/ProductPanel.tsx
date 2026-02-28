import type { GameState } from '../game/types';
import { KBF_LABELS, TIER_CONFIGS, kbfUpgradeCost } from '../game/config';

interface ProductPanelProps {
  state: GameState;
  onSetPrice: (price: number) => void;
  playerLevel: number;
}

const ProductPanel: React.FC<ProductPanelProps> = ({ state, onSetPrice, playerLevel }) => {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const { product, competitors } = state;
  const margin = product.price - product.costToProduce;
  const marginPct = product.price > 0 ? ((margin / product.price) * 100).toFixed(1) : '0.0';
  const maxPrice = tierConfig.basePrice * 5;

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: '#4A90D9' }}
        />
        <h2 className="text-lg font-semibold text-gray-100">
          {product.name}
        </h2>
      </div>

      {/* Price Slider — always visible */}
      <div className="bg-gray-800 rounded-lg p-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-400">Price</span>
          <span className="text-lg font-bold text-gray-100">
            ${product.price.toLocaleString()}
          </span>
        </div>
        <input
          type="range"
          min={1}
          max={maxPrice}
          step={1}
          value={product.price}
          onChange={(e) => onSetPrice(Number(e.target.value))}
          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>$1</span>
          <span>${maxPrice.toLocaleString()}</span>
        </div>
        <div className="flex justify-between mt-3 text-sm">
          <div className="text-gray-400">
            Cost to produce:{' '}
            <span className="text-gray-200">
              ${product.costToProduce.toLocaleString()}
            </span>
          </div>
          <div className="text-gray-400">
            Margin:{' '}
            <span
              className="font-medium"
              style={{ color: margin > 0 ? '#4AD9A5' : '#F45532' }}
            >
              ${margin.toLocaleString()} ({marginPct}%)
            </span>
          </div>
        </div>
      </div>

      {/* KBF Bars — level 4+ */}
      {playerLevel >= 4 && (
        <div className="bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">
            Key Buying Factors
          </h3>
          <div className="flex flex-col gap-3">
            {KBF_LABELS.map((label, i) => {
              const value = product.kbfs[i];
              const ceiling = tierConfig.kbfCeiling;
              const pct = ceiling > 0 ? (value / ceiling) * 100 : 0;
              const upgradeCost = kbfUpgradeCost(
                value,
                tierConfig.costMultiplier
              );

              return (
                <div key={label}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-gray-300">{label}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-gray-400">
                        {value} / {ceiling}
                      </span>
                      <span className="text-xs text-gray-500">
                        Next: ${upgradeCost.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(pct, 100)}%`,
                        backgroundColor: '#4AD9A5',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Competitor Table — level 1+ */}
      {playerLevel >= 1 && (
        <div className="bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">
            Market Competition
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-left">
                  <th className="pb-2 pr-4 font-medium">Name</th>
                  <th className="pb-2 pr-4 font-medium text-right">Price</th>
                  <th className="pb-2 font-medium text-right">Share</th>
                </tr>
              </thead>
              <tbody>
                {/* Player row */}
                <tr
                  className="border-t border-gray-700"
                  style={{ backgroundColor: 'rgba(74, 144, 217, 0.1)' }}
                >
                  <td className="py-2 pr-4">
                    <span
                      className="font-medium"
                      style={{ color: '#4A90D9' }}
                    >
                      You ({product.name})
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-right text-gray-200">
                    ${product.price.toLocaleString()}
                  </td>
                  <td className="py-2 text-right font-medium text-gray-200">
                    {(state.marketShare * 100).toFixed(1)}%
                  </td>
                </tr>
                {/* Competitor rows */}
                {competitors.map((comp) => (
                  <tr
                    key={comp.id}
                    className="border-t border-gray-700"
                  >
                    <td className="py-2 pr-4 text-gray-300">
                      {comp.name}
                      <span className="ml-2 text-xs text-gray-500">
                        {comp.archetype.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-right text-gray-300">
                      ${comp.price.toLocaleString()}
                    </td>
                    <td className="py-2 text-right text-gray-400">
                      {(comp.marketShare * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cost to Produce display */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-300 mb-2">
          Cost Breakdown
        </h3>
        <div className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Base production cost</span>
            <span className="text-gray-200">
              ${tierConfig.baseCostToProduce.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Tier multiplier</span>
            <span className="text-gray-200">{tierConfig.costMultiplier}x</span>
          </div>
          <div className="flex justify-between border-t border-gray-700 pt-1 mt-1">
            <span className="text-gray-300 font-medium">
              Cost to produce
            </span>
            <span className="text-gray-100 font-medium">
              ${product.costToProduce.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductPanel;
