import { useEffect, useState } from 'react';

/**
 * Delays turning `true` by `delayMs` so fast background Worker operations (<250-300ms)
 * do not mount and immediately unmount transient loading alerts (layout shift / flicker),
 * while resetting to `false` immediately as soon as `active` ends.
 */
export function useDelayedBoolean(active: boolean, delayMs = 260): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [active, delayMs]);

  return active && visible;
}
