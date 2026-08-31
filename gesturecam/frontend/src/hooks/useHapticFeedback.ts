/**
 * useHapticFeedback — Vibration API for gesture confirmation.
 */
import { useCallback } from "react";
import { useUIStore } from "../store/uiStore";

export function useHapticFeedback() {
  const hapticEnabled = useUIStore((s) => s.hapticEnabled);

  const vibrate = useCallback(
    (pattern: number | number[]) => {
      if (hapticEnabled && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    },
    [hapticEnabled]
  );

  const lightTap = useCallback(() => vibrate(20), [vibrate]);
  const mediumTap = useCallback(() => vibrate(50), [vibrate]);
  const heavyTap = useCallback(() => vibrate(100), [vibrate]);
  const doubleTap = useCallback(() => vibrate([30, 50, 30]), [vibrate]);
  const success = useCallback(() => vibrate([30, 30, 30, 30, 100]), [vibrate]);

  return { vibrate, lightTap, mediumTap, heavyTap, doubleTap, success };
}
