// ============================================================
// GameTooltip.tsx — Reusable 3-layer tooltip system
//
// Layer 1: The label itself (the wrapped children)
// Layer 2: Hover shows floating one-liner (max 200px wide)
// Layer 3: Click "?" to expand deep-dive content
//
// Contextual triggers: if the tooltip has a contextTrigger and
// the player hasn't dismissed it, pulse the "?" icon.
// ============================================================

import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { GameState } from '../game/types';
import { TOOLTIP_CONTENT } from '../game/tooltips';

interface Props {
  id: string;                        // tooltip id from tooltips.ts
  state: GameState;                  // for dismissed check
  onDismiss: (id: string) => void;   // marks tooltip as dismissed in state
  children: React.ReactNode;
}

export default function GameTooltip({ id, state, onDismiss, children }: Props) {
  const [showLayer2, setShowLayer2] = useState(false);
  const [showLayer3, setShowLayer3] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const content = TOOLTIP_CONTENT[id];

  // If no tooltip content exists for this id, just render children
  if (!content) {
    return <>{children}</>;
  }

  const isDismissed = state.dismissedTooltips.includes(id);
  const hasContextTrigger = !!content.contextTrigger;
  const shouldPulse = hasContextTrigger && !isDismissed;

  // Close layer 3 when clicking outside
  useEffect(() => {
    if (!showLayer3) return;

    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowLayer3(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showLayer3]);

  const handleMouseEnter = useCallback(() => {
    hoverTimeoutRef.current = setTimeout(() => {
      setShowLayer2(true);
    }, 200); // small delay to avoid flash on quick mouse pass
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setShowLayer2(false);
  }, []);

  const handleQuestionClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setShowLayer3(prev => !prev);
    setShowLayer2(false);

    // Mark as dismissed on first open so contextual pulse stops
    if (!isDismissed) {
      onDismiss(id);
    }
  }, [id, isDismissed, onDismiss]);

  return (
    <div
      ref={wrapperRef}
      className="relative inline-flex items-center gap-1"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Layer 1: the wrapped element */}
      {children}

      {/* "?" icon — layer 3 trigger */}
      <button
        onClick={handleQuestionClick}
        className={`
          w-4 h-4 flex items-center justify-center rounded-full text-[10px]
          font-bold leading-none shrink-0 transition-colors cursor-pointer
          ${shouldPulse
            ? 'bg-sb/30 text-sb animate-pulse'
            : 'bg-gray-700 text-gray-400 hover:text-gray-200 hover:bg-gray-600'
          }
        `}
        aria-label={`More info about ${id}`}
      >
        ?
      </button>

      {/* Layer 2: floating hover tooltip */}
      {showLayer2 && !showLayer3 && (
        <div
          className="
            absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2
            max-w-[200px] px-2.5 py-1.5 rounded bg-gray-700 text-gray-200
            text-xs leading-snug shadow-lg pointer-events-none
            whitespace-normal
          "
        >
          {content.layer2}
          {/* Arrow */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0
            border-l-4 border-r-4 border-t-4
            border-l-transparent border-r-transparent border-t-gray-700"
          />
        </div>
      )}

      {/* Layer 3: expandable deep dive */}
      {showLayer3 && (
        <div
          className="
            absolute z-50 bottom-full left-0 mb-2
            w-64 p-3 rounded-lg bg-gray-800 border border-gray-600
            text-xs leading-relaxed text-gray-300 shadow-xl
          "
        >
          {/* Context trigger message if active and not dismissed */}
          {hasContextTrigger && (
            <p className="mb-2 text-sb font-medium">
              {content.contextTrigger!.message}
            </p>
          )}

          <p>{content.layer3}</p>

          <button
            onClick={(e) => { e.stopPropagation(); setShowLayer3(false); }}
            className="mt-2 text-gray-500 hover:text-gray-300 text-[10px] uppercase tracking-wider"
          >
            Close
          </button>

          {/* Arrow */}
          <div className="absolute top-full left-4 w-0 h-0
            border-l-4 border-r-4 border-t-4
            border-l-transparent border-r-transparent border-t-gray-600"
          />
        </div>
      )}
    </div>
  );
}
