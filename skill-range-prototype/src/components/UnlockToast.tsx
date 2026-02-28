// ============================================================
// UnlockToast.tsx — Brief notification when a feature unlocks
// Auto-dismiss after 3s. Slides in from top-right, fades out.
// Queues multiple: shows one at a time.
// ============================================================

import { useState, useEffect, useRef, useCallback } from 'react';
import { FEATURE_UNLOCKS } from '../game/config';

interface Props {
  featureIds: string[];           // queue of feature IDs to show
  onDismiss: (id: string) => void; // called when a toast is dismissed
}

export default function UnlockToast({ featureIds, onDismiss }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const queueRef = useRef<string[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync incoming featureIds into the internal queue
  useEffect(() => {
    const newIds = featureIds.filter(
      id => !queueRef.current.includes(id) && id !== activeId
    );
    if (newIds.length > 0) {
      queueRef.current = [...queueRef.current, ...newIds];
    }
  }, [featureIds, activeId]);

  // Process queue: show next toast when no active toast
  const processQueue = useCallback(() => {
    if (queueRef.current.length === 0) {
      setActiveId(null);
      return;
    }
    const nextId = queueRef.current.shift()!;
    setActiveId(nextId);
    setIsVisible(true);

    // Auto-dismiss after 3 seconds
    timerRef.current = setTimeout(() => {
      setIsVisible(false);
      // Wait for fade-out transition to complete, then dismiss
      setTimeout(() => {
        onDismiss(nextId);
        setActiveId(null);
      }, 300);
    }, 3000);
  }, [onDismiss]);

  // When activeId clears, try next in queue
  useEffect(() => {
    if (activeId === null && queueRef.current.length > 0) {
      // Small delay between toasts
      const t = setTimeout(processQueue, 200);
      return () => clearTimeout(t);
    }
  }, [activeId, processQueue]);

  // Initial trigger: if queue has items and no active toast, start
  useEffect(() => {
    if (activeId === null && featureIds.length > 0 && queueRef.current.length > 0) {
      processQueue();
    }
  }, [featureIds, activeId, processQueue]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!activeId) return null;

  const unlock = FEATURE_UNLOCKS[activeId];
  const label = unlock?.label ?? activeId;

  return (
    <div className="fixed top-4 right-4 z-[100] pointer-events-none">
      <div
        className={`
          pointer-events-auto
          flex items-center gap-2 px-4 py-2.5 rounded-lg
          bg-gray-800 border border-sb/40 shadow-lg shadow-sb/10
          transition-all duration-300 ease-out
          ${isVisible
            ? 'opacity-100 translate-x-0'
            : 'opacity-0 translate-x-8'
          }
        `}
      >
        {/* Unlock icon */}
        <span className="text-sb text-lg leading-none">+</span>

        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-wider text-gray-500">
            Unlocked
          </span>
          <span className="text-sm font-semibold text-gray-100">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}
