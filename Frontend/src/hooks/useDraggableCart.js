import { useEffect, useRef, useState } from 'react';

export function useDraggableCart(onOpenBag) {
  const [cartPos, setCartPos] = useState(null);
  const [isDraggingCart, setIsDraggingCart] = useState(false);
  const floatingCartRef = useRef(null);
  const cartDragRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    origLeft: 0,
    origTop: 0,
    width: 72,
    height: 40,
  });

  const clampCartPosition = (left, top, width, height) => {
    const pad = 12;
    const topMin = 72;
    const maxLeft = Math.max(pad, window.innerWidth - width - pad);
    const maxTop = Math.max(topMin, window.innerHeight - height - pad);
    return {
      x: Math.min(Math.max(pad, left), maxLeft),
      y: Math.min(Math.max(topMin, top), maxTop),
    };
  };

  const handleFloatingCartPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') {
      return;
    }
    const el = floatingCartRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    cartDragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: rect.left,
      origTop: rect.top,
      width: rect.width,
      height: rect.height,
    };
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture fallbacks
    }
  };

  const handleFloatingCartClick = () => {
    if (cartDragRef.current.moved) {
      cartDragRef.current.moved = false;
      return;
    }
    onOpenBag();
  };

  useEffect(() => {
    const handlePointerMove = (e) => {
      const drag = cartDragRef.current;
      if (!drag.active) return;
      if (drag.pointerId !== null && e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        setIsDraggingCart(true);
      }
      setCartPos(
        clampCartPosition(
          drag.origLeft + dx,
          drag.origTop + dy,
          drag.width,
          drag.height
        )
      );
    };

    const endDrag = (e) => {
      const drag = cartDragRef.current;
      if (!drag.active) return;
      if (drag.pointerId !== null && e.pointerId !== drag.pointerId) return;
      drag.active = false;
      setIsDraggingCart(false);
      if (drag.moved) {
        setTimeout(() => {
          cartDragRef.current.moved = false;
        }, 50);
      }
    };

    const handleResize = () => {
      const el = floatingCartRef.current;
      setCartPos((prev) => {
        if (!prev) return prev;
        const width = el?.offsetWidth || 72;
        const height = el?.offsetHeight || 40;
        return clampCartPosition(prev.x, prev.y, width, height);
      });
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return {
    cartPos,
    isDraggingCart,
    floatingCartRef,
    handleFloatingCartPointerDown,
    handleFloatingCartClick,
  };
}
