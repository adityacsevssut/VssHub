import { useEffect } from 'react';

export function useEscapeKey(onEscape) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      onEscape(e);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEscape]);
}

export function useOutsideDismiss(active, entries) {
  useEffect(() => {
    if (!active) return;
    const handlePointerDown = (e) => {
      entries.forEach(({ open, ref, onClose }) => {
        if (open && ref.current && !ref.current.contains(e.target)) {
          onClose();
        }
      });
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [active, entries]);
}
