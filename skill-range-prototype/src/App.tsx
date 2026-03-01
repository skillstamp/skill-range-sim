import { useState, useCallback, useRef, useEffect } from 'react';
import type { GameState, MarketingChannelId, ManagerRole, WorkerDepartment, DebtType, InvestmentType, BuildingType } from './game/types';
import { createInitialState } from './game/GameState';
import {
  tick,
  buyInputs,
  manualProduce,
  directSell,
  upgradeFactory,
  upgradeWarehouse,
  hireManager,
  fireManager,
  hireWorker,
  fireWorker,
  assignWorker,
  setPrice,
  toggleMarketing,
  startRDProject,
  takeDebt,
  repayDebt,
  makeInvestment,
  doIPO,
  syncChannelUnlocks,
} from './game/GameEngine';
import { unlockZone, placeBuilding } from './game/GridSystem';
import { prestige } from './game/PrestigeSystem';
import { useGameLoop } from './hooks/useGameLoop';
import { useFeatureUnlock } from './hooks/useFeatureUnlock';
import { useAdvisor } from './hooks/useAdvisor';

import IdleLayout from './components/IdleLayout';
import HUD from './components/HUD';
import CityView from './components/CityView';
import ActionBar from './components/ActionBar';
import WarehouseStrip from './components/WarehouseStrip';
import TruckDock from './components/TruckDock';
import AdvisorStrip from './components/AdvisorStrip';
import { useTruckVisualState } from './hooks/useTruckVisualState';
import BottomSheet from './components/BottomSheet';
import MenuSheet from './components/MenuSheet';
import UnlockToast from './components/UnlockToast';
import DebugPanel from './components/DebugPanel';
import ProductionPanel from './components/ProductionPanel';
import ProductPanel from './components/ProductPanel';
import RDPanel from './components/RDPanel';
import MarketingPanel from './components/MarketingPanel';
import FinancePanel from './components/FinancePanel';
import SalesPanel from './components/SalesPanel';
import StaffPanel from './components/StaffPanel';
import ReportsPanel from './components/ReportsPanel';
import PrestigePanel from './components/PrestigePanel';

const SAVE_KEY = 'skill-range-save';
const SAVE_INTERVAL = 30_000; // 30s

type SheetId = 'production' | 'product' | 'marketing' | 'rd' | 'finance' | 'sales' | 'staff' | 'reports' | 'prestige' | 'menu' | null;

const SHEET_TITLES: Record<string, { title: string; color: string }> = {
  production: { title: 'Production', color: '#4A90D9' },
  product:    { title: 'Product',    color: '#6B7DB3' },
  marketing:  { title: 'Marketing',  color: '#D94A8A' },
  rd:         { title: 'R&D',        color: '#4AD9A5' },
  finance:    { title: 'Finance',    color: '#D9B44A' },
  sales:      { title: 'Sales',      color: '#E67E22' },
  staff:      { title: 'Staff',      color: '#9B59B6' },
  reports:    { title: 'Reports',    color: '#95A5A6' },
  prestige:   { title: 'Prestige',   color: '#00E5FF' },
};

function loadSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Migration guard: reject saves from before the worker/manager refactor
    if (!Array.isArray(parsed.workers) || !Array.isArray(parsed.managers)) {
      console.warn('Stale save detected (missing workers/managers). Starting fresh.');
      localStorage.removeItem(SAVE_KEY);
      return null;
    }
    return parsed as GameState;
  } catch { /* ignore corrupt saves */ }
  return null;
}

function saveTo(state: GameState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch { /* storage full, ignore */ }
}

