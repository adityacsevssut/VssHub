'use client';

import { useEffect, useState } from 'react';

/**
 * Delays updating a rapidly changing value (e.g. search input) until the user pauses typing,
 * preventing unnecessary filtering, recalculations, or API calls on every keystroke.
 */
export function useDebounce(value, delayMs = 250) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
