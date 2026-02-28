import type { GameState } from '../game/types';
import { SEGMENTS, KBF_LABELS, TIER_CONFIGS } from '../game/config';

interface ReportsPanelProps {
  state: GameState;
}

const KBF_COLORS = ['#4A90D9', '#D94A8A', '#4AD9A5', '#D9B44A', '#E67E22'];

export default function ReportsPanel({ state }: ReportsPanelProps) {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const playerSharePct = Math.round(state.marketShare * 100);
  const competitorShares = state.competitors.map((c) => ({
    name: c.name,
    share: Math.round(c.marketShare * 100),
  }));

  // Revenue per tick estimate (rough)
  const revenuePerTick =
    state.marketShare * (state.awareness / 100) * (tierConfig.marketSize / 100) * state.product.price;
  const costPerTick =
    state.marketShare * (state.awareness / 100) * (tierConfig.marketSize / 100) * state.product.costToProduce;
  const profitMargin = revenuePerTick > 0 ? ((revenuePerTick - costPerTick) / revenuePerTick) * 100 : 0;

  // Max share for bar scaling
  const allShares = [playerSharePct, ...competitorShares.map((c) => c.share)];
  const maxShare = Math.max(...allShares, 1);

  return (
    <div className="space-y-4">
      {/* Header */}
      <h2 className="text-lg font-bold text-gray-100">Market Reports</h2>

      {/* Market Overview */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Market Overview
        </h3>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="text-gray-400">Total Market Size</div>
          <div className="text-white font-medium">
            {tierConfig.marketSize.toLocaleString()} units
          </div>
          <div className="text-gray-400">Your Share</div>
          <div className="text-white font-medium">{playerSharePct}%</div>
          <div className="text-gray-400">Awareness</div>
          <div className="text-white font-medium">{Math.round(state.awareness)}%</div>
          <div className="text-gray-400">Demand / Tick</div>
          <div className="text-white font-medium">{Math.round(state.demandPerTick).toLocaleString()}</div>
        </div>

        {/* Market Share Bar Chart */}
        <div className="space-y-2 pt-2 border-t border-gray-700">
          <div className="text-xs text-gray-500 uppercase">Market Share Distribution</div>

          {/* Player bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-white font-medium">You</span>
              <span className="text-white">{playerSharePct}%</span>
            </div>
            <div className="w-full h-4 bg-gray-700 rounded overflow-hidden">
              <div
                className="h-full rounded transition-all duration-500"
                style={{
                  width: `${(playerSharePct / maxShare) * 100}%`,
                  backgroundColor: '#4AD9A5',
                  minWidth: playerSharePct > 0 ? '4px' : '0',
                }}
              />
            </div>
          </div>

          {/* Competitor bars */}
          {competitorShares.map((c, i) => (
            <div key={c.name} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">{c.name}</span>
                <span className="text-gray-400">{c.share}%</span>
              </div>
              <div className="w-full h-4 bg-gray-700 rounded overflow-hidden">
                <div
                  className="h-full rounded transition-all duration-500"
                  style={{
                    width: `${(c.share / maxShare) * 100}%`,
                    backgroundColor: archetypeColor(state.competitors[i]?.archetype),
                    minWidth: c.share > 0 ? '4px' : '0',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Segments */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Customer Segments
        </h3>

        <div className="space-y-3">
          {SEGMENTS.map((seg) => {
            // Find top 2 KBF weights for this segment
            const indexedWeights = seg.kbfWeights.map((w, i) => ({ w, i }));
            indexedWeights.sort((a, b) => b.w - a.w);
            const topKbfs = indexedWeights.slice(0, 2);

            return (
              <div key={seg.name} className="bg-gray-700 rounded p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-white font-medium">{seg.name}</span>
                  <span className="text-xs text-gray-400">{Math.round(seg.pct * 100)}% of market</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="text-xs bg-gray-600 rounded px-2 py-0.5 text-gray-300">
                    Price Sensitivity: {Math.abs(seg.priceWeight * 100).toFixed(1)}
                  </div>
                  {topKbfs.map(({ w, i }) => (
                    <div
                      key={i}
                      className="text-xs rounded px-2 py-0.5"
                      style={{
                        backgroundColor: `${KBF_COLORS[i]}20`,
                        color: KBF_COLORS[i],
                      }}
                    >
                      {KBF_LABELS[i]}: {(w * 100).toFixed(0)}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Revenue Summary */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Revenue Summary
        </h3>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="text-gray-400">Total Revenue (All Time)</div>
          <div className="text-white font-medium">${state.totalRevenue.toLocaleString()}</div>
          <div className="text-gray-400">Revenue / Tick (Est.)</div>
          <div className="text-white font-medium">
            ${Math.round(revenuePerTick).toLocaleString()}
          </div>
          <div className="text-gray-400">Cost / Tick (Est.)</div>
          <div className="text-white font-medium">
            ${Math.round(costPerTick).toLocaleString()}
          </div>
          <div className="text-gray-400">Profit Margin</div>
          <div
            className="font-medium"
            style={{ color: profitMargin >= 0 ? '#4AD9A5' : '#F45532' }}
          >
            {profitMargin.toFixed(1)}%
          </div>
        </div>

        {/* Profit bar */}
        <div className="pt-2 border-t border-gray-700">
          <div className="text-xs text-gray-500 mb-1">Margin Breakdown</div>
          <div className="w-full h-6 bg-gray-700 rounded overflow-hidden flex">
            {revenuePerTick > 0 && (
              <>
                <div
                  className="h-full flex items-center justify-center text-xs text-black font-medium"
                  style={{
                    width: `${Math.max(100 - Math.abs(profitMargin), 0)}%`,
                    backgroundColor: '#F45532',
                    minWidth: costPerTick > 0 ? '20px' : '0',
                  }}
                >
                  {costPerTick > 0 ? 'Cost' : ''}
                </div>
                <div
                  className="h-full flex items-center justify-center text-xs text-black font-medium"
                  style={{
                    width: `${Math.max(profitMargin, 0)}%`,
                    backgroundColor: '#4AD9A5',
                    minWidth: profitMargin > 0 ? '20px' : '0',
                  }}
                >
                  {profitMargin > 5 ? 'Profit' : ''}
                </div>
              </>
            )}
            {revenuePerTick <= 0 && (
              <div className="h-full w-full flex items-center justify-center text-xs text-gray-500">
                No revenue data
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Competitor Intelligence */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Competitor Intelligence
        </h3>

        <div className="space-y-3">
          {state.competitors.map((comp) => (
            <div
              key={comp.id}
              className="bg-gray-700 rounded p-3 space-y-2"
              style={{ borderLeft: `3px solid ${archetypeColor(comp.archetype)}` }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm text-white font-medium">{comp.name}</span>
                  <span
                    className="ml-2 px-2 py-0.5 rounded text-xs uppercase"
                    style={{
                      backgroundColor: `${archetypeColor(comp.archetype)}20`,
                      color: archetypeColor(comp.archetype),
                    }}
                  >
                    {comp.archetype.replace('_', ' ')}
                  </span>
                </div>
                <span className="text-sm text-gray-400">
                  {Math.round(comp.marketShare * 100)}% share
                </span>
              </div>

              <div className="text-sm text-gray-400">
                Price: <span className="text-white">${comp.price.toLocaleString()}</span>
              </div>

              {/* KBF Bars */}
              <div className="space-y-1">
                {comp.kbfs.map((val, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-20 text-gray-500 text-right">{KBF_LABELS[i]}</span>
                    <div className="flex-1 h-2 bg-gray-600 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${val}%`,
                          backgroundColor: KBF_COLORS[i],
                        }}
                      />
                    </div>
                    <span className="w-6 text-gray-500 text-right">{Math.round(val)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Map competitor archetype to a display color */
function archetypeColor(archetype?: string): string {
  switch (archetype) {
    case 'price_leader': return '#3B82F6';
    case 'premium':      return '#A855F7';
    case 'niche':        return '#22C55E';
    case 'balanced':     return '#EAB308';
    case 'aggressive':   return '#EF4444';
    default:             return '#6B7280';
  }
}
