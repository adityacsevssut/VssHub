import React from 'react';

const LAYER_CLS =
  'absolute inset-0 w-full h-full object-contain pointer-events-none select-none';

/**
 * Animated layered cutouts for the 4 homepage "Why to Choose Fyvora" illustrations.
 * Each asset shares the exact canvas dimensions of its parent so layers align with
 * zero drift across viewports, while moving independently via CSS keyframes.
 */
export default function WhyFyvoraIllustration({ step, alt }) {
  if (step === '01') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px] aspect-[920/683] select-none overflow-visible"
      >
        {/* Strong pulsing teal glow behind floating shield */}
        <span
          aria-hidden="true"
          className="fyvora-illus-glow absolute rounded-full pointer-events-none"
          style={{
            left: '34%',
            top: '21%',
            width: '32%',
            height: '42%',
            background:
              'radial-gradient(circle, rgba(92,189,185,0.58) 0%, rgba(92,189,185,0) 72%)',
          }}
        />

        {/* Collaborating peers (visible grounded breathing) */}
        <img
          src="/images/features/layers/why-01-base.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-breathe`}
          style={{ transformOrigin: '50% 96%' }}
        />

        {/* Dual expanding verification ripple rings around the shield */}
        <svg
          aria-hidden="true"
          viewBox="0 0 920 683"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <circle
            cx="460"
            cy="288"
            r="74"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0s' }}
          />
          <circle
            cx="460"
            cy="288"
            r="74"
            fill="none"
            stroke="#2f7572"
            strokeWidth="4"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '1.2s' }}
          />
        </svg>

        {/* Pronounced floating verified shield */}
        <img
          src="/images/features/layers/why-01-shield.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-float`}
          style={{ transformOrigin: '49.95% 42.78%' }}
        />

        {/* Staggered twinkling sparkles & dots */}
        <img
          src="/images/features/layers/why-01-star-a.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '56.83% 30.34%', animationDelay: '0s' }}
        />
        <img
          src="/images/features/layers/why-01-star-b.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '40.81% 49.72%', animationDelay: '0.85s' }}
        />
        <img
          src="/images/features/layers/why-01-dots-a.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-dot-drift`}
          style={{ transformOrigin: '57.01% 32.11%', animationDelay: '0.35s' }}
        />
        <img
          src="/images/features/layers/why-01-dots-b.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-dot-drift`}
          style={{ transformOrigin: '42.08% 50.70%', animationDelay: '1.25s' }}
        />
      </div>
    );
  }

  if (step === '02') {
    const coinSparks = [
      { x: 275, y: 422, fill: '#5cbdb9', delay: '0s', size: 11 },
      { x: 352, y: 370, fill: '#2f7572', delay: '0.55s', size: 12 },
      { x: 424, y: 314, fill: '#f0b8c5', delay: '1.1s', size: 11 },
      { x: 494, y: 248, fill: '#5cbdb9', delay: '1.65s', size: 13 },
    ];

    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px] aspect-[629/526] select-none overflow-visible"
      >
        {/* Strong pulsing aura behind verified checkmark badge */}
        <span
          aria-hidden="true"
          className="fyvora-illus-glow absolute rounded-full pointer-events-none"
          style={{
            left: '72%',
            top: '12%',
            width: '28%',
            height: '34%',
            background:
              'radial-gradient(circle, rgba(47,117,114,0.48) 0%, rgba(92,189,185,0) 70%)',
            animationDuration: '2.5s',
          }}
        />

        {/* Wallet, hanging price tag & coin stacks */}
        <img
          src="/images/features/layers/why-02-base.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={LAYER_CLS}
        />

        {/* Expanding verification radar rings + rising coin sparkles */}
        <svg
          aria-hidden="true"
          viewBox="0 0 629 526"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <circle
            cx="543.4"
            cy="149.4"
            r="46"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="4.5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0s' }}
          />
          <circle
            cx="543.4"
            cy="149.4"
            r="46"
            fill="none"
            stroke="#2f7572"
            strokeWidth="3.5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '1.2s' }}
          />

          {/* 4 rising diamond sparkles lifting off the coin stack tops */}
          {coinSparks.map((s, idx) => (
            <path
              key={idx}
              d={`M${s.x} ${s.y - s.size} Q${s.x + 2} ${s.y - 2} ${s.x + s.size} ${s.y} Q${s.x + 2} ${s.y + 2} ${s.x} ${s.y + s.size} Q${s.x - 2} ${s.y + 2} ${s.x - s.size} ${s.y} Q${s.x - 2} ${s.y - 2} ${s.x} ${s.y - s.size}Z`}
              fill={s.fill}
              className="fyvora-illus-coin-rise"
              style={{ animationDelay: s.delay }}
            />
          ))}
        </svg>

        {/* Punchy pulsing & twisting circular checkmark badge */}
        <img
          src="/images/features/layers/why-02-badge.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-float-badge`}
          style={{ transformOrigin: '86.39% 28.40%' }}
        />

        {/* Independently spin-twinkling sparkles & bouncing blush dots */}
        <img
          src="/images/features/layers/why-02-star-left.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '13.92% 20.88%', animationDelay: '0s' }}
        />
        <img
          src="/images/features/layers/why-02-star-top.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '63.22% 13.18%', animationDelay: '0.65s' }}
        />
        <img
          src="/images/features/layers/why-02-star-right.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-twinkle`}
          style={{ transformOrigin: '93.36% 45.24%', animationDelay: '1.25s' }}
        />
        <img
          src="/images/features/layers/why-02-dots-a.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-dot-drift`}
          style={{ transformOrigin: '29.67% 33.41%', animationDelay: '0.3s' }}
        />
        <img
          src="/images/features/layers/why-02-dots-b.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-dot-drift`}
          style={{ transformOrigin: '59.30% 42.62%', animationDelay: '1.4s' }}
        />
      </div>
    );
  }

  if (step === '03') {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px] aspect-[712/634] select-none overflow-visible"
      >
        {/* Laptop & ready-to-edit floating slide cards */}
        <img
          src="/images/features/layers/why-03-base.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={LAYER_CLS}
        />

        {/* Dual expanding pulse rings around the desk alarm clock dial */}
        <svg
          aria-hidden="true"
          viewBox="0 0 712 634"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          <circle
            cx="490"
            cy="315"
            r="56"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="4.5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '0s', animationDuration: '2s' }}
          />
          <circle
            cx="490"
            cy="315"
            r="56"
            fill="none"
            stroke="#2f7572"
            strokeWidth="3.5"
            className="fyvora-illus-ripple"
            style={{ animationDelay: '1s', animationDuration: '2s' }}
          />
        </svg>

        {/* Continuous lively alarm clock bounce & rock */}
        <img
          src="/images/features/layers/why-03-clock.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={`${LAYER_CLS} fyvora-illus-tick`}
          style={{ transformOrigin: '70.06% 61.80%' }}
        />

        {/* Blush coffee mug */}
        <img
          src="/images/features/layers/why-03-mug.webp"
          alt=""
          loading="lazy"
          draggable={false}
          className={LAYER_CLS}
        />

        {/* Thick rising steam wisps + lively card sparkles */}
        <svg
          aria-hidden="true"
          viewBox="0 0 712 634"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        >
          {/* Prominent rising steam waves above pink mug rim (614, 329) */}
          <path
            d="M594 334 C582 310, 608 290, 595 264"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="7"
            strokeLinecap="round"
            className="fyvora-illus-steam"
            style={{ animationDelay: '0s' }}
          />
          <path
            d="M615 330 C628 304, 601 282, 617 254"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="7"
            strokeLinecap="round"
            className="fyvora-illus-steam"
            style={{ animationDelay: '0.85s' }}
          />
          <path
            d="M636 335 C625 312, 648 292, 635 268"
            fill="none"
            stroke="#5cbdb9"
            strokeWidth="6.5"
            strokeLinecap="round"
            className="fyvora-illus-steam"
            style={{ animationDelay: '1.7s' }}
          />

          {/* Crisp twinkling sparkles floating beside the slide cards */}
          <path
            d="M210 72 Q213 85 226 88 Q213 91 210 104 Q207 91 194 88 Q207 85 210 72Z"
            fill="#5cbdb9"
            className="fyvora-illus-twinkle"
            style={{ animationDelay: '0.2s' }}
          />
          <path
            d="M506 42 Q509 53 520 56 Q509 59 506 70 Q503 59 492 56 Q503 53 506 42Z"
            fill="#f0b8c5"
            className="fyvora-illus-twinkle"
            style={{ animationDelay: '1.05s' }}
          />
          <circle
            cx="332"
            cy="32"
            r="8"
            fill="#2f7572"
            className="fyvora-illus-dot-drift"
            style={{ animationDelay: '0.6s' }}
          />
        </svg>
      </div>
    );
  }

  // Step '04' — Topper-Tested Resources (DSA binary tree + AI neural cube + gold medal)
  const treeNodes = [
    { x: 456, y: 38, delay: 0.0 },
    { x: 393, y: 91, delay: 0.25 },
    { x: 520, y: 91, delay: 0.4 },
    { x: 358, y: 151, delay: 0.6 },
    { x: 427, y: 151, delay: 0.75 },
    { x: 485, y: 151, delay: 0.9 },
    { x: 554, y: 151, delay: 1.05 },
    { x: 399, y: 211, delay: 1.2 },
    { x: 455, y: 211, delay: 1.35 },
    { x: 526, y: 211, delay: 1.5 },
    { x: 582, y: 211, delay: 1.65 },
    { x: 375, y: 271, delay: 1.8 },
    { x: 477, y: 281, delay: 1.95 },
    { x: 424, y: 321, delay: 2.15 },
  ];

  const cubeVertices = [
    { x: 521.5, y: 340, delay: 0.1 },
    { x: 455, y: 379, delay: 0.5 },
    { x: 588.2, y: 379, delay: 0.85 },
    { x: 521.6, y: 418, delay: 1.2 },
    { x: 455, y: 456, delay: 1.6 },
    { x: 588.3, y: 456, delay: 1.95 },
    { x: 521.7, y: 495, delay: 2.3 },
  ];

  const medalSparks = [
    { x: 108, y: 424, size: 11, fill: '#e8c468', delay: '0s' },
    { x: 244, y: 404, size: 12, fill: '#5cbdb9', delay: '0.7s' },
    { x: 132, y: 506, size: 10, fill: '#f0b8c5', delay: '1.3s' },
  ];

  return (
    <div
      role="img"
      aria-label={alt}
      className="relative w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px] aspect-[640/548] select-none overflow-visible"
    >
      {/* Stacked reference books */}
      <img
        src="/images/features/layers/why-04-books.webp"
        alt=""
        loading="lazy"
        draggable={false}
        className={LAYER_CLS}
      />

      {/* Tablet, DSA binary tree & AI neural cube */}
      <img
        src="/images/features/layers/why-04-base.webp"
        alt=""
        loading="lazy"
        draggable={false}
        className={LAYER_CLS}
      />

      {/* Vivid live traversal streams, node activations & medal sparkles */}
      <svg
        aria-hidden="true"
        viewBox="0 0 640 548"
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      >
        {/* Bright signal streams racing top-down through tree branches */}
        <path
          d="M456 38 L393 91 L427 151 L399 211 L375 271 L424 321"
          fill="none"
          stroke="#5cbdb9"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          strokeDasharray="20 100"
          className="fyvora-illus-signal-flow"
          style={{ animationDelay: '0s' }}
        />
        <path
          d="M456 38 L520 91 L554 151 L526 211 L477 281 L424 321"
          fill="none"
          stroke="#2f7572"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          strokeDasharray="20 100"
          className="fyvora-illus-signal-flow"
          style={{ animationDelay: '1.25s' }}
        />
        <path
          d="M456 38 L393 91 L358 151"
          fill="none"
          stroke="#9bd7d4"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          strokeDasharray="28 100"
          className="fyvora-illus-signal-flow"
          style={{ animationDelay: '0.6s' }}
        />
        <path
          d="M520 91 L485 151 L526 211 L582 211"
          fill="none"
          stroke="#f0b8c5"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          strokeDasharray="24 100"
          className="fyvora-illus-signal-flow"
          style={{ animationDelay: '1.75s' }}
        />

        {/* Bold expanding pulse rings on DSA binary tree nodes */}
        {treeNodes.map((n, i) => (
          <g key={`t-${i}`}>
            <circle
              cx={n.x}
              cy={n.y}
              r="14.5"
              fill="none"
              stroke={i % 2 === 0 ? '#5cbdb9' : '#2f7572'}
              strokeWidth="4"
              className="fyvora-illus-node-ring"
              style={{ animationDelay: `${n.delay}s` }}
            />
            <circle
              cx={n.x}
              cy={n.y}
              r="6"
              fill="#ffffff"
              className="fyvora-illus-node-core"
              style={{ animationDelay: `${n.delay}s` }}
            />
          </g>
        ))}

        {/* Neural cube vertex pulse rings + flashing bright core dots */}
        {cubeVertices.map((v, i) => (
          <g key={`c-${i}`}>
            <circle
              cx={v.x}
              cy={v.y}
              r="10"
              fill="none"
              stroke="#2f7572"
              strokeWidth="3.8"
              className="fyvora-illus-node-ring"
              style={{ animationDelay: `${v.delay}s` }}
            />
            <circle
              cx={v.x}
              cy={v.y}
              r="5.5"
              fill="#f4a8b8"
              className="fyvora-illus-node-core"
              style={{ animationDelay: `${v.delay}s` }}
            />
          </g>
        ))}

        {/* Celebratory twinkling sparkles around gold medal */}
        {medalSparks.map((s, idx) => (
          <path
            key={`m-${idx}`}
            d={`M${s.x} ${s.y - s.size} Q${s.x + 2} ${s.y - 2} ${s.x + s.size} ${s.y} Q${s.x + 2} ${s.y + 2} ${s.x} ${s.y + s.size} Q${s.x - 2} ${s.y + 2} ${s.x - s.size} ${s.y} Q${s.x - 2} ${s.y - 2} ${s.x} ${s.y - s.size}Z`}
            fill={s.fill}
            className="fyvora-illus-twinkle"
            style={{ animationDelay: s.delay }}
          />
        ))}
      </svg>

      {/* Pronounced hovering & swaying gold star medal */}
      <img
        src="/images/features/layers/why-04-medal.webp"
        alt=""
        loading="lazy"
        draggable={false}
        className={`${LAYER_CLS} fyvora-illus-medal-sway`}
        style={{ transformOrigin: '24.53% 79.41%' }}
      />
    </div>
  );
}
