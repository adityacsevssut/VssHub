'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * Interactive horizontal marquee supporting two-way step buttons, touch swipe,
 * trackpad horizontal scroll, and desktop mouse drag with seamless looping.
 */
export default function InteractiveMarquee({
  children,
  controllerRef,
  speedPxPerSec = 36,
  isPaused = false,
  className = '',
}) {
  const viewportRef = useRef(null);
  const firstHalfRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const isHoveredRef = useRef(false);
  const isTouchingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const isTweeningRef = useRef(false);
  const didDragRef = useRef(false);
  const isPausedRef = useRef(isPaused);
  const scrollAccumRef = useRef(0);
  const resumeTimerRef = useRef(null);
  const tweenRafRef = useRef(null);
  const dragStateRef = useRef({ startX: 0, startScroll: 0 });

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const getLoopWidth = () => firstHalfRef.current?.offsetWidth || 0;

  const resolveNextPosition = (rawPos, el, loopW) => {
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll >= loopW + 4) {
      return ((rawPos % loopW) + loopW) % loopW;
    }
    return Math.max(0, Math.min(rawPos, maxScroll));
  };

  const normalizeScrollBounds = (el, loopW) => {
    if (!el || loopW <= 0) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll < loopW + 4) return;
    if (el.scrollLeft <= 2) {
      el.scrollLeft += loopW;
    } else if (el.scrollLeft >= maxScroll - 2) {
      el.scrollLeft -= loopW;
    }
    scrollAccumRef.current = el.scrollLeft;
  };

  // Start in the second copy when enough overflow exists so users can swipe left OR right immediately
  useEffect(() => {
    const el = viewportRef.current;
    const loopW = getLoopWidth();
    if (!el || loopW <= 0) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll >= loopW + 4) {
      el.scrollLeft = loopW;
      scrollAccumRef.current = loopW;
    }
  }, []);

  const scheduleResume = (delayMs = 1100) => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      const el = viewportRef.current;
      const loopW = getLoopWidth();
      normalizeScrollBounds(el, loopW);
      isTouchingRef.current = false;
      resumeTimerRef.current = null;
    }, delayMs);
  };

  useEffect(() => {
    if (!controllerRef) return undefined;
    controllerRef.current = {
      scrollBy: (deltaPx) => {
        const el = viewportRef.current;
        const loopW = getLoopWidth();
        if (!el || loopW <= 0) return;

        if (tweenRafRef.current) cancelAnimationFrame(tweenRafRef.current);
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);

        isTweeningRef.current = true;
        const startPos = el.scrollLeft;
        const startPerf = performance.now();
        const durationMs = 300;

        const step = (now) => {
          const p = Math.min((now - startPerf) / durationMs, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          const nextPos = resolveNextPosition(startPos + deltaPx * eased, el, loopW);
          el.scrollLeft = nextPos;
          scrollAccumRef.current = nextPos;

          if (p < 1) {
            tweenRafRef.current = requestAnimationFrame(step);
          } else {
            tweenRafRef.current = null;
            isTweeningRef.current = false;
          }
        };

        tweenRafRef.current = requestAnimationFrame(step);
      },
    };
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef]);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || speedPxPerSec <= 0) return undefined;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now) => {
      const dtMs = Math.min(now - lastTime, 64);
      lastTime = now;

      const el = viewportRef.current;
      const loopW = getLoopWidth();

      if (
        el &&
        loopW > 0 &&
        !isPausedRef.current &&
        !isHoveredRef.current &&
        !isTouchingRef.current &&
        !isDraggingRef.current &&
        !isTweeningRef.current
      ) {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (Math.abs(el.scrollLeft - scrollAccumRef.current) > 3) {
          scrollAccumRef.current = el.scrollLeft;
        }
        let nextPos = scrollAccumRef.current + (speedPxPerSec * dtMs) / 1000;
        if (maxScroll >= loopW + 4) {
          if (nextPos >= maxScroll - 2) {
            nextPos -= loopW;
          }
        } else if (nextPos >= loopW) {
          nextPos = nextPos % loopW;
        }
        scrollAccumRef.current = nextPos;
        el.scrollLeft = nextPos;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      if (tweenRafRef.current) cancelAnimationFrame(tweenRafRef.current);
    };
  }, [speedPxPerSec]);

  useEffect(() => {
    const handlePointerMove = (e) => {
      if (!isDraggingRef.current) return;
      const el = viewportRef.current;
      const loopW = getLoopWidth();
      if (!el || loopW <= 0) return;

      const dx = e.clientX - dragStateRef.current.startX;
      if (Math.abs(dx) > 6) {
        didDragRef.current = true;
      }
      if (didDragRef.current) {
        const nextPos = resolveNextPosition(
          dragStateRef.current.startScroll - dx,
          el,
          loopW
        );
        el.scrollLeft = nextPos;
        scrollAccumRef.current = nextPos;
      }
    };

    const handlePointerUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
      setTimeout(() => {
        didDragRef.current = false;
      }, 50);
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

  const handlePointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = viewportRef.current;
    if (!el) return;
    if (tweenRafRef.current) {
      cancelAnimationFrame(tweenRafRef.current);
      tweenRafRef.current = null;
      isTweeningRef.current = false;
    }
    didDragRef.current = false;
    isDraggingRef.current = true;
    dragStateRef.current = {
      startX: e.clientX,
      startScroll: el.scrollLeft,
    };
    setIsDragging(true);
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
      onTouchStart={() => {
        isTouchingRef.current = true;
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
        if (tweenRafRef.current) {
          cancelAnimationFrame(tweenRafRef.current);
          tweenRafRef.current = null;
          isTweeningRef.current = false;
        }
      }}
      onTouchEnd={() => scheduleResume(1100)}
      onTouchCancel={() => scheduleResume(1100)}
      onScroll={() => {
        const el = viewportRef.current;
        const loopW = getLoopWidth();
        if (!el || loopW <= 0) return;
        if (!isTweeningRef.current && !isDraggingRef.current) {
          normalizeScrollBounds(el, loopW);
        }
      }}
      onPointerDown={handlePointerDown}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        if (didDragRef.current) {
          e.preventDefault();
          e.stopPropagation();
          didDragRef.current = false;
        }
      }}
      className={`overflow-x-auto no-scrollbar pb-2 select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
    >
      <div className="flex w-max">
        <div ref={firstHalfRef} className="flex gap-5 pr-5 shrink-0">
          {children('a')}
        </div>
        <div aria-hidden="true" className="flex gap-5 pr-5 shrink-0">
          {children('b')}
        </div>
      </div>
    </div>
  );
}
