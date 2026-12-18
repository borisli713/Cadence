import { useEffect, useState } from 'react';

// Disappears at 26/12/2026 00:00:00 GMT+8 (2026-12-25T16:00:00Z)
export const SEASONAL_END_TIMESTAMP = Date.parse('2026-12-26T00:00:00+08:00');
const MAX_TIMEOUT_MS = 2_147_483_647;

export function isSeasonalActive(now: number = Date.now()): boolean {
  return now < SEASONAL_END_TIMESTAMP;
}

export function useSeasonalActive(): boolean {
  const [active, setActive] = useState<boolean>(() => isSeasonalActive());

  useEffect(() => {
    let timerId: number | undefined;

    const scheduleCheck = () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
        timerId = undefined;
      }

      const remaining = SEASONAL_END_TIMESTAMP - Date.now();
      if (remaining <= 0) {
        setActive(false);
        return;
      }

      setActive(true);
      timerId = window.setTimeout(scheduleCheck, Math.min(remaining, MAX_TIMEOUT_MS));
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        scheduleCheck();
      }
    };

    scheduleCheck();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return active;
}
