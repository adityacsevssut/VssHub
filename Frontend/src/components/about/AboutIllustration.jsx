import React from 'react';

const LAYER_CLS =
  'absolute inset-0 w-full h-full object-contain pointer-events-none select-none';

/**
 * Animated layered cutouts for the 8 illustrated rows on the About Fyvora page.
 * Each layer shares the parent's exact aspect ratio so pieces align seamlessly
 * across viewports while moving independently with GPU-composited keyframes.
 */
export default function AboutIllustration({ id, alt }) {
  if (id === 'h1') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[826/579] select-none overflow-x-clip"
      >
        <img
          src="/images/about/about-h1-store.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ animationDuration: '3.2s' }}
        />

        <svg
          aria-hidden="true"
          viewBox="0 0 826 579"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <path
            d="M118 82 Q122 98 138 102 Q122 106 118 122 Q114 106 98 102 Q114 98 118 82Z"
            fill="#5cbdb9"
            className="fyvora-illus-twinkle"
            style={{ animationDelay: '0s' }}
          />
          <path
            d="M726 98 Q729 110 741 113 Q729 116 726 128 Q723 116 711 113 Q723 110 726 98Z"
            fill="#f0b8c5"
            className="fyvora-illus-twinkle"
            style={{ animationDelay: '0.7s' }}
          />
          <path
            d="M708 486 Q711 498 723 501 Q711 504 708 516 Q705 504 693 501 Q705 498 708 486Z"
            fill="#2f7572"
            className="fyvora-illus-twinkle"
            style={{ animationDelay: '1.3s' }}
          />
          <circle
            cx="146"
            cy="474"
            r="9"
            fill="#5cbdb9"
            className="fyvora-illus-dot-drift"
            style={{ animationDelay: '0.4s' }}
          />
        </svg>
      </div>
    );
  }

  if (id === 'h2') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[851/643] select-none overflow-x-clip"
      >
        {/* Connector lines & orbits */}
        <img
          src="/images/about/layers/h2-base.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={LAYER_CLS}
        />

        {/* Pulsing halo behind central diamond gem */}
        <span
          aria-hidden="true"
          className="fyvora-illus-glow absolute rounded-full pointer-events-none"
          style={{
            left: '34%',
            top: '30%',
            width: '30%',
            height: '38%',
            background:
              'radial-gradient(circle, rgba(92,189,185,0.48) 0%, rgba(92,189,185,0) 70%)',
          }}
        />

        {/* Central gem floating & pulsing */}
        <img
          src="/images/about/layers/h2-gem.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-float`}
          style={{ transformOrigin: '48.82% 48.23%', animationDuration: '2.8s' }}
        />

        {/* Four talent emblems bobbing in a staggered wave */}
        <img
          src="/images/about/layers/h2-pen.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '13.38% 18.94%', animationDelay: '0s' }}
        />
        <img
          src="/images/about/layers/h2-laptop.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '84.49% 16.71%', animationDelay: '0.6s' }}
        />
        <img
          src="/images/about/layers/h2-clap.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '13.04% 82.49%', animationDelay: '1.2s' }}
        />
        <img
          src="/images/about/layers/h2-cube.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '84.48% 81.35%', animationDelay: '1.8s' }}
        />
      </div>
    );
  }

  if (id === 'h3') {
    const checks = [
      { x: 547, y: 102, delay: '0s' },
      { x: 547, y: 145, delay: '0.6s' },
      { x: 547, y: 189, delay: '1.2s' },
    ];

    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[858/460] select-none overflow-x-clip"
      >
        <img
          src="/images/about/layers/h3-base.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={LAYER_CLS}
        />

        {/* Animated signal stream along curved arc + pulsing workspace checkmarks */}
        <svg
          aria-hidden="true"
          viewBox="0 0 858 460"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <path
            d="M138 308 C220 318, 250 230, 316 172 C370 118, 434 102, 496 132"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="6.5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="18 100"
            className="fyvora-illus-signal-flow"
          />

          {checks.map((c, idx) => (
            <circle
              key={idx}
              cx={c.x}
              cy={c.y}
              r="14"
              fill="none"
              stroke="#5cbdb9"
              strokeWidth="4"
              className="fyvora-illus-node-ring"
              style={{ animationDelay: c.delay }}
            />
          ))}
        </svg>

        {/* Flying paper plane lifting between panels */}
        <img
          src="/images/about/layers/h3-plane.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-plane-fly`}
          style={{ transformOrigin: '31.31% 48.92%' }}
        />
      </div>
    );
  }

  if (id === 's1') {
    const cards = [
      { key: 'tl', origin: '22.87% 25.10%', delay: '0s' },
      { key: 'tr', origin: '66.54% 25.10%', delay: '0.55s' },
      { key: 'bl', origin: '22.89% 72.44%', delay: '1.1s' },
      { key: 'br', origin: '67.73% 73.15%', delay: '1.65s' },
    ];
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[764/652] select-none overflow-x-clip"
      >
        {cards.map((c) => (
          <img
            key={c.key}
            src={`/images/about/layers/s1-${c.key}.webp`}
            alt=""
            decoding="async"
            draggable={false}
            className={`${LAYER_CLS} fyvora-illus-card-float`}
            style={{ transformOrigin: c.origin, animationDelay: c.delay }}
          />
        ))}
        <svg
          aria-hidden="true"
          viewBox="0 0 764 652"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <path
            d="M342 30 Q345 43 358 46 Q345 49 342 62 Q339 49 326 46 Q339 43 342 30Z"
            fill="#5cbdb9"
            className="fyvora-illus-twinkle"
            style={{ animationDelay: '0.3s' }}
          />
          <path
            d="M698 294 Q701 306 713 309 Q701 312 698 324 Q695 312 683 309 Q695 306 698 294Z"
            fill="#f0b8c5"
            className="fyvora-illus-twinkle"
            style={{ animationDelay: '1.1s' }}
          />
        </svg>
      </div>
    );
  }

  if (id === 's2') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[869/458] select-none overflow-x-clip"
      >
        {/* Preview card with pulsing radar rings around eye badge */}
        <img
          src="/images/about/layers/s2-card.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={LAYER_CLS}
        />

        <svg
          aria-hidden="true"
          viewBox="0 0 869 458"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <circle
            cx="773.5"
            cy="88"
            r="56"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0s' }}
          />
          <circle
            cx="773.5"
            cy="88"
            r="56"
            fill="none"
            stroke="#2f7572"
            strokeWidth="4"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '1.2s' }}
          />
        </svg>

        {/* Three live sliding filter rows */}
        <img
          src="/images/about/layers/s2-r1.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-slide-x`}
          style={{ animationDelay: '0s' }}
        />
        <img
          src="/images/about/layers/s2-r2.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-slide-x`}
          style={{ animationDelay: '0.9s', animationDirection: 'reverse' }}
        />
        <img
          src="/images/about/layers/s2-r3.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-slide-x`}
          style={{ animationDelay: '1.6s' }}
        />
      </div>
    );
  }

  if (id === 's3') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[644/496] select-none overflow-x-clip"
      >
        {/* Gently hovering & rocking student ID card */}
        <div className="absolute inset-0 fyvora-illus-medal-sway">
          <img
            src="/images/about/about-s3-profile.webp"
            alt=""
            decoding="async"
            draggable={false}
            className={LAYER_CLS}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 644 496"
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
          >
            <circle
              cx="551.2"
              cy="362.8"
              r="60"
              fill="none"
              stroke="#5cbdb9"
              strokeWidth="5"
              className="fyvora-illus-ripple"
              style={{ animationDelay: '0s' }}
            />
            <circle
              cx="551.2"
              cy="362.8"
              r="60"
              fill="none"
              stroke="#2f7572"
              strokeWidth="4"
              className="fyvora-illus-ripple"
              style={{ animationDelay: '1.2s' }}
            />
            <path
              d="M276 62 Q279 75 292 78 Q279 81 276 94 Q273 81 260 78 Q273 75 276 62Z"
              fill="#5cbdb9"
              className="fyvora-illus-twinkle"
              style={{ animationDelay: '0.2s' }}
            />
            <path
              d="M362 46 Q365 56 375 59 Q365 62 362 72 Q359 62 349 59 Q359 56 362 46Z"
              fill="#f0b8c5"
              className="fyvora-illus-twinkle"
              style={{ animationDelay: '1s' }}
            />
          </svg>
        </div>
      </div>
    );
  }

  if (id === 'f1') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[917/600] select-none overflow-x-clip"
      >
        {/* Laptop & dotted arc */}
        <img
          src="/images/about/layers/f1-base.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={LAYER_CLS}
        />

        {/* Creator profile card floating smoothly to catch the request */}
        <img
          src="/images/about/layers/f1-card.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '84.57% 55.73%', animationDelay: '0.6s' }}
        />

        {/* Animated signal pulse racing along arc + avatar ripple */}
        <svg
          aria-hidden="true"
          viewBox="0 0 917 600"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <path
            d="M230 330 C252 175, 360 72, 480 56 C598 46, 706 86, 766 168"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="7"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="18 100"
            className="fyvora-illus-signal-flow"
          />
          <circle
            cx="776"
            cy="256"
            r="46"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="4"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0.8s' }}
          />
        </svg>

        {/* Soaring paper plane */}
        <img
          src="/images/about/layers/f1-plane.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-plane-fly`}
          style={{ transformOrigin: '51.99% 10.57%' }}
        />
      </div>
    );
  }

  if (id === 'h4') {
    const nodes = [
      { x: 122.6, y: 110.8, delay: '0s' },
      { x: 346.1, y: 111.1, delay: '0.65s' },
      { x: 569.2, y: 111.4, delay: '1.3s' },
    ];
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[716/582] select-none overflow-x-clip"
      >
        {/* Top phase progress card + closed zippered folder */}
        <img
          src="/images/about/layers/h4-progress.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={LAYER_CLS}
        />
        <img
          src="/images/about/layers/h4-folder.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-breathe`}
          style={{ transformOrigin: '30.49% 92%' }}
        />

        {/* Pulsing halo behind floating shield */}
        <span
          aria-hidden="true"
          className="fyvora-illus-glow absolute rounded-full pointer-events-none"
          style={{
            left: '66%',
            top: '50%',
            width: '28%',
            height: '34%',
            background:
              'radial-gradient(circle, rgba(92,189,185,0.52) 0%, rgba(92,189,185,0) 72%)',
          }}
        />

        {/* Sequential milestone rings + shield verification ripples */}
        <svg
          aria-hidden="true"
          viewBox="0 0 716 582"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <path
            d="M122.6 110.8 L569.2 111.4"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="6"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="22 100"
            className="fyvora-illus-signal-flow"
          />
          {nodes.map((n, idx) => (
            <circle
              key={idx}
              cx={n.x}
              cy={n.y}
              r="30"
              fill="none"
              stroke="#5cbdb9"
              strokeWidth="4.2"
              className="fyvora-illus-node-ring"
              style={{ animationDelay: n.delay }}
            />
          ))}
          <circle
            cx="574.8"
            cy="390.5"
            r="84"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="4.8"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0s' }}
          />
          <circle
            cx="574.8"
            cy="390.5"
            r="84"
            fill="none"
            stroke="#2f7572"
            strokeWidth="3.8"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '1.2s' }}
          />
        </svg>

        {/* Floating security shield badge */}
        <img
          src="/images/about/layers/h4-shield.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-float`}
          style={{ transformOrigin: '80.27% 67.09%' }}
        />

        {/* Twinkling sparkles & blush dots */}
        <img
          src="/images/about/layers/h4-sparks-a.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '90.75% 47.63%', animationDelay: '0s' }}
        />
        <img
          src="/images/about/layers/h4-sparks-b.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '68.05% 83.05%', animationDelay: '0.95s' }}
        />
      </div>
    );
  }

  if (id === 's4') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[914/626] select-none overflow-x-clip"
      >
        {/* Shopping tote bag & payment card */}
        <img
          src="/images/about/layers/s4-bag.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '28.83% 52.38%', animationDelay: '0s' }}
        />

        {/* Checkout summary card bobbing in opposite phase */}
        <img
          src="/images/about/layers/s4-summary.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '78.61% 53.04%', animationDelay: '1.3s' }}
        />

        {/* Subtle pulse ring around confirmation checkmark button */}
        <svg
          aria-hidden="true"
          viewBox="0 0 914 626"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <circle
            cx="718.9"
            cy="495.8"
            r="38"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="4.5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0.4s' }}
          />
        </svg>

        {/* Stars & blush dots */}
        <img
          src="/images/about/layers/s4-stars.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '42.04% 40.07%', animationDelay: '0.2s' }}
        />
        <img
          src="/images/about/layers/s4-dots.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-dot-drift`}
          style={{ transformOrigin: '44.66% 32.33%', animationDelay: '1s' }}
        />
      </div>
    );
  }

  if (id === 'f3') {
    const dots = [
      { x: 427.5, y: 176.8, delay: '0s' },
      { x: 427.5, y: 360.5, delay: '0.7s' },
      { x: 427.5, y: 544.1, delay: '1.4s' },
    ];
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[856/722] select-none overflow-x-clip"
      >
        {/* Center vertical dashed timeline */}
        <img
          src="/images/about/layers/f3-timeline.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={LAYER_CLS}
        />

        {/* Animated signal flowing down timeline + milestone dot pulses */}
        <svg
          aria-hidden="true"
          viewBox="0 0 856 722"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <path
            d="M427.5 64 L427.5 660"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="6.5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="18 100"
            className="fyvora-illus-signal-flow"
          />
          {dots.map((d, idx) => (
            <circle
              key={idx}
              cx={d.x}
              cy={d.y}
              r="20"
              fill="none"
              stroke="#5cbdb9"
              strokeWidth="4"
              className="fyvora-illus-node-ring"
              style={{ animationDelay: d.delay }}
            />
          ))}
        </svg>

        {/* Three detached cards floating smoothly in staggered waves */}
        <img
          src="/images/about/layers/f3-plane.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '21.92% 29.01%', animationDelay: '0s' }}
        />
        <img
          src="/images/about/layers/f3-link.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '77.81% 49.93%', animationDelay: '0.85s' }}
        />
        <img
          src="/images/about/layers/f3-bubbles.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '31.01% 78.64%', animationDelay: '1.6s' }}
        />
        <img
          src="/images/about/layers/f3-sparks.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '28% 76%', animationDelay: '0.4s' }}
        />
      </div>
    );
  }

  if (id === 'f4') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[914/584] select-none overflow-x-clip"
      >
        {/* Open-top zippered archive folder */}
        <img
          src="/images/about/layers/f4-folder.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={LAYER_CLS}
        />

        {/* Verified payment receipt + shield gently floating */}
        <img
          src="/images/about/layers/f4-receipt.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-card-float`}
          style={{ transformOrigin: '22.88% 44.75%', animationDelay: '0.3s' }}
        />

        {/* Verification shield + download badge expanding ripple rings */}
        <svg
          aria-hidden="true"
          viewBox="0 0 914 584"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <circle
            cx="336"
            cy="335.4"
            r="60"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="4.5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0.5s' }}
          />
          <circle
            cx="691.2"
            cy="119"
            r="96"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0s' }}
          />
          <circle
            cx="691.2"
            cy="119"
            r="96"
            fill="none"
            stroke="#2f7572"
            strokeWidth="4"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '1.15s' }}
          />
        </svg>

        {/* Bold circular download badge bouncing down into the open folder */}
        <img
          src="/images/about/layers/f4-download.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-download-bounce`}
          style={{ transformOrigin: '75.62% 20.38%' }}
        />

        {/* Stars & blush dot */}
        <img
          src="/images/about/layers/f4-stars.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '53.68% 40.5%', animationDelay: '0s' }}
        />
        <img
          src="/images/about/layers/f4-dot.webp"
          alt=""
          decoding="async"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-dot-drift`}
          style={{ transformOrigin: '45.14% 13.94%', animationDelay: '0.9s' }}
        />
      </div>
    );
  }

  // id === 'f2' — Set Cost & Phases
  const phaseChecks = [
    { x: 176, y: 240, delay: '0s' },
    { x: 238, y: 276, delay: '0.42s' },
    { x: 298, y: 312, delay: '0.84s' },
    { x: 359, y: 348, delay: '1.26s' },
    { x: 421, y: 384, delay: '1.68s' },
  ];

  const coinSparks = [
    { x: 172, y: 332, size: 11, fill: '#5cbdb9', delay: '0s' },
    { x: 204, y: 318, size: 12, fill: '#2f7572', delay: '0.65s' },
    { x: 234, y: 336, size: 10, fill: '#f0b8c5', delay: '1.3s' },
  ];

  return (
    <div
      role="img"
      aria-label={alt}
      className="relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] aspect-[766/500] select-none overflow-x-clip"
    >
      {/* Clipboard & stacked teal coins */}
      <img
        src="/images/about/layers/f2-board.webp"
        alt=""
        decoding="async"
        draggable={false}
        className={LAYER_CLS}
      />

      {/* Sequential phase checkmark ripples + rising coin sparkles */}
      <svg
        aria-hidden="true"
        viewBox="0 0 766 500"
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      >
        {phaseChecks.map((c, idx) => (
          <circle
            key={idx}
            cx={c.x}
            cy={c.y}
            r="22"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="4.2"
            className="fyvora-illus-node-ring"
            style={{ animationDelay: c.delay }}
          />
        ))}
        {coinSparks.map((s, idx) => (
          <path
            key={`cs-${idx}`}
            d={`M${s.x} ${s.y - s.size} Q${s.x + 2} ${s.y - 2} ${s.x + s.size} ${s.y} Q${s.x + 2} ${s.y + 2} ${s.x} ${s.y + s.size} Q${s.x - 2} ${s.y + 2} ${s.x - s.size} ${s.y} Q${s.x - 2} ${s.y - 2} ${s.x} ${s.y - s.size}Z`}
            fill={s.fill}
            className="fyvora-illus-coin-rise"
            style={{ animationDelay: s.delay }}
          />
        ))}
      </svg>

      {/* Writing pencil bobbing smoothly above checklist */}
      <img
        src="/images/about/layers/f2-pencil.webp"
        alt=""
        decoding="async"
        draggable={false}
        className={`${LAYER_CLS} fyvora-illus-pencil-bob`}
        style={{ transformOrigin: '74.04% 22.04%' }}
      />
    </div>
  );
}
