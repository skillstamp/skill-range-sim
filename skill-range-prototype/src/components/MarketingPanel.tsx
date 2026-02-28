import type { GameState, MarketingChannelId } from '../game/types';
import { MARKETING_CHANNELS } from '../game/config';

interface MarketingPanelProps {
  state: GameState;
  onToggleMarketing: (channelId: MarketingChannelId) => void;
  playerLevel: number;
}

const MKTG_COLOR = '#D94A8A';

const MarketingPanel: React.FC<MarketingPanelProps> = ({
  state,
  onToggleMarketing,
  playerLevel,
}) => {
  const { marketingChannels, socialMedia, brandEquity, awareness } = state;

  // Only show channels that are unlocked at the player's current level
  const visibleChannels = marketingChannels.filter((ch) => {
    const config = MARKETING_CHANNELS.find((c) => c.id === ch.channel);
    return config && config.unlockLevel <= playerLevel;
  });

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: MKTG_COLOR }}
        />
        <h2 className="text-lg font-semibold text-gray-100">Marketing</h2>
      </div>

      {/* Awareness trend bar */}
      <div className="bg-gray-800 rounded-lg p-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-400">Awareness</span>
          <span
            className="text-lg font-bold"
            style={{ color: MKTG_COLOR }}
          >
            {awareness.toFixed(1)}%
          </span>
        </div>
        <div className="w-full h-4 bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(awareness, 100)}%`,
              backgroundColor: MKTG_COLOR,
              opacity: 0.8,
            }}
          />
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Decays without active marketing
        </p>
      </div>

      {/* Brand Equity */}
      <div className="bg-gray-800 rounded-lg p-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-400">Brand Equity</span>
          <span className="text-sm font-medium text-gray-200">
            {brandEquity.toFixed(1)} / 100
          </span>
        </div>
        <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(brandEquity, 100)}%`,
              backgroundColor: '#9B59B6',
            }}
          />
        </div>
      </div>

      {/* Marketing Channels */}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-gray-300">Channels</h3>
        {visibleChannels.map((ch) => {
          const config = MARKETING_CHANNELS.find((c) => c.id === ch.channel);
          if (!config) return null;
          const isPaid = config.costPerTick > 0;

          return (
            <div
              key={ch.channel}
              className="bg-gray-800 rounded-lg p-3 flex flex-col gap-2"
              style={{
                borderLeft: ch.active
                  ? `3px solid ${MKTG_COLOR}`
                  : '3px solid transparent',
              }}
            >
              <div className="flex justify-between items-center">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-200">
                    {config.name}
                  </span>
                  {isPaid && (
                    <span className="text-xs text-gray-500">
                      ${config.costPerTick.toLocaleString()}/tick
                    </span>
                  )}
                  {!isPaid && (
                    <span className="text-xs" style={{ color: '#4AD9A5' }}>
                      Free
                    </span>
                  )}
                </div>
                <button
                  onClick={() => onToggleMarketing(ch.channel)}
                  className={
                    ch.active
                      ? 'px-3 py-1 rounded text-sm transition-colors'
                      : 'px-3 py-1 rounded text-sm bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors'
                  }
                  style={
                    ch.active
                      ? {
                          backgroundColor: MKTG_COLOR,
                          color: '#fff',
                        }
                      : undefined
                  }
                >
                  {ch.active ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Budget slider for paid channels when active */}
              {isPaid && ch.active && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 w-12">Budget</span>
                  <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${
                          config.costPerTick > 0
                            ? Math.min(
                                (ch.budget / (config.costPerTick * 5)) * 100,
                                100
                              )
                            : 0
                        }%`,
                        backgroundColor: MKTG_COLOR,
                        opacity: 0.7,
                      }}
                    />
                  </div>
                  <span className="text-xs text-gray-400 w-16 text-right">
                    ${ch.budget.toLocaleString()}
                  </span>
                </div>
              )}

              {/* Efficiency display */}
              <div className="flex justify-between text-xs text-gray-500">
                <span>
                  Efficiency: {ch.efficiency.toFixed(2)}
                </span>
                <span>Level {ch.level}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Social Media section */}
      {playerLevel >= 2 && (
        <div className="bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">
            Social Media
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Followers</span>
              <span className="text-sm font-medium text-gray-200">
                {socialMedia.followers.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Engagement</span>
              <span className="text-sm font-medium text-gray-200">
                {(socialMedia.engagementRate * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Posts Today</span>
              <span className="text-sm font-medium text-gray-200">
                {socialMedia.postsToday}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Auto-Post</span>
              <span
                className="text-sm font-medium"
                style={{
                  color: socialMedia.autoPosting ? '#4AD9A5' : '#6B7280',
                }}
              >
                {socialMedia.autoPosting ? 'Active' : 'Off'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketingPanel;
