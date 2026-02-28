import { useRef, useCallback, useEffect } from 'react';

/**
 * Game loop hook using requestAnimationFrame at configurable tick rate.
 * Calls onTick() at 1Hz * speed multiplier. Handles pause/resume.
 */
export function useGameLoop(
  onTick: () => void,
  speed: number,
  paused: boolean,
) {
  const lastTickRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  const tickInterval = 1000 / speed; // ms between ticks

  const loop = useCallback(
    (timestamp: number) => {
      if (!lastTickRef.current) {
        lastTickRef.current = timestamp;
      }

      const elapsed = timestamp - lastTickRef.current;

      if (elapsed >= tickInterval) {
        // Execute as many ticks as elapsed time warrants (catch up if tab was background)
        const ticksToRun = Math.min(Math.floor(elapsed / tickInterval), 10); // cap catch-up at 10
        for (let i = 0; i < ticksToRun; i++) {
          onTickRef.current();
        }
        lastTickRef.current = timestamp - (elapsed % tickInterval);
      }

      rafRef.current = requestAnimationFrame(loop);
    },
    [tickInterval],
  );

  useEffect(() => {
    if (paused) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      lastTickRef.current = 0;
      return;
    }

    lastTickRef.current = 0;
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [loop, paused]);
}
