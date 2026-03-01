// ============================================================
// advisorMessages.ts — Advisor overlay message data + conditions.
// Pure data. No React. Portable to Flutter/Dart.
//
// Flow:
//   Start with full warehouse → watch sales → CMO nudges marketing
//   → warehouse drains → COO nudges production → CFO nudges procurement
//   → full cycle learned → automation hints
//
// Advisors (CXOs) are always-present, like Civ advisors.
// They give contextual nudges. They are NOT hirable.
// ============================================================

import type { GameState } from './types';

export type AdvisorId = 'ceo' | 'cmo' | 'coo' | 'cfo' | 'cto' | 'cro';

export interface AdvisorMessage {
  id: string;
  advisor: AdvisorId;
  condition: (state: GameState) => boolean;
  text: string;        // plain text with **bold** markers
  priority: number;    // lower = shown first when multiple match
  phase: number;       // 1=sell, 2=marketing, 3=produce, 4=buy, 5=full cycle, 6=automation, 7=expansion
}

const ADVISOR_LABELS: Record<AdvisorId, string> = {
  ceo: 'CEO',
  cmo: 'CMO',
  coo: 'COO',
  cfo: 'CFO',
  cto: 'CTO',
  cro: 'CRO',
};

export { ADVISOR_LABELS };

