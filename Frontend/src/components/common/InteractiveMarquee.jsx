'use client';

import React, { useEffect, useRef, useState } from 'react';

function wrapOffset(value, loopWidth) {
  if (loopWidth <= 0) return 0;
  return ((value % loopWidth) + loopWidth) % loopWidth;
}

/**
 * GPU-composited horizontal marquee using transform: translate3d().
 * - Automatically stays static (no duplicate cards) when items fit inside the viewport.
 * - Loops seamlessly with zero scrollLeft feedback jitter when items overflow.
 * - Supports arrow buttons, mouse drag, horizontal touch swipe, and trackpad horizontal scroll.
 */
export default function InteractiveMarquee({
  children,
  controllerRef,
  speedPxPerSec = 34,
  isPaused = false,
  onOverflowChange,
  className = '',
}) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const firstHalfRef = useRef(null);

  const [canLoop, setCanLoop] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const canLoopRef = useRef(false);
  const loopWidthRef = useRef(0);
  const offsetRef = useRef(0);

  const isHoveredRef = useRef(false);
  const isInteractingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const isTweeningRef = useRef(false);
  const didDragRef = useRef(false);
  const isPausedRef = useRef(isPaused);

  const resumeTimerRef = useRef(null);
  const tweenRafRef = useRef(null);
  const dragStateRef = useRef({ startX: 0, startOffset: 0 });
  const touchStateRef = useRef({ x: 0, y: 0, startOffset: 0, axis: null });
  const onOverflowChangeRef = useRef(onOverflowChange);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    onOverflowChangeRef.current = onOverflowChange;
  }, [onOverflowChange]);

  const applyTransform = (nextOffset) => {
    const track = trackRef.current;
    if (!track) return;
    track.style.transform = `translate3d(${-nextOffset}px, 0, 0)`;
  };

  const scheduleResume = (delayMs = 1100) => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      isInteractingRef.current = false;
      resumeTimerRef.current = null;
    }, delayMs);
  };

  const cancelTween = () => {
    if (tweenRafRef.current) {
      cancelAnimationFrame(tweenRafRef.current);
      tweenRafRef.current = null;
    }
    isTweeningRef.current = false;
  };

  // Measure overflow cleanly whenever viewport or item track resizes
  useEffect(() => {
    const viewport = viewportRef.current;
    const firstHalf = firstHalfRef.current;
    if (!viewport || !firstHalf) return undefined;

    const measure = () => {
      const vpW = viewport.clientWidth;
      // Subtract trailing gap padding (pr-5 = 20px) when deciding if real cards overflow
      const rawHalfW = firstHalf.getBoundingClientRect().width;
      const contentW = canLoopRef.current ? Math.max(0, rawHalfW - 20) : rawHalfW;
      const nextCanLoop = vpW > 0 && contentW > vpW + 4;

      if (nextCanLoop !== canLoopRef.current) {
        canLoopRef.current = nextCanLoop;
        setCanLoop(nextCanLoop);
        onOverflowChangeRef.current?.(nextCanLoop);
      }

      if (!nextCanLoop) {
        loopWidthRef.current = 0;
        offsetRef.current = 0;
        cancelTween();
        applyTransform(0);
        return;
      }

      // Period matches full firstHalf width including its trailing gap (pr-5)
      const measuredPeriod = canLoopRef.current ? rawHalfW : rawHalfW + 20;
      loopWidthRef.current = measuredPeriod;
      offsetRef.current = wrapOffset(offsetRef.current, measuredPeriod);
      applyTransform(offsetRef.current);
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(viewport);
      ro.observe(firstHalf);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Sync exact loop period after canLoop toggles (pr-5 added/removed)
  useEffect(() => {
    const firstHalf = firstHalfRef.current;
    if (!firstHalf) return;
    if (!canLoop) {
      loopWidthRef.current = 0;
      offsetRef.current = 0;
      applyTransform(0);
      return;
    }
    const measuredPeriod = firstHalf.getBoundingClientRect().width;
    if (measuredPeriod > 0) {
      loopWidthRef.current = measuredPeriod;
      offsetRef.current = wrapOffset(offsetRef.current, measuredPeriod);
      applyTransform(offsetRef.current);
    }
  }, [canLoop]);

  // Smooth arrow-button controller
  useEffect(() => {
    if (!controllerRef) return undefined;
    controllerRef.current = {
      scrollBy: (deltaPx) => {
        const loopW = loopWidthRef.current;
        if (!canLoopRef.current || loopW <= 0) return;

        cancelTween();
        isInteractingRef.current = true;
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);

        isTweeningRef.current = true;
        const startOffset = offsetRef.current;
        const startPerf = performance.now();
        const durationMs = 360;

        const step = (now) => {
          const p = Math.min((now - startPerf) / durationMs, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          const next = wrapOffset(startOffset + deltaPx * eased, loopWidthRef.current);
          offsetRef.current = next;
          applyTransform(next);

          if (p < 1) {
            tweenRafRef.current = requestAnimationFrame(step);
          } else {
            tweenRafRef.current = null;
            isTweeningRef.current = false;
            scheduleResume(1200);
          }
        };

        tweenRafRef.current = requestAnimationFrame(step);
      },
    };
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef]);

  // Continuous GPU-composited auto-slide (no scrollLeft mutations, zero stutter)
  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || speedPxPerSec <= 0) return undefined;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now) => {
      const dtMs = Math.min(now - lastTime, 50);
      lastTime = now;

      const loopW = loopWidthRef.current;
      if (
        canLoopRef.current &&
        loopW > 0 &&
        !document.hidden &&
        !isPausedRef.current &&
        !isHoveredRef.current &&
        !isInteractingRef.current &&
        !isDraggingRef.current &&
        !isTweeningRef.current
      ) {
        const next = wrapOffset(
          offsetRef.current + (speedPxPerSec * dtMs) / 1000,
          loopW
        );
        offsetRef.current = next;
        applyTransform(next);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      cancelTween();
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, [speedPxPerSec]);

  // Desktop mouse drag
  useEffect(() => {
    const handlePointerMove = (e) => {
      if (!isDraggingRef.current) return;
      const loopW = loopWidthRef.current;
      if (!canLoopRef.current || loopW <= 0) return;

      const dx = e.clientX - dragStateRef.current.startX;
      if (!didDragRef.current && Math.abs(dx) > 6) {
        didDragRef.current = true;
        setIsDragging(true);
      }
      if (didDragRef.current) {
        const next = wrapOffset(dragStateRef.current.startOffset - dx, loopW);
        offsetRef.current = next;
        applyTransform(next);
      }
    };

    const handlePointerUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
      scheduleResume(900);
      if (didDragRef.current) {
        setTimeout(() => {
          didDragRef.current = false;
        }, 60);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  // Trackpad / horizontal mouse wheel (non-passive so horizontal scroll stays smooth without back/forward nav)
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const handleWheel = (e) => {
      const loopW = loopWidthRef.current;
      if (!canLoopRef.current || loopW <= 0) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) === 0) {
        return;
      }
      e.preventDefault();
      cancelTween();
      isInteractingRef.current = true;
      const next = wrapOffset(offsetRef.current + e.deltaX, loopW);
      offsetRef.current = next;
      applyTransform(next);
      scheduleResume(1000);
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (e) => {
    if (!canLoopRef.current || e.pointerType !== 'mouse' || e.button !== 0) return;
    cancelTween();
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    didDragRef.current = false;
    isDraggingRef.current = true;
    isInteractingRef.current = true;
    dragStateRef.current = {
      startX: e.clientX,
      startOffset: offsetRef.current,
    };
  };

  const handleTouchStart = (e) => {
    if (!canLoopRef.current || e.touches.length !== 1) return;
    cancelTween();
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    isInteractingRef.current = true;
    touchStateRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      startOffset: offsetRef.current,
      axis: null,
    };
  };

  const handleTouchMove = (e) => {
    const loopW = loopWidthRef.current;
    if (!canLoopRef.current || loopW <= 0 || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStateRef.current.x;
    const dy = e.touches[0].clientY - touchStateRef.current.y;

    if (!touchStateRef.current.axis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      touchStateRef.current.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }
    if (touchStateRef.current.axis === 'x') {
      const next = wrapOffset(touchStateRef.current.startOffset - dx, loopW);
      offsetRef.current = next;
      applyTransform(next);
    }
  };

  const handleTouchEnd = () => {
    touchStateRef.current.axis = null;
    scheduleResume(1200);
  };

  return (
    <div
      ref={viewportRef}
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
      onPointerDown={handlePointerDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        if (didDragRef.current) {
          e.preventDefault();
          e.stopPropagation();
          didDragRef.current = false;
        }
      }}
      style={{ touchAction: 'pan-y' }}
      className={`overflow-x-hidden pb-2 select-none ${
        canLoop ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
      } ${className}`}
    >
      <div
        ref={trackRef}
        className="flex w-max"
        style={canLoop ? { willChange: 'transform' } : undefined}
      >
        <div
          ref={firstHalfRef}
          className={`flex gap-5 shrink-0 ${canLoop ? 'pr-5' : ''}`}
        >
          {children('a')}
        </div>
        {canLoop && (
          <div aria-hidden="true" className="flex gap-5 pr-5 shrink-0">
            {children('b')}
          </div>
        )}
      </div>
    </div>
  );
}
