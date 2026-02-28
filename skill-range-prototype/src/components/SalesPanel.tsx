import type { GameState, BizDevDeal } from '../game/types';
import { SALES_CHANNELS, KBF_LABELS } from '../game/config';

const SALES_COLOR = '#E67E22';

interface SalesPanelProps {
  state: GameState;
  playerLevel: number;
}

function StageBadge({ stage }: { stage: BizDevDeal['stage'] }) {
  const colors: Record<string, { bg: string; text: string }> = {
    available:   { bg: '#1a3a1a', text: '#4AD9A5' },
    pitching:    { bg: '#3a3a1a', text: '#D9B44A' },
    negotiating: { bg: '#3a2a1a', text: '#E67E22' },
    active:      { bg: '#1a2a3a', text: '#4A90D9' },
    expired:     { bg: '#2a1a1a', text: '#666' },
  };
  const c = colors[stage] || colors.expired;
  return (
    <span
      className="px-2 py-0.5 rounded text-xs font-medium uppercase"
      style={{ backgroundColor: c.bg, color: c.text }}
    >
      {stage}
    </span>
  );
}

export default function SalesPanel({ state, playerLevel }: SalesPanelProps) {
  // Merge config with state for display
  const channelsWithConfig = state.salesChannels.map((ch) => {
    const config = SALES_CHANNELS.find((sc) => sc.id === ch.channel);
    return { ...ch, config };
  });

  const unlockedChannels = channelsWithConfig.filter(
    (ch) => ch.unlocked && ch.config && ch.config.unlockLevel <= playerLevel
  );

  const totalSalesCapacity = unlockedChannels
    .filter((ch) => ch.active)
    .reduce((sum, ch) => sum + ch.volumeCapacity, 0);

  const bizDevUnlocked = playerLevel >= 14;
  const availableDeals = state.bizDevDeals.filter((d) => d.stage === 'available');
  const activeDeals = state.bizDevDeals.filter((d) => d.stage === 'active');
  const inProgressDeals = state.bizDevDeals.filter(
    (d) => d.stage === 'pitching' || d.stage === 'negotiating'
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <h2 className="text-lg font-bold" style={{ color: SALES_COLOR }}>
        Sales
      </h2>

      {/* Sales Channels */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Sales Channels
        </h3>

        {unlockedChannels.length === 0 && (
          <div className="text-sm text-gray-500">No sales channels unlocked yet.</div>
        )}

        <div className="space-y-2">
          {unlockedChannels.map((ch) => (
            <div
              key={ch.channel}
              className="flex items-center justify-between bg-gray-700 rounded p-3"
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm text-white font-medium">
                  {ch.config?.name || ch.channel}
                </div>
                <div className="flex gap-4 text-xs text-gray-400 mt-1">
                  <span>Conv: {Math.round(ch.conversionRate * 100)}%</span>
                  <span>Margin: {Math.round(ch.marginMultiplier * 100)}%</span>
                  <span>Cap: {ch.volumeCapacity.toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 ml-3">
                <span className="text-xs text-gray-500">
                  {ch.active ? 'Active' : 'Inactive'}
                </span>
                <div
                  className="w-10 h-5 rounded-full relative cursor-pointer transition-colors duration-200"
                  style={{
                    backgroundColor: ch.active ? SALES_COLOR : '#4B5563',
                  }}
                >
                  <div
                    className="w-4 h-4 rounded-full bg-white absolute top-0.5 transition-all duration-200"
                    style={{ left: ch.active ? '22px' : '2px' }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Total Sales Capacity */}
      <div className="bg-gray-800 rounded-lg p-4">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-400">Total Active Sales Capacity</span>
          <span className="text-lg font-bold text-white">
            {totalSalesCapacity.toLocaleString()}
            <span className="text-sm text-gray-500 font-normal ml-1">/ tick</span>
          </span>
        </div>
      </div>

      {/* Biz Dev Deals */}
      {bizDevUnlocked && (
        <div className="bg-gray-800 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
            Biz Dev Deals
          </h3>

          {state.bizDevDeals.length === 0 && (
            <div className="text-sm text-gray-500">No deals available right now.</div>
          )}

          {/* Available deals */}
          {availableDeals.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-gray-500 uppercase">Available</div>
              {availableDeals.map((deal) => (
                <DealCard key={deal.id} deal={deal} showActions />
              ))}
            </div>
          )}

          {/* In-progress deals */}
          {inProgressDeals.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-gray-500 uppercase">In Progress</div>
              {inProgressDeals.map((deal) => (
                <DealCard key={deal.id} deal={deal} />
              ))}
            </div>
          )}

          {/* Active deals */}
          {activeDeals.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-gray-500 uppercase">Active Deals</div>
              {activeDeals.map((deal) => (
                <DealCard key={deal.id} deal={deal} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DealCard({
  deal,
  showActions = false,
}: {
  deal: BizDevDeal;
  showActions?: boolean;
}) {
  const progressPct = deal.ticksToClose > 0
    ? Math.min((deal.progressTicks / deal.ticksToClose) * 100, 100)
    : 0;

  return (
    <div className="bg-gray-700 rounded p-3 space-y-2">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="text-sm text-white font-medium">{deal.name}</div>
          <div className="text-xs text-gray-400 mt-0.5">{deal.description}</div>
        </div>
        <StageBadge stage={deal.stage} />
      </div>

      {/* Progress bar for non-available deals */}
      {deal.stage !== 'available' && deal.stage !== 'expired' && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-500">
            <span>Progress</span>
            <span>{deal.progressTicks} / {deal.ticksToClose} ticks</span>
          </div>
          <div className="w-full h-2 bg-gray-600 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%`, backgroundColor: SALES_COLOR }}
            />
          </div>
        </div>
      )}

      {/* Requirements */}
      <div className="text-xs text-gray-400">
        <span className="text-gray-500">Requires: </span>
        {deal.requirements.kbfIndex !== undefined && deal.requirements.kbfMin !== undefined && (
          <span>{KBF_LABELS[deal.requirements.kbfIndex]} &ge; {deal.requirements.kbfMin} </span>
        )}
        {deal.requirements.minMarketShare !== undefined && (
          <span>Market Share &ge; {Math.round(deal.requirements.minMarketShare * 100)}%</span>
        )}
        {!deal.requirements.kbfIndex && !deal.requirements.minMarketShare && (
          <span>None</span>
        )}
      </div>

      {/* Rewards */}
      <div className="text-xs">
        <span className="text-gray-500">Rewards: </span>
        <span style={{ color: SALES_COLOR }}>
          {deal.rewards.volumeBonus && `+${deal.rewards.volumeBonus.toLocaleString()} volume `}
          {deal.rewards.costReduction && `-${Math.round(deal.rewards.costReduction * 100)}% cost `}
          {deal.rewards.brandBoost && `+${deal.rewards.brandBoost} brand `}
        </span>
      </div>

      {/* Action buttons for available deals */}
      {showActions && (
        <div className="flex gap-2 pt-1">
          <button
            className="px-3 py-1 rounded text-sm font-medium text-white"
            style={{ backgroundColor: SALES_COLOR }}
          >
            Accept
          </button>
          <button className="px-3 py-1 rounded text-sm bg-gray-600 hover:bg-gray-500 text-gray-300">
            Reject
          </button>
        </div>
      )}
    </div>
  );
}
