'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * Tracks whether a section/row is near the viewport and exposes `data-inview`
 * so CSS animations pause automatically when off-screen (zero idle GPU burn).
 */
export default function InViewStage({
  children,
  className = '',
  rootMargin = '120px 0px',
}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div
      ref={ref}
      data-inview={inView ? 'true' : 'false'}
      className={className}
    >
      {children}
    </div>
  );
}