export default function App() {
  const [state, setState] = useState<GameState>(() => syncChannelUnlocks(loadSave() ?? createInitialState(0)));
  const [activeSheet, setActiveSheet] = useState<SheetId>(null);
  const [toastQueue, setToastQueue] = useState<string[]>([]);
  const [buildMenuTile, setBuildMenuTile] = useState<{ x: number; y: number } | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  // Auto-save every 30s
  useEffect(() => {
    const interval = setInterval(() => saveTo(stateRef.current), SAVE_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  // Game tick
  const onTick = useCallback(() => {
    setState(prev => tick(prev));
  }, []);

  useGameLoop(onTick, state.speed, state.paused);

  // Feature unlock tracking
  const { newlyUnlocked } = useFeatureUnlock(state.playerLevel);

  // Truck visual state (visual only — never modifies game state)
  const truckVisual = useTruckVisualState(state.totalUnitsSold, state.logistics);

  // Advisor overlay messages
  const advisor = useAdvisor(state);

  // Queue new unlock toasts
  useEffect(() => {
    if (newlyUnlocked.length > 0) {
      setToastQueue(prev => [...prev, ...newlyUnlocked]);
    }
  }, [newlyUnlocked]);

  // === Action handlers ===
  const handleTogglePause = useCallback(() => {
    setState(prev => ({ ...prev, paused: !prev.paused }));
  }, []);

  const handleSetSpeed = useCallback((speed: number) => {
    setState(prev => ({ ...prev, speed }));
  }, []);

  const handleBuyInputs = useCallback((amount: number) => {
    setState(prev => buyInputs(prev, amount));
  }, []);

  const handleManualProduce = useCallback(() => {
    setState(prev => manualProduce(prev));
  }, []);

  const handleDirectSell = useCallback(() => {
    setState(prev => directSell(prev));
  }, []);

  const handleUpgradeFactory = useCallback(() => {
    setState(prev => upgradeFactory(prev));
  }, []);

  const handleUpgradeWarehouse = useCallback(() => {
    setState(prev => upgradeWarehouse(prev));
  }, []);

  const handleSetPrice = useCallback((price: number) => {
    setState(prev => setPrice(prev, price));
  }, []);

  const handleToggleMarketing = useCallback((channelId: MarketingChannelId) => {
    setState(prev => toggleMarketing(prev, channelId));
  }, []);

  const handleToggleRD = useCallback((kbfIndex: number) => {
    setState(prev => startRDProject(prev, kbfIndex));
  }, []);

  const handleHireManager = useCallback((role: ManagerRole) => {
    setState(prev => hireManager(prev, role));
  }, []);

  const handleFireManager = useCallback((managerId: string) => {
    setState(prev => fireManager(prev, managerId));
  }, []);

  const handleHireWorker = useCallback(() => {
    setState(prev => hireWorker(prev));
  }, []);

  const handleFireWorker = useCallback((workerId: string) => {
    setState(prev => fireWorker(prev, workerId));
  }, []);

  const handleAssignWorker = useCallback((workerId: string, dept: WorkerDepartment | null) => {
    setState(prev => assignWorker(prev, workerId, dept));
  }, []);

  const handleTakeDebt = useCallback((debtType: DebtType, amount: number) => {
    setState(prev => takeDebt(prev, debtType, amount));
  }, []);

  const handleRepayDebt = useCallback((debtIndex: number) => {
    const debt = stateRef.current.debts[debtIndex];
    if (debt) {
      setState(prev => repayDebt(prev, debtIndex, debt.balance));
    }
  }, []);

  const handleMakeInvestment = useCallback((investmentType: InvestmentType, amount: number) => {
    setState(prev => makeInvestment(prev, investmentType, amount));
  }, []);

  const handleDoIPO = useCallback(() => {
    const s = stateRef.current;
    const pe = 10 + (s.marketShare * 50) + (s.brandEquity / 10);
    const revenuePerTick = s.demandPerTick * s.product.price;
    const pricePerShare = Math.max(1, Math.round(revenuePerTick * pe));
    setState(prev => doIPO(prev, 1000, pricePerShare));
  }, []);

  const handlePrestige = useCallback((nextTierId: number) => {
    setState(prev => prestige(prev, nextTierId));
    setActiveSheet(null);
  }, []);

  const handleZoneClick = useCallback((zoneId: string) => {
    setState(prev => unlockZone(prev, zoneId));
  }, []);

  const handleTileClick = useCallback((x: number, y: number) => {
    setBuildMenuTile({ x, y });
  }, []);

  // Building click → open relevant panel sheet
  const handleBuildingClick = useCallback((buildingId: string) => {
    const building = stateRef.current.gridTiles
      .map(t => t.building)
      .find(b => b?.id === buildingId);
    if (!building) return;

    const typeToSheet: Record<string, SheetId> = {
      factory: 'production',
      warehouse: 'production',
      rdLab: 'rd',
      marketingOffice: 'marketing',
      salesOffice: 'sales',
      financeOffice: 'finance',
      corporateHQ: 'product',
    };
    const sheet = typeToSheet[building.type];
    if (sheet) setActiveSheet(sheet);
  }, []);

  const handlePlaceBuilding = useCallback((x: number, y: number, buildingType: BuildingType) => {
    setState(prev => placeBuilding(prev, x, y, buildingType));
    setBuildMenuTile(null);
  }, []);

  const handleToastDismiss = useCallback((id: string) => {
    setToastQueue(prev => prev.filter(f => f !== id));
    setState(prev => ({
      ...prev,
      recentUnlocks: prev.recentUnlocks.filter(r => r !== id),
    }));
  }, []);

  const handleOpenSheet = useCallback((sheet: string) => {
    setActiveSheet(sheet as SheetId);
  }, []);

  const handleCloseSheet = useCallback(() => {
    setActiveSheet(null);
  }, []);

  // Export save
  const handleExportSave = useCallback(() => {
    const blob = new Blob([JSON.stringify(stateRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skill-range-save-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  // Import save
  const handleImportSave = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(reader.result as string) as GameState;
          if (imported.tick !== undefined && imported.cash !== undefined) {
            setState(imported);
          }
        } catch { /* invalid file */ }
      };
      reader.readAsText(file);
    };
    input.click();
  }, []);

  // New game
  const handleNewGame = useCallback(() => {
    const fresh = createInitialState(0);
    setState(fresh);
    localStorage.removeItem(SAVE_KEY);
    setActiveSheet(null);
  }, []);

  // Render panel content inside BottomSheet
  const renderSheetContent = () => {
    switch (activeSheet) {
      case 'production':
        return (
          <ProductionPanel
            state={state}
            onBuyInputs={handleBuyInputs}
            onUpgradeFactory={handleUpgradeFactory}
            onUpgradeWarehouse={handleUpgradeWarehouse}
            playerLevel={state.playerLevel}
          />
        );
      case 'product':
        return (
          <ProductPanel
            state={state}
            onSetPrice={handleSetPrice}
            playerLevel={state.playerLevel}
          />
        );
      case 'marketing':
        return (
          <MarketingPanel
            state={state}
            onToggleMarketing={handleToggleMarketing}
            playerLevel={state.playerLevel}
          />
        );
      case 'rd':
        return <RDPanel state={state} onToggleRD={handleToggleRD} />;
      case 'finance':
        return (
          <FinancePanel
            state={state}
            onTakeDebt={handleTakeDebt}
            onRepayDebt={handleRepayDebt}
            onMakeInvestment={handleMakeInvestment}
            onDoIPO={handleDoIPO}
            playerLevel={state.playerLevel}
          />
        );
      case 'sales':
        return <SalesPanel state={state} playerLevel={state.playerLevel} />;
      case 'staff':
        return (
          <StaffPanel
            state={state}
            onHireWorker={handleHireWorker}
            onFireWorker={handleFireWorker}
            onAssignWorker={handleAssignWorker}
            onHireManager={handleHireManager}
            onFireManager={handleFireManager}
            playerLevel={state.playerLevel}
          />
        );
      case 'reports':
        return <ReportsPanel state={state} />;
      case 'prestige':
        return <PrestigePanel state={state} onPrestige={handlePrestige} />;
      default:
        return null;
    }
  };

  const sheetMeta = activeSheet && activeSheet !== 'menu' ? SHEET_TITLES[activeSheet] : null;

  return (
    <>
      <IdleLayout
        citySlot={
          <CityView
            state={state}
            onZoneClick={handleZoneClick}
            onTileClick={handleTileClick}
            onBuildingClick={handleBuildingClick}
          />
        }
        hudSlot={
          <HUD
            state={state}
            onOpenMenu={() => setActiveSheet('menu')}
          />
        }
        advisorSlot={<AdvisorStrip message={advisor.message} />}
        dockSlot={
          <div className="flex items-center justify-center gap-4 px-3 py-1.5 bg-gray-900/80 backdrop-blur-sm">
            <WarehouseStrip warehouse={state.warehouse} />
            <TruckDock
              trucks={truckVisual.trucks}
              departing={truckVisual.departing}
              truckLabel={truckVisual.truckLabel}
            />
          </div>
        }
        actionBarSlot={
          <ActionBar
            state={state}
            onBuyInputs={handleBuyInputs}
            onProduce={handleManualProduce}
            onDirectSell={handleDirectSell}
          />
        }
      />

      {/* Panel sheets (all 9 panels) */}
      {sheetMeta && (
        <BottomSheet
          isOpen={activeSheet !== null && activeSheet !== 'menu'}
          onClose={handleCloseSheet}
          title={sheetMeta.title}
          accentColor={sheetMeta.color}
        >
          {renderSheetContent()}
        </BottomSheet>
      )}

      {/* Menu sheet */}
      <MenuSheet
        isOpen={activeSheet === 'menu'}
        onClose={handleCloseSheet}
        state={state}
        onOpenSheet={handleOpenSheet}
        onTogglePause={handleTogglePause}
        onSetSpeed={handleSetSpeed}
        onExportSave={handleExportSave}
        onImportSave={handleImportSave}
        onNewGame={handleNewGame}
      />

      {/* Build menu modal */}
      {buildMenuTile && (
        <BuildMenu
          state={state}
          tileX={buildMenuTile.x}
          tileY={buildMenuTile.y}
          onPlace={handlePlaceBuilding}
          onClose={() => setBuildMenuTile(null)}
        />
      )}

      {/* Unlock toasts */}
      <UnlockToast featureIds={toastQueue} onDismiss={handleToastDismiss} />

      {/* Debug panel — hidden by default, toggle with backtick key */}
      <DebugPanel state={state} />
    </>
  );
}

// === Build Menu (inline component) ===
import { getAvailableBuildingsForTile } from './game/GridSystem';
import { HAPPINESS_BUILDINGS, BUILDING_COLORS, TIER_CONFIGS } from './game/config';

interface BuildMenuProps {
  state: GameState;
  tileX: number;
  tileY: number;
  onPlace: (x: number, y: number, buildingType: BuildingType) => void;
  onClose: () => void;
}

function BuildMenu({ state, tileX, tileY, onPlace, onClose }: BuildMenuProps) {
  const available = getAvailableBuildingsForTile(state, tileX, tileY);
  const tierMult = TIER_CONFIGS[state.currentTierId].costMultiplier;

  const getBuildingLabel = (type: BuildingType): string => {
    const happiness = HAPPINESS_BUILDINGS.find(b => b.type === type);
    if (happiness) return happiness.name;
    const labels: Record<string, string> = {
      factory: 'Factory', warehouse: 'Warehouse', rdLab: 'R&D Lab',
      marketingOffice: 'Marketing Office', salesOffice: 'Sales Office',
      financeOffice: 'Finance Office', corporateHQ: 'Corporate HQ',
    };
    return labels[type] ?? type;
  };

  const getBuildingCost = (type: BuildingType): number => {
    const happiness = HAPPINESS_BUILDINGS.find(b => b.type === type);
    if (happiness) return happiness.cost * tierMult;
    return 0;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-gray-800 border border-gray-600 rounded-lg p-4 max-w-sm w-full mx-4"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold mb-3">
          Build at ({tileX}, {tileY})
        </h3>
        {available.length === 0 ? (
          <p className="text-gray-400 text-sm">No buildings available for this slot.</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {available.map(type => {
              const cost = getBuildingCost(type);
              const canAfford = state.cash >= cost;
              return (
                <button
                  key={type}
                  disabled={!canAfford}
                  onClick={() => onPlace(tileX, tileY, type)}
                  className="w-full flex items-center gap-3 p-2 rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed text-left"
                >
                  <div
                    className="w-8 h-8 rounded"
                    style={{ backgroundColor: BUILDING_COLORS[type] ?? '#374151' }}
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium">{getBuildingLabel(type)}</div>
                    {cost > 0 && (
                      <div className={`text-xs ${canAfford ? 'text-gray-400' : 'text-red-400'}`}>
                        ${cost.toLocaleString()}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
        <button
          onClick={onClose}
          className="mt-3 w-full px-3 py-1 text-sm bg-gray-700 hover:bg-gray-600 rounded"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
