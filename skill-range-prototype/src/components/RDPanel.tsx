import type { GameState } from '../game/types';
import { KBF_LABELS, TIER_CONFIGS, kbfUpgradeCost } from '../game/config';

interface RDPanelProps {
  state: GameState;
  onToggleRD: (kbfIndex: number) => void;
}

const RD_COLOR = '#4AD9A5';

const RDPanel: React.FC<RDPanelProps> = ({ state, onToggleRD }) => {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const { rdProjects, product } = state;

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: RD_COLOR }}
          />
          <h2 className="text-lg font-semibold text-gray-100">R&D Lab</h2>
        </div>
        <span className="text-xs text-gray-500">
          Tier {state.rdTier}
        </span>
      </div>

      {/* R&D Projects — one per KBF */}
      <div className="flex flex-col gap-3">
        {rdProjects.map((project) => {
          const kbfIndex = project.targetKbfIndex;
          const label = KBF_LABELS[kbfIndex] ?? `KBF ${kbfIndex}`;
          const currentValue = product.kbfs[kbfIndex] ?? 0;
          const ceiling = tierConfig.kbfCeiling;
          const atCeiling = currentValue >= ceiling;
          const cost = kbfUpgradeCost(currentValue, tierConfig.costMultiplier);

          return (
            <div
              key={kbfIndex}
              className="bg-gray-800 rounded-lg p-4"
              style={{
                borderLeft: project.active
                  ? `3px solid ${RD_COLOR}`
                  : '3px solid transparent',
              }}
            >
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-200">
                    {label}
                  </span>
                  <span className="text-xs text-gray-500">
                    {currentValue} / {ceiling}
                  </span>
                </div>
                <button
                  onClick={() => onToggleRD(kbfIndex)}
                  disabled={atCeiling}
                  className={
                    !project.active && !atCeiling
                      ? 'px-3 py-1 rounded text-sm bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors'
                      : 'px-3 py-1 rounded text-sm transition-colors'
                  }
                  style={{
                    backgroundColor: project.active
                      ? RD_COLOR
                      : undefined,
                    color: project.active ? '#111' : '#9CA3AF',
                    opacity: atCeiling ? 0.4 : 1,
                    cursor: atCeiling ? 'not-allowed' : 'pointer',
                  }}
                >
                  {atCeiling
                    ? 'Maxed'
                    : project.active
                    ? 'Active'
                    : 'Start'}
                </button>
              </div>

              {/* Progress bar toward next KBF point */}
              <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${Math.min(project.progress, 100)}%`,
                    backgroundColor: project.active ? RD_COLOR : '#6B7280',
                  }}
                />
              </div>

              <div className="flex justify-between text-xs text-gray-500">
                <span>
                  Progress: {project.progress.toFixed(1)}%
                </span>
                <span>
                  Speed: {project.speed.toFixed(2)}/tick
                </span>
              </div>

              {!atCeiling && (
                <div className="mt-1 text-xs text-gray-500">
                  Cost for next point:{' '}
                  <span className="text-gray-400">
                    ${cost.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary footer */}
      <div className="bg-gray-800 rounded-lg p-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Active projects</span>
          <span
            className="font-medium"
            style={{ color: RD_COLOR }}
          >
            {rdProjects.filter((p) => p.active).length} / {rdProjects.length}
          </span>
        </div>
        <div className="flex justify-between text-sm mt-1">
          <span className="text-gray-400">KBF ceiling (this tier)</span>
          <span className="text-gray-200">{tierConfig.kbfCeiling}</span>
        </div>
      </div>
    </div>
  );
};

export default RDPanel;
