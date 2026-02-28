// ============================================================
// DebugPanel.tsx — Toggleable debug overlay showing live game state.
// Hidden by default. Toggle with backtick (`) key or the debug button.
// ============================================================

import { useState, useEffect } from 'react';
import type { GameState } from '../game/types';
import { TIER_CONFIGS, MARKETING_CHANNELS, KBF_LABELS } from '../game/config';

interface DebugPanelProps {
  state: GameState;
}

function fmt(n: number, decimals = 2): string {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (Math.abs(n) >= 10_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toFixed(decimals);
}

function pct(n: number): string {
  return (n * 100).toFixed(1) + '%';
}

export default function DebugPanel({ state }: DebugPanelProps) {
  const [visible, setVisible] = useState(false);

  // Toggle with backtick key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '`') {
        e.preventDefault();
        setVisible(v => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  if (!visible) {
    return (
      <button
        onClick={() => setVisible(true)}
        className="fixed bottom-2 right-2 z-[999] w-8 h-8 rounded-full bg-gray-800/50 text-gray-500 text-xs hover:bg-gray-700 hover:text-gray-300 transition-colors"
        title="Debug Panel (`)"
      >
        🐛
      </button>
    );
  }

  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const activeChannels = state.marketingChannels.filter(ch => ch.active && ch.unlocked);
  const mgrSalary = state.managers.reduce((sum, m) => sum + m.salary, 0) * tierConfig.costMultiplier;
  const wkrSalary = state.workers.length * 0.5 * tierConfig.costMultiplier; // WORKER_CONFIG.baseSalary
  const totalSalary = mgrSalary + wkrSalary;
  const totalDebt = state.debts.reduce((sum, d) => sum + d.balance, 0);
  const totalInvested = state.investments.reduce((sum, i) => sum + i.principal, 0);

  return (
    <div className="fixed top-0 right-0 z-[999] w-80 h-full overflow-y-auto bg-gray-950/95 border-l border-gray-700 text-xs font-mono text-gray-300 p-3 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-cyan-400">DEBUG PANEL</span>
        <button
          onClick={() => setVisible(false)}
          className="text-gray-500 hover:text-gray-300 px-2"
        >
          ✕
        </button>
      </div>

      {/* Meta */}
      <Section title="Meta">
        <Row label="Tick" value={state.tick.toLocaleString()} />
        <Row label="Speed" value={`${state.speed}x`} />
        <Row label="Paused" value={state.paused ? 'YES' : 'no'} color={state.paused ? '#F45532' : undefined} />
        <Row label="Level" value={String(state.playerLevel)} />
        <Row label="Tier" value={`${state.currentTierId} (${tierConfig.name})`} />
        <Row label="Prestiges" value={String(state.totalPrestiges)} />
        <Row label="SB" value={String(state.strategyBlocks)} color="#00E5FF" />
      </Section>

      {/* Economy */}
      <Section title="Economy">
        <Row label="Cash" value={`$${fmt(state.cash)}`} color="#D9B44A" />
        <Row label="Total Revenue" value={`$${fmt(state.totalRevenue)}`} />
        <Row label="Units Sold" value={state.totalUnitsSold.toLocaleString()} />
        <Row label="Market Share" value={pct(state.marketShare)} color={state.marketShare > 0.5 ? '#4AD9A5' : undefined} />
        <Row label="Demand/Tick" value={fmt(state.demandPerTick)} />
        <Row label="Awareness" value={fmt(state.awareness, 1)} color="#D94A8A" />
        <Row label="Brand Equity" value={fmt(state.brandEquity, 1)} />
      </Section>

      {/* Product */}
      <Section title="Product">
        <Row label="Price" value={`$${state.product.price}`} />
        <Row label="Cost to Produce" value={`$${fmt(state.product.costToProduce)}`} />
        <Row label="Input Cost" value={`$${fmt(state.product.costToProduce * 0.5)}`} />
        {state.product.kbfs.map((v, i) => (
          <Row key={i} label={`KBF: ${KBF_LABELS[i]}`} value={`${v.toFixed(1)} / ${tierConfig.kbfCeiling}`} />
        ))}
      </Section>

      {/* Production */}
      <Section title="Production">
        <Row label="Factory Tier" value={`${state.factory.tier} / ${tierConfig.maxFactoryTier}`} />
        <Row label="Lines" value={`${state.factory.activeLines} / ${state.factory.productionLines}`} />
        <Row label="Capacity/Tick" value={String(state.factory.capacityPerTick)} />
        <Row label="Raw Materials" value={`${state.warehouse.rawMaterials} / ${state.warehouse.totalCapacity}`} />
        <Row label="Finished Goods" value={`${state.warehouse.finishedGoods} / ${state.warehouse.totalCapacity}`} />
        <Row label="Warehouse Used" value={`${state.warehouse.rawMaterials + state.warehouse.finishedGoods} / ${state.warehouse.totalCapacity}`} />
        <Row label="Shipment Cap" value={String(state.logistics.shipmentCapacity)} />
      </Section>

      {/* Happiness & Productivity */}
      <Section title="Happiness">
        <Row label="Happiness" value={fmt(state.happiness, 1)} color="#9B59B6" />
        <Row label="Productivity" value={`${fmt(state.productivityMultiplier, 2)}x`} />
      </Section>

      {/* Workers */}
      <Section title={`Workers (${state.workers.length})`}>
        <Row label="Total Salary/Tick" value={`$${fmt(totalSalary)}`} />
        <Row label="Production" value={String(state.workers.filter(w => w.assignedDept === 'production').length)} />
        <Row label="Sales" value={String(state.workers.filter(w => w.assignedDept === 'sales').length)} />
        <Row label="Marketing" value={String(state.workers.filter(w => w.assignedDept === 'marketing').length)} />
        <Row label="R&D" value={String(state.workers.filter(w => w.assignedDept === 'rnd').length)} />
        <Row label="Finance" value={String(state.workers.filter(w => w.assignedDept === 'finance').length)} />
        <Row label="Idle" value={String(state.workers.filter(w => w.assignedDept === null).length)} color="#9B59B6" />
      </Section>

      {/* Managers */}
      <Section title={`Managers (${state.managers.length})`}>
        {state.managers.map(m => (
          <Row key={m.id} label={m.role} value={`$${m.salary}/t`} />
        ))}
        {state.managers.length === 0 && <Row label="(none)" value="" />}
      </Section>

      {/* Marketing */}
      <Section title="Marketing">
        {activeChannels.map(ch => {
          const cfg = MARKETING_CHANNELS.find(c => c.id === ch.channel);
          return (
            <Row key={ch.channel} label={cfg?.name ?? ch.channel} value={`eff:${ch.efficiency} lv:${ch.level}`} />
          );
        })}
        {activeChannels.length === 0 && <Row label="(no active channels)" value="" />}
      </Section>

      {/* R&D */}
      <Section title="R&D">
        {state.rdProjects.map((p, i) => (
          <Row
            key={i}
            label={`${KBF_LABELS[i]}`}
            value={p.active ? `${p.progress.toFixed(0)}% (spd:${p.speed})` : 'off'}
            color={p.active ? '#4AD9A5' : undefined}
          />
        ))}
      </Section>

      {/* Finance */}
      <Section title="Finance">
        <Row label="Total Debt" value={`$${fmt(totalDebt)}`} color={totalDebt > 0 ? '#F45532' : undefined} />
        <Row label="Total Invested" value={`$${fmt(totalInvested)}`} />
        <Row label="Public" value={state.isPublic ? 'YES' : 'no'} />
        {state.isPublic && <Row label="Share Price" value={`$${fmt(state.sharePrice)}`} />}
      </Section>

      {/* Competitors */}
      <Section title="Competitors">
        {state.competitors.map(c => (
          <Row key={c.id} label={c.name} value={`$${c.price.toFixed(0)} | ${pct(c.marketShare)}`} />
        ))}
      </Section>

      {/* Milestones */}
      <Section title="Milestones">
        <Row label="Earned" value={state.earnedMilestones.join(', ') || '(none)'} />
      </Section>

      {/* Grid */}
      <Section title="Grid">
        <Row label="Zones Unlocked" value={String(state.gridZones.filter(z => z.unlocked).length)} />
        <Row label="Buildings" value={String(state.buildings.length)} />
      </Section>

      <div className="text-gray-600 text-center pt-2">Press ` to close</div>
    </div>
  );
}

// --- Helper components ---

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 border-b border-gray-800 pb-0.5">
        {title}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span style={color ? { color } : undefined}>{value}</span>
    </div>
  );
}
