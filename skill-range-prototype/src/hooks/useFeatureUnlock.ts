import { useRef, useMemo, useCallback } from 'react';
import { getUnlockedFeatures, getNewlyUnlockedFeatures } from '../game/ProgressionSystem';

/**
 * Tracks feature unlocks and queues toast notifications for newly unlocked features.
 */
export function useFeatureUnlock(playerLevel: number) {
  const prevLevelRef = useRef(playerLevel);

  // All currently unlocked features
  const unlockedFeatures = useMemo(
    () => getUnlockedFeatures(playerLevel),
    [playerLevel],
  );

  // Check for newly unlocked features since last render
  const newlyUnlocked = useMemo(() => {
    const prev = prevLevelRef.current;
    if (playerLevel > prev) {
      const features = getNewlyUnlockedFeatures(prev, playerLevel);
      prevLevelRef.current = playerLevel;
      return features;
    }
    prevLevelRef.current = playerLevel;
    return [] as string[];
  }, [playerLevel]);

  const isUnlocked = useCallback(
    (featureId: string) => unlockedFeatures.has(featureId),
    [unlockedFeatures],
  );

  return { unlockedFeatures, newlyUnlocked, isUnlocked };
}
