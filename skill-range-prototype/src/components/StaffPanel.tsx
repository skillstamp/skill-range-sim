// ============================================================
// StaffPanel.tsx — Workers (fungible, dept-assignable) + Managers (unique hires)
// Workers are generic employees. Assign them to departments for output.
// Idle workers chill in happiness zones. No cap on idle.
// Managers are unique roles that unlock automation and multipliers.
// ============================================================

import type { GameState, StaffDepartment, ManagerRole, WorkerDepartment } from '../game/types';
import { MANAGER_CONFIGS, WORKER_CONFIG, TIER_CONFIGS } from '../game/config';

const DEPT_COLORS: Record<StaffDepartment, string> = {
  production: '#4A90D9',
  marketing:  '#D94A8A',
  finance:    '#D9B44A',
  sales:      '#E67E22',
  rnd:        '#4AD9A5',
  general:    '#9B59B6',
};

const DEPT_LABELS: Record<string, string> = {
  production: 'Production',
  marketing:  'Marketing',
  finance:    'Finance',
  sales:      'Sales',
  rnd:        'R&D',
  general:    'General',
};

const WORKER_DEPT_ORDER: WorkerDepartment[] = ['production', 'sales', 'marketing', 'rnd', 'finance'];

interface StaffPanelProps {
  state: GameState;
  onHireWorker: () => void;
  onFireWorker: (workerId: string) => void;
  onAssignWorker: (workerId: string, dept: WorkerDepartment | null) => void;
  onHireManager: (role: ManagerRole) => void;
  onFireManager: (managerId: string) => void;
  playerLevel: number;
}

