// ============================================================
// useTruckVisualState.ts — Visual-only truck loading tracker.
// Watches totalUnitsSold and distributes deltas across trucks.
// Never modifies GameState.
// ============================================================

import { useRef, useState, useEffect } from 'react';
import type { Logistics } from '../game/types';

export interface VisualTruck {
  id: number;
  loaded: number;
  capacity: number;
}

export interface DepartingTruck {
  id: number;
  departedAt: number; // Date.now()
}

export interface TruckVisualState {
  trucks: VisualTruck[];
  departing: DepartingTruck[];
  truckLabel: string;
}

const TRUCK_CAPACITY: Record<number, { capacity: number; label: string }> = {
  1: { capacity: 10, label: 'Van' },
  2: { capacity: 25, label: 'Box' },
  3: { capacity: 50, label: 'Semi' },
};

let nextTruckId = 1;

function makeTruck(tier: number): VisualTruck {
  const cap = TRUCK_CAPACITY[tier]?.capacity ?? 10;
  return { id: nextTruckId++, loaded: 0, capacity: cap };
}

export function useTruckVisualState(
  totalUnitsSold: number,
  logistics: Logistics,
): TruckVisualState {
  const prevSold = useRef<number | null>(null);
  const [trucks, setTrucks] = useState<VisualTruck[]>(() => {
    const initial: VisualTruck[] = [];
    for (let i = 0; i < logistics.fleetSize; i++) {
      initial.push(makeTruck(logistics.truckTier));
    }
    return initial;
  });
  const [departing, setDeparting] = useState<DepartingTruck[]>([]);

  // Clean up departed trucks after animation (600ms)
  useEffect(() => {
    if (departing.length === 0) return;
    const timer = setTimeout(() => {
      const now = Date.now();
      setDeparting(prev => prev.filter(d => now - d.departedAt < 600));
    }, 650);
    return () => clearTimeout(timer);
  }, [departing]);

  // Sync fleet size / tier changes
  useEffect(() => {
    setTrucks(prev => {
      const cap = TRUCK_CAPACITY[logistics.truckTier]?.capacity ?? 10;
      // Update capacity on existing trucks
      let updated = prev.map(t => ({ ...t, capacity: cap }));
      // Add trucks if fleet grew
      while (updated.length < logistics.fleetSize) {
        updated.push(makeTruck(logistics.truckTier));
      }
      // Remove extras if fleet shrank (take from right)
      if (updated.length > logistics.fleetSize) {
        updated = updated.slice(0, logistics.fleetSize);
      }
      return updated;
    });
  }, [logistics.fleetSize, logistics.truckTier]);

  // Distribute sold units across trucks
  useEffect(() => {
    // Skip first render (initial load / save restore)
    if (prevSold.current === null) {
      prevSold.current = totalUnitsSold;
      return;
    }

    const delta = totalUnitsSold - prevSold.current;
    prevSold.current = totalUnitsSold;

    if (delta <= 0) return;

    setTrucks(prev => {
      const next = prev.map(t => ({ ...t }));
      let remaining = delta;
      const newDeparting: DepartingTruck[] = [];

      for (let i = 0; i < next.length && remaining > 0; i++) {
        const truck = next[i];
        const space = truck.capacity - truck.loaded;
        const fill = Math.min(space, remaining);
        truck.loaded += fill;
        remaining -= fill;

        // Truck full → depart
        if (truck.loaded >= truck.capacity) {
          newDeparting.push({ id: truck.id, departedAt: Date.now() });
          // Replace with fresh truck
          next[i] = makeTruck(logistics.truckTier);
          // If there's still remaining, the fresh truck can absorb on next tick
        }
      }

      if (newDeparting.length > 0) {
        setDeparting(prev => [...prev, ...newDeparting]);
      }

      return next;
    });
  }, [totalUnitsSold, logistics.truckTier]);

  const label = TRUCK_CAPACITY[logistics.truckTier]?.label ?? 'Van';

  return { trucks, departing, truckLabel: label };
}
