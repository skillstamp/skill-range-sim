// ============================================================
// advisorMessages.ts — Advisor overlay message data + conditions.
// Pure data. No React. Portable to Flutter/Dart.
//
// Flow: core click loop → build cash → hire staff to automate →
//       then upgrades/competition/expansion.
// First ~2 minutes are ONLY about mastering Buy→Produce→Promote
// and discovering that staff remove the need to click.
// ============================================================

import type { GameState } from './types';

export interface AdvisorMessage {
  id: string;
  condition: (state: GameState) => boolean;
  text: string;        // plain text with **bold** markers
  priority: number;    // lower = shown first when multiple match
  phase: number;       // 1=core loop, 2=upgrades, 3=automation, 4=expansion
}

export const ADVISOR_MESSAGES: AdvisorMessage[] = [
  // =================================================================
  // Phase 1 — Core click loop (first ~2 minutes)
  // Just buy, produce, sell. Nothing else matters yet.
  // =================================================================
  {
    id: 'welcome',
    condition: (s) =>
      s.warehouse.rawMaterials === 0 &&
      s.warehouse.finishedGoods === 0 &&
      s.totalUnitsSold === 0,
    text: 'Tap **Buy Inputs** to stock up on raw materials',
    priority: 0,
    phase: 1,
  },
  {
    id: 'first_buy',
    condition: (s) =>
      s.warehouse.rawMaterials > 0 &&
      s.warehouse.finishedGoods === 0 &&
      s.totalUnitsSold === 0,
    text: 'Nice. Now tap **Produce** to turn them into goods',
    priority: 1,
    phase: 1,
  },
  {
    id: 'first_produce',
    condition: (s) => s.warehouse.finishedGoods > 0 && s.totalUnitsSold === 0,
    text: "You've got stock. Tap **Sell** to move it", // FIX: renamed from Promote to Sell
    priority: 2,
    phase: 1,
  },
  {
    id: 'first_sale',
    condition: (s) => s.totalUnitsSold > 0 && s.totalUnitsSold < 5,
    text: 'First sale. Now do it again — **Buy**, **Produce**, **Sell**', // FIX: renamed
    priority: 3,
    phase: 1,
  },
  {
    id: 'keep_clicking',
    condition: (s) => s.totalUnitsSold >= 5 && s.totalUnitsSold < 25,
    text: "That's the whole game. **Buy \u2192 Produce \u2192 Sell**. Repeat", // FIX: renamed
    priority: 4,
    phase: 1,
  },
  {
    id: 'cash_building',
    condition: (s) => s.totalUnitsSold >= 25 && s.totalUnitsSold < 60,
    text: 'Cash is building. Notice the pink bar? That\'s **awareness** — it drives auto-sales', // PACING: teach awareness concept
    priority: 5,
    phase: 1,
  },
  {
    id: 'automation_tease',
    condition: (s) => s.totalUnitsSold >= 60 && s.playerLevel < 5,
    text: "Tired of clicking? Keep earning — staff who automate everything unlock soon",
    priority: 6,
    phase: 1,
  },

  // =================================================================
  // Phase 2 — Production bottlenecks
  // These can fire anytime the condition hits, even during Phase 1.
  // Priority is higher (= checked later) so they don't interrupt
  // the core tutorial flow.
  // =================================================================
  {
    id: 'warehouse_full',
    condition: (s) => {
      const used = s.warehouse.rawMaterials + s.warehouse.finishedGoods;
      return used >= s.warehouse.totalCapacity * 0.9;
    },
    text: 'Warehouse almost full. Upgrade it in the **Production** panel',
    priority: 10,
    phase: 2,
  },
  {
    id: 'upgrade_factory',
    condition: (s) => s.playerLevel >= 3 && s.factory.tier === 1,
    text: 'Factory is slow. Upgrade it in **Production** for faster output',
    priority: 11,
    phase: 2,
  },

  // =================================================================
  // Phase 3 — Automation (the big unlock)
  // This is the real "aha" moment for idle game newbies.
  // Staff hire = you stop clicking = the game plays itself.
  // =================================================================
  {
    id: 'hire_hint',
    condition: (s) => s.playerLevel >= 5 && s.workers.length === 0,
    text: 'Open **Staff** from the menu. Hire a **worker** and assign them to production',
    priority: 15,
    phase: 3,
  },
  {
    id: 'assign_workers',
    condition: (s) => {
      const hasWorkers = s.workers.length > 0;
      const hasProductionWorker = s.workers.some(w => w.assignedDept === 'production');
      return hasWorkers && !hasProductionWorker;
    },
    text: 'Workers need a job. **Assign** them to production to automate manufacturing',
    priority: 16,
    phase: 3,
  },
  {
    id: 'hire_foreman',
    condition: (s) => {
      const hasProductionWorker = s.workers.some(w => w.assignedDept === 'production');
      const hasForeman = s.managers.some(m => m.role === 'foreman');
      return hasProductionWorker && !hasForeman && s.playerLevel >= 7;
    },
    text: 'Hire a **Foreman** manager — auto-buys materials so production never stops',
    priority: 17,
    phase: 3,
  },
  {
    id: 'fully_automated',
    condition: (s) => {
      const hasProductionWorker = s.workers.some(w => w.assignedDept === 'production');
      const hasForeman = s.managers.some(m => m.role === 'foreman');
      return hasProductionWorker && hasForeman;
    },
    text: "Factory's on autopilot. Time to think bigger — check the menu for new options",
    priority: 18,
    phase: 3,
  },

  // =================================================================
  // Phase 4 — Expansion + competition (after automation is set up)
  // Only show these once the player has staff and isn't drowning
  // in the core loop anymore.
  // =================================================================
  {
    id: 'social_media_hint',
    condition: (s) => {
      const smChannel = s.marketingChannels.find(c => c.channel === 'socialMedia');
      return s.playerLevel >= 2 && (!smChannel || !smChannel.active); // FIX: level 2 matches social media unlock, removed staff requirement
    },
    text: 'Turn on **Social Media** in the menu — free awareness means free sales',
    priority: 20,
    phase: 4,
  },
  {
    id: 'competitors_hint',
    condition: (s) => s.playerLevel >= 4 && s.marketShare < 0.20, // FIX: removed staff requirement, show earlier
    text: "Competitors are outselling you. Open **Product** in the menu to adjust your price",
    priority: 21,
    phase: 4,
  },
  {
    id: 'rd_hint',
    condition: (s) => {
      const hasActiveRD = s.rdProjects.some(p => p.active);
      return s.playerLevel >= 4 && !hasActiveRD; // FIX: removed staff requirement
    },
    text: '**R&D** is in the menu now. Start a project to improve your product',
    priority: 22,
    phase: 4,
  },
  {
    id: 'zone_hint',
    condition: (s) => {
      const unlockedZones = s.gridZones.filter(z => z.unlocked);
      return s.playerLevel >= 5 && unlockedZones.length <= 1;
    },
    text: 'Expand your campus — unlock new **zones** for more buildings',
    priority: 23,
    phase: 4,
  },
  {
    id: 'debt_hint',
    condition: (s) => s.playerLevel >= 6 && s.cash < 500,
    text: 'Running low? Take a credit line in the **Finance** panel',
    priority: 24,
    phase: 4,
  },
];
