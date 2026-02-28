// ============================================================
// useAdvisor.ts — Evaluates advisor conditions each render,
// returns the current message. Persists seen IDs in localStorage.
// ============================================================

import { useState, useEffect, useRef, useCallback } from 'react';
import type { GameState } from '../game/types';
import { ADVISOR_MESSAGES, type AdvisorMessage } from '../game/advisorMessages';

const STORAGE_KEY = 'skill-range-advisor-seen';
const AUTO_ADVANCE_MS = 12_000;

function loadSeen(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch { /* ignore */ }
  return new Set();
}

function saveSeen(seen: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...seen]));
  } catch { /* storage full, ignore */ }
}

export function useAdvisor(state: GameState): {
  message: AdvisorMessage | null;
  markSeen: (id: string) => void;
} {
  const [seen, setSeen] = useState<Set<string>>(loadSeen);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef<string | null>(null);

  const markSeen = useCallback((id: string) => {
    setSeen(prev => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveSeen(next);
      return next;
    });
  }, []);

  // Find first matching unseen message
  const message = ADVISOR_MESSAGES.find(
    m => !seen.has(m.id) && m.condition(state)
  ) ?? null;

  // Auto-advance: mark current message as seen after 5 seconds
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (message && message.id !== activeIdRef.current) {
      activeIdRef.current = message.id;
      timerRef.current = setTimeout(() => {
        markSeen(message.id);
        activeIdRef.current = null;
      }, AUTO_ADVANCE_MS);
    } else if (!message) {
      activeIdRef.current = null;
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [message?.id, markSeen]);

  return { message, markSeen };
}
