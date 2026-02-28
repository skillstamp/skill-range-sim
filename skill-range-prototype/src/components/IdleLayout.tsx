// ============================================================
// IdleLayout.tsx — Full-screen city with overlay HUD + bottom action bar.
// Replaces the split-panel GameLayout with an idle/clicker feel.
// ============================================================

import React from 'react';

interface Props {
  citySlot: React.ReactNode;
  hudSlot: React.ReactNode;
  advisorSlot?: React.ReactNode;
  dockSlot?: React.ReactNode;
  actionBarSlot: React.ReactNode;
}

export default function IdleLayout({ citySlot, hudSlot, advisorSlot, dockSlot, actionBarSlot }: Props) {
  return (
    <div className="h-screen w-screen relative overflow-hidden bg-gray-950">
      {/* City fills entire screen */}
      <div className="absolute inset-0">{citySlot}</div>

      {/* HUD overlay + advisor — top */}
      <div className="absolute top-0 inset-x-0 z-10">
        {hudSlot}
        {advisorSlot}
      </div>

      {/* Dock strip + Action bar — bottom */}
      <div className="absolute bottom-0 inset-x-0 z-10 flex flex-col">
        {dockSlot}
        {actionBarSlot}
      </div>
    </div>
  );
}
