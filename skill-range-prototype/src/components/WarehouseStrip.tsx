// ============================================================
// WarehouseStrip.tsx — Compact 10×5 grid showing warehouse contents.
// Colors: gray=empty, amber=raw materials, blue=finished goods.
// ============================================================

import type { Warehouse } from '../game/types';

interface Props {
  warehouse: Warehouse;
}

const COLS = 10;
const ROWS = 5;
const TOTAL_CELLS = COLS * ROWS;

const COLOR_EMPTY = 'rgba(55, 65, 81, 0.4)';   // gray-700/40
const COLOR_RAW = '#F59E0B';                      // amber
const COLOR_FINISHED = '#4A90D9';                  // blue

export default function WarehouseStrip({ warehouse }: Props) {
  const { rawMaterials, finishedGoods, totalCapacity, tier } = warehouse;
  const used = rawMaterials + finishedGoods;

  // Each cell represents unitsPerCell units
  const unitsPerCell = totalCapacity / TOTAL_CELLS;

  // How many cells each type fills (fractional allowed for last cell)
  const rawCells = unitsPerCell > 0 ? rawMaterials / unitsPerCell : 0;
  const finishedCells = unitsPerCell > 0 ? finishedGoods / unitsPerCell : 0;

  const cells: React.ReactNode[] = [];

  for (let row = ROWS - 1; row >= 0; row--) {
    for (let col = 0; col < COLS; col++) {
      // Fill order: bottom-to-top, left-to-right
      const cellIndex = (ROWS - 1 - row) * COLS + col;

      let color = COLOR_EMPTY;
      let opacity = 1;

      if (cellIndex < rawCells) {
        // Full raw cell
        color = COLOR_RAW;
      } else if (cellIndex < Math.ceil(rawCells) && rawCells % 1 > 0) {
        // Partial raw cell
        color = COLOR_RAW;
        opacity = rawCells % 1;
      } else {
        // Offset into finished goods zone
        const fgStart = rawCells;
        const fgIndex = cellIndex - fgStart;

        if (fgIndex >= 0 && fgIndex < finishedCells) {
          color = COLOR_FINISHED;
        } else if (fgIndex >= 0 && fgIndex < Math.ceil(finishedCells) && finishedCells % 1 > 0) {
          color = COLOR_FINISHED;
          opacity = finishedCells % 1;
        }
      }

      cells.push(
        <div
          key={`${row}-${col}`}
          style={{
            width: 8,
            height: 8,
            borderRadius: 1,
            backgroundColor: color,
            opacity,
            transition: 'background-color 0.2s, opacity 0.2s',
          }}
        />,
      );
    }
  }

  return (
    <div className="flex items-center gap-2">
      <div>
        <div
          className="grid gap-px"
          style={{
            gridTemplateColumns: `repeat(${COLS}, 8px)`,
            gridTemplateRows: `repeat(${ROWS}, 8px)`,
          }}
        >
          {cells}
        </div>
        <div className="flex justify-between mt-0.5">
          <span className="text-[9px] text-gray-400 leading-none">
            Warehouse Lv{tier}
          </span>
          <span className="text-[9px] text-gray-400 leading-none">
            {Math.round(used)}/{totalCapacity}
          </span>
        </div>
      </div>
    </div>
  );
}
