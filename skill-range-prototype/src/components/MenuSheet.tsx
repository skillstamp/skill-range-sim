// ============================================================
// MenuSheet.tsx — Hamburger menu replacing the 9-tab bar.
// Speed controls, system icon grid, save/load buttons.
// ============================================================

import type { GameState } from '../game/types';
import { isFeatureUnlocked } from '../game/ProgressionSystem';
import BottomSheet from './BottomSheet';

interface SystemDef {
  id: string;
  label: string;
  featureId: string | null; // null = always visible
  minLevel: number;
  color: string;
  icon: string;
}

const SYSTEM_DEFS: SystemDef[] = [
  { id: 'production', label: 'Production', featureId: null,             minLevel: 0,  color: '#4A90D9', icon: '🏭' },
  { id: 'product',    label: 'Product',    featureId: null,             minLevel: 0,  color: '#6B7DB3', icon: '📦' },
  { id: 'marketing',  label: 'Marketing',  featureId: 'wordOfMouth',   minLevel: 1,  color: '#D94A8A', icon: '📣' },
  { id: 'rd',         label: 'R&D',        featureId: 'rdLab',         minLevel: 4,  color: '#4AD9A5', icon: '🔬' },
  { id: 'staff',      label: 'Staff',      featureId: 'hiring',        minLevel: 5,  color: '#9B59B6', icon: '👥' },
  { id: 'finance',    label: 'Finance',    featureId: 'creditLine',    minLevel: 6,  color: '#D9B44A', icon: '💰' },
  { id: 'sales',      label: 'Sales',      featureId: 'salesChannels', minLevel: 8,  color: '#E67E22', icon: '🛒' },
  { id: 'reports',    label: 'Reports',    featureId: 'reports',       minLevel: 15, color: '#95A5A6', icon: '📊' },
  { id: 'prestige',   label: 'Prestige',   featureId: 'prestige',      minLevel: 22, color: '#00E5FF', icon: '⭐' },
];

interface MenuSheetProps {
  isOpen: boolean;
  onClose: () => void;
  state: GameState;
  onOpenSheet: (sheet: string) => void;
  onTogglePause: () => void;
  onSetSpeed: (speed: number) => void;
  onExportSave: () => void;
  onImportSave: () => void;
  onNewGame: () => void;
}

export default function MenuSheet({
  isOpen,
  onClose,
  state,
  onOpenSheet,
  onTogglePause,
  onSetSpeed,
  onExportSave,
  onImportSave,
  onNewGame,
}: MenuSheetProps) {
  const visibleSystems = SYSTEM_DEFS.filter(s =>
    s.featureId === null || isFeatureUnlocked(s.featureId, state.playerLevel)
  );

  const handleSystemTap = (systemId: string) => {
    onClose();
    // Small delay so close animation starts before sheet opens
    setTimeout(() => onOpenSheet(systemId), 100);
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Menu" accentColor="#95A5A6">
      {/* Speed controls */}
      <div className="flex items-center gap-2 mb-5">
        <span className="text-xs text-gray-500 mr-1">Speed</span>
        {[1, 2, 5].map(s => (
          <button
            key={s}
            onClick={() => onSetSpeed(s)}
            className={`
              px-3 py-1.5 text-sm rounded-lg font-medium transition-colors
              ${state.speed === s
                ? 'bg-gray-600 text-gray-100'
                : 'bg-gray-800 text-gray-400 hover:text-gray-200'
              }
            `}
          >
            {s}x
          </button>
        ))}
        <button
          onClick={onTogglePause}
          className={`
            px-3 py-1.5 text-sm rounded-lg font-medium transition-colors
            ${state.paused
              ? 'bg-red-900/60 text-red-300'
              : 'bg-gray-800 text-gray-400 hover:text-gray-200'
            }
          `}
        >
          {state.paused ? '▶ Resume' : '⏸ Pause'}
        </button>
        <div className="flex-1" />
        <span className="text-xs text-gray-600 tabular-nums">Tick {state.tick.toLocaleString()}</span>
      </div>

      {/* System grid */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        {visibleSystems.map(system => {
          const isNew = state.recentUnlocks.includes(system.featureId ?? '');
          return (
            <button
              key={system.id}
              onClick={() => handleSystemTap(system.id)}
              className="relative flex flex-col items-center gap-1.5 p-3 rounded-xl bg-gray-800/80 hover:bg-gray-700/80 transition-colors"
            >
              <span className="text-2xl">{system.icon}</span>
              <span className="text-xs font-medium text-gray-300">{system.label}</span>
              {/* Accent dot */}
              <div className="absolute top-2 right-2 w-2 h-2 rounded-full" style={{ backgroundColor: system.color }} />
              {/* New badge */}
              {isNew && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-[9px] font-bold bg-cyan-500 text-gray-900 rounded-full animate-pulse">
                  NEW
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Save / Load / New */}
      <div className="border-t border-gray-800 pt-4 flex gap-2">
        <button
          onClick={onExportSave}
          className="flex-1 px-3 py-2 text-sm bg-gray-800 text-gray-400 hover:text-gray-200 rounded-lg border border-gray-700 transition-colors"
        >
          Export Save
        </button>
        <button
          onClick={onImportSave}
          className="flex-1 px-3 py-2 text-sm bg-gray-800 text-gray-400 hover:text-gray-200 rounded-lg border border-gray-700 transition-colors"
        >
          Import Save
        </button>
        <button
          onClick={onNewGame}
          className="flex-1 px-3 py-2 text-sm bg-gray-800 text-red-400 hover:text-red-300 rounded-lg border border-gray-700 transition-colors"
        >
          New Game
        </button>
      </div>
    </BottomSheet>
  );
}