export default function StaffPanel({
  state,
  onHireWorker,
  onFireWorker,
  onAssignWorker,
  onHireManager,
  onFireManager,
  playerLevel,
}: StaffPanelProps) {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const workerSalary = WORKER_CONFIG.baseSalary * tierConfig.costMultiplier;
  const mgrSalaryTotal = state.managers.reduce((sum, m) => sum + m.salary * tierConfig.costMultiplier, 0);
  const totalSalary = state.workers.length * workerSalary + mgrSalaryTotal;

  // Worker counts per department
  const workersByDept = (dept: WorkerDepartment | null) =>
    state.workers.filter(w => w.assignedDept === dept);
  const idleWorkers = workersByDept(null);

  // Available manager hires
  const availableManagers = MANAGER_CONFIGS.filter(cfg => cfg.unlockLevel <= playerLevel);
  const managersByDept = availableManagers.reduce<Record<string, typeof MANAGER_CONFIGS>>((acc, cfg) => {
    if (!acc[cfg.department]) acc[cfg.department] = [];
    acc[cfg.department].push(cfg);
    return acc;
  }, {});

  const mgrDeptOrder: StaffDepartment[] = ['production', 'marketing', 'sales', 'finance', 'rnd', 'general'];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-100">Staff</h2>
        <div className="text-sm text-gray-400">
          Payroll:{' '}
          <span className="text-white font-medium">
            ${Math.round(totalSalary).toLocaleString()}
          </span>
          <span className="text-gray-500"> / tick</span>
        </div>
      </div>

      {/* ============ WORKERS SECTION ============ */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
            Workers ({state.workers.length})
          </h3>
          <button
            onClick={onHireWorker}
            className="px-3 py-1 rounded text-sm bg-green-900/50 hover:bg-green-800/50 text-green-300 border border-green-700/50"
          >
            + Hire (${workerSalary.toFixed(1)}/tick)
          </button>
        </div>

        {state.workers.length === 0 && (
          <div className="text-sm text-gray-500">No workers hired. Hire some to start automating.</div>
        )}

        {/* Department assignment */}
        {state.workers.length > 0 && (
          <div className="space-y-2">
            {WORKER_DEPT_ORDER.map(dept => {
              const count = workersByDept(dept).length;
              const cap = WORKER_CONFIG.deptCapacity[dept];
              const bonus = WORKER_CONFIG.deptBonus[dept];
              const isFull = count >= cap;

              return (
                <div
                  key={dept}
                  className="flex items-center justify-between bg-gray-700 rounded px-3 py-2"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium" style={{ color: DEPT_COLORS[dept] }}>
                        {DEPT_LABELS[dept]}
                      </span>
                      <span className="text-xs text-gray-500">
                        {count}/{cap}
                      </span>
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5">
                      +{Math.round(bonus * 100)}% per worker
                      {count > 0 && (
                        <span className="text-gray-400"> = +{Math.round(count * bonus * 100)}% total</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-2">
                    <button
                      onClick={() => {
                        // Remove one worker from this dept (make idle)
                        const worker = workersByDept(dept)[0];
                        if (worker) onAssignWorker(worker.id, null);
                      }}
                      disabled={count === 0}
                      className="w-7 h-7 rounded bg-gray-600 hover:bg-gray-500 text-white text-sm font-bold disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-sm text-white tabular-nums">{count}</span>
                    <button
                      onClick={() => {
                        // Assign an idle worker to this dept
                        const idle = idleWorkers[0];
                        if (idle) onAssignWorker(idle.id, dept);
                      }}
                      disabled={isFull || idleWorkers.length === 0}
                      className="w-7 h-7 rounded bg-gray-600 hover:bg-gray-500 text-white text-sm font-bold disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Idle workers */}
            <div className="flex items-center justify-between bg-gray-700/50 rounded px-3 py-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-purple-400">Idle</span>
                  <span className="text-xs text-gray-500">
                    {idleWorkers.length} lounging
                  </span>
                </div>
                <div className="text-[10px] text-gray-500 mt-0.5">
                  +{WORKER_CONFIG.happinessPerIdleWorker} happiness each &mdash; no capacity limit
                </div>
              </div>
              {idleWorkers.length > 0 && (
                <button
                  onClick={() => onFireWorker(idleWorkers[idleWorkers.length - 1].id)}
                  className="px-2 py-1 rounded text-xs bg-gray-600 hover:bg-red-900 hover:text-red-300 text-gray-400 ml-2 shrink-0"
                >
                  Fire 1
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ============ MANAGERS SECTION ============ */}
      <div className="bg-gray-800 rounded-lg p-4 space-y-4">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
          Managers ({state.managers.length})
        </h3>

        {/* Current managers */}
        {state.managers.length > 0 && (
          <div className="space-y-1 mb-3">
            {state.managers.map(mgr => {
              const cfg = MANAGER_CONFIGS.find(c => c.role === mgr.role);
              return (
                <div
                  key={mgr.id}
                  className="flex items-center justify-between bg-gray-700 rounded px-3 py-2"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white">{cfg?.name ?? mgr.role}</div>
                    <div className="text-xs text-gray-400">
                      {mgr.effect} &mdash; ${Math.round(mgr.salary * tierConfig.costMultiplier).toLocaleString()}/tick
                    </div>
                  </div>
                  <button
                    onClick={() => onFireManager(mgr.id)}
                    className="px-2 py-1 rounded text-xs bg-gray-600 hover:bg-red-900 hover:text-red-300 text-gray-400 ml-2 shrink-0"
                  >
                    Fire
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Available manager hires */}
        {Object.keys(managersByDept).length === 0 && state.managers.length === 0 && (
          <div className="text-sm text-gray-500">No manager roles available at your level.</div>
        )}

        {mgrDeptOrder.map(dept => {
          const roles = managersByDept[dept];
          if (!roles || roles.length === 0) return null;
          const deptColor = DEPT_COLORS[dept];

          return (
            <div key={dept} className="space-y-2">
              <div
                className="text-xs font-medium uppercase tracking-wide"
                style={{ color: deptColor }}
              >
                {DEPT_LABELS[dept]}
              </div>
              <div className="space-y-1">
                {roles.map(cfg => {
                  const adjustedSalary = Math.round(cfg.salary * tierConfig.costMultiplier);
                  const alreadyHired = state.managers.some(m => m.role === cfg.role);
                  return (
                    <div
                      key={cfg.role}
                      className="flex items-center justify-between bg-gray-700 rounded px-3 py-2"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-white">{cfg.name}</div>
                        <div className="text-xs text-gray-400">{cfg.effect}</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          ${adjustedSalary.toLocaleString()} / tick
                        </div>
                      </div>
                      <button
                        onClick={() => onHireManager(cfg.role)}
                        disabled={alreadyHired}
                        className="px-3 py-1 rounded text-sm bg-gray-600 hover:bg-gray-500 text-white disabled:opacity-40 disabled:cursor-not-allowed ml-2 shrink-0"
                        style={
                          !alreadyHired
                            ? { borderColor: deptColor, borderWidth: '1px' }
                            : undefined
                        }
                      >
                        {alreadyHired ? 'Hired' : 'Hire'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