export const ADVISOR_MESSAGES: AdvisorMessage[] = [
  // =================================================================
  // Phase 1 — Sell phase (warehouse is full, player watches sales)
  // =================================================================
  {
    id: 'welcome_stocked',
    advisor: 'ceo',
    condition: (s) =>
      s.warehouse.finishedGoods > s.warehouse.totalCapacity * 0.5 &&
      s.totalUnitsSold === 0,
    text: 'Warehouse is stocked. Watch your goods sell — cash is coming in',
    priority: 0,
    phase: 1,
  },
  {
    id: 'first_revenue',
    advisor: 'cfo',
    condition: (s) => s.totalUnitsSold > 0 && s.totalUnitsSold < 10,
    text: 'Revenue is flowing. This is your demand at work — people want your product',
    priority: 1,
    phase: 1,
  },

  // =================================================================
  // Phase 2 — CMO marketing nudge (the key early-game discovery)
  // Fires while warehouse is still healthy. Player learns demand levers.
  // =================================================================
  {
    id: 'cmo_marketing_nudge',
    advisor: 'cmo',
    condition: (s) => {
      const smChannel = s.marketingChannels.find(c => c.channel === 'socialMedia');
      return s.totalUnitsSold >= 10 &&
        s.warehouse.finishedGoods > s.warehouse.totalCapacity * 0.3 &&
        smChannel?.unlocked === true &&
        !smChannel?.active;
    },
    text: 'Want to sell faster? Open the menu → **Marketing** → turn on **Social Media**. It\'s free',
    priority: 3,
    phase: 2,
  },
  {
    id: 'cmo_awareness_rising',
    advisor: 'cmo',
    condition: (s) => {
      const smActive = s.marketingChannels.some(c => c.channel === 'socialMedia' && c.active);
      return smActive && s.awareness > 12 && s.warehouse.finishedGoods > 50;
    },
    text: 'Awareness climbing. More people know you exist → more demand → faster sales',
    priority: 4,
    phase: 2,
  },
  {
    id: 'cmo_demand_surging',
    advisor: 'cmo',
    condition: (s) => {
      const smActive = s.marketingChannels.some(c => c.channel === 'socialMedia' && c.active);
      return smActive && s.awareness > 20 && s.warehouse.finishedGoods > 0 &&
        s.warehouse.finishedGoods < s.warehouse.totalCapacity * 0.4;
    },
    text: 'Demand is outpacing supply. Keep an eye on your inventory...',
    priority: 5,
    phase: 2,
  },

  // =================================================================
  // Phase 3 — Inventory crisis → Produce discovery
  // Warehouse running low. Player needs to make more goods.
  // =================================================================
  {
    id: 'coo_inventory_low',
    advisor: 'coo',
    condition: (s) =>
      s.warehouse.finishedGoods > 0 &&
      s.warehouse.finishedGoods <= s.warehouse.totalCapacity * 0.2 &&
      s.totalUnitsSold > 5,
    text: 'Inventory is getting low. Tap **Produce** to convert raw materials into goods',
    priority: 10,
    phase: 3,
  },
  {
    id: 'coo_inventory_empty',
    advisor: 'coo',
    condition: (s) =>
      s.warehouse.finishedGoods === 0 &&
      s.warehouse.rawMaterials === 0 &&
      s.totalUnitsSold > 5,
    text: 'Warehouse empty. No goods to sell. You need raw materials — tap **Buy Inputs**',
    priority: 11,
    phase: 3,
  },

  // =================================================================
  // Phase 4 — Buy Inputs discovery
  // Player needs raw materials to produce.
  // =================================================================
  {
    id: 'coo_need_inputs',
    advisor: 'coo',
    condition: (s) =>
      s.warehouse.rawMaterials === 0 &&
      s.warehouse.finishedGoods > 0 &&
      s.warehouse.finishedGoods < 10 &&
      s.totalUnitsSold > 10,
    text: 'Running low on finished goods. **Buy Inputs** then **Produce** to restock',
    priority: 12,
    phase: 4,
  },

  // =================================================================
  // Phase 5 — Full cycle learned
  // Player has done buy→produce→sell at least once.
  // =================================================================
  {
    id: 'cycle_learned',
    advisor: 'ceo',
    condition: (s) =>
      s.totalUnitsSold >= 30 &&
      s.warehouse.rawMaterials > 0 &&
      s.playerLevel < 5,
    text: '**Buy → Produce → Sell.** That\'s supply chain. Keep going — new tools unlock as you grow',
    priority: 15,
    phase: 5,
  },
  {
    id: 'cash_building',
    advisor: 'cfo',
    condition: (s) => s.totalUnitsSold >= 50 && s.cash > 2000 && s.playerLevel < 5,
    text: 'Cash is building. Notice the pink bar? That\'s **awareness** — it drives auto-sales',
    priority: 16,
    phase: 5,
  },

  // =================================================================
  // Phase 6 — Production bottlenecks
  // =================================================================
  {
    id: 'warehouse_full',
    advisor: 'coo',
    condition: (s) => {
      const used = s.warehouse.rawMaterials + s.warehouse.finishedGoods;
      return used >= s.warehouse.totalCapacity * 0.9;
    },
    text: 'Warehouse almost full. Upgrade it in the **Production** panel',
    priority: 20,
    phase: 6,
  },
  {
    id: 'upgrade_factory',
    advisor: 'coo',
    condition: (s) => s.playerLevel >= 3 && s.factory.tier === 1,
    text: 'Factory is slow. Upgrade it in **Production** for faster output',
    priority: 21,
    phase: 6,
  },

  // =================================================================
  // Phase 7 — Automation (the big unlock)
  // =================================================================
  {
    id: 'hire_hint',
    advisor: 'ceo',
    condition: (s) => s.playerLevel >= 5 && s.workers.length === 0,
    text: 'Open **Staff** from the menu. Hire a **worker** and assign them to production',
    priority: 25,
    phase: 7,
  },
  {
    id: 'assign_workers',
    advisor: 'coo',
    condition: (s) => {
      const hasWorkers = s.workers.length > 0;
      const hasProductionWorker = s.workers.some(w => w.assignedDept === 'production');
      return hasWorkers && !hasProductionWorker;
    },
    text: 'Workers need a job. **Assign** them to production to automate manufacturing',
    priority: 26,
    phase: 7,
  },
  {
    id: 'hire_foreman',
    advisor: 'coo',
    condition: (s) => {
      const hasProductionWorker = s.workers.some(w => w.assignedDept === 'production');
      const hasForeman = s.managers.some(m => m.role === 'foreman');
      return hasProductionWorker && !hasForeman && s.playerLevel >= 7;
    },
    text: 'Hire a **Foreman** — auto-buys materials so production never stops',
    priority: 27,
    phase: 7,
  },
  {
    id: 'fully_automated',
    advisor: 'ceo',
    condition: (s) => {
      const hasProductionWorker = s.workers.some(w => w.assignedDept === 'production');
      const hasForeman = s.managers.some(m => m.role === 'foreman');
      return hasProductionWorker && hasForeman;
    },
    text: "Factory's on autopilot. Time to think bigger — check the menu for new options",
    priority: 28,
    phase: 7,
  },

  // =================================================================
  // Phase 8 — Expansion + competition
  // =================================================================
  {
    id: 'competitors_hint',
    advisor: 'cro',
    condition: (s) => s.playerLevel >= 4 && s.marketShare < 0.20,
    text: "Competitors are outselling you. Open **Product** to adjust your price or invest in **R&D**",
    priority: 30,
    phase: 8,
  },
  {
    id: 'rd_hint',
    advisor: 'cto',
    condition: (s) => {
      const hasActiveRD = s.rdProjects.some(p => p.active);
      return s.playerLevel >= 4 && !hasActiveRD;
    },
    text: '**R&D** is available. Start a project to improve your product quality',
    priority: 31,
    phase: 8,
  },
  {
    id: 'zone_hint',
    advisor: 'ceo',
    condition: (s) => {
      const unlockedZones = s.gridZones.filter(z => z.unlocked);
      return s.playerLevel >= 5 && unlockedZones.length <= 1;
    },
    text: 'Expand your campus — unlock new **zones** for more buildings',
    priority: 32,
    phase: 8,
  },
  {
    id: 'debt_hint',
    advisor: 'cfo',
    condition: (s) => s.playerLevel >= 6 && s.cash < 500,
    text: 'Running low? Take a credit line in the **Finance** panel',
    priority: 33,
    phase: 8,
  },
];
