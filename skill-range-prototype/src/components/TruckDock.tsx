// ============================================================
// TruckDock.tsx — Visual truck loading + departure animations.
// Shows fleet trucks filling with green, departing when full.
// ============================================================

import type { VisualTruck, DepartingTruck } from '../hooks/useTruckVisualState';

interface Props {
  trucks: VisualTruck[];
  departing: DepartingTruck[];
  truckLabel: string;
}

const COLOR_FILL = '#4AD9A5'; // green

export default function TruckDock({ trucks, departing, truckLabel }: Props) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[9px] text-gray-500 mr-0.5">{truckLabel}</span>

      <div className="flex gap-1 relative">
        {/* Active trucks */}
        {trucks.map(truck => {
          const fillPct = truck.capacity > 0 ? (truck.loaded / truck.capacity) * 100 : 0;
          return (
            <div key={truck.id} className="flex flex-col items-center animate-truckArrive">
              <div
                className="relative overflow-hidden rounded-sm border"
                style={{
                  width: 20,
                  height: 28,
                  borderColor: `${COLOR_FILL}50`,
                  backgroundColor: 'rgba(55, 65, 81, 0.3)',
                }}
              >
                {/* Fill bar rising from bottom */}
                <div
                  className="absolute bottom-0 left-0 right-0 transition-all duration-300"
                  style={{
                    height: `${fillPct}%`,
                    backgroundColor: COLOR_FILL,
                    opacity: 0.8,
                  }}
                />
                {/* Truck icon */}
                <div className="absolute inset-0 flex items-center justify-center text-[10px] text-gray-300 select-none">
                  {'\u{1F69A}'}
                </div>
              </div>
              <span className="text-[8px] text-gray-500 leading-none mt-0.5">
                {truck.loaded}/{truck.capacity}
              </span>
            </div>
          );
        })}

        {/* Departing trucks (animating out) */}
        {departing.map(d => (
          <div
            key={`dep-${d.id}`}
            className="flex flex-col items-center animate-truckDepart"
          >
            <div
              className="relative overflow-hidden rounded-sm border"
              style={{
                width: 20,
                height: 28,
                borderColor: `${COLOR_FILL}50`,
                backgroundColor: COLOR_FILL,
                opacity: 0.8,
              }}
            >
              <div className="absolute inset-0 flex items-center justify-center text-[10px] text-gray-300 select-none">
                {'\u{1F69A}'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Inline keyframes via style tag */}
      <style>{`
        @keyframes truckDepart {
          0% { transform: translateX(0); opacity: 1; }
          100% { transform: translateX(40px); opacity: 0; }
        }
        @keyframes truckArrive {
          0% { transform: translateX(-20px); opacity: 0; }
          100% { transform: translateX(0); opacity: 1; }
        }
        .animate-truckDepart {
          animation: truckDepart 600ms ease-in forwards;
        }
        .animate-truckArrive {
          animation: truckArrive 300ms ease-out;
        }
      `}</style>
    </div>
  );
}
