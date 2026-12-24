"use client";

import React, { useEffect, useState } from "react";

/**
 * Restrained Hairline-style isometric geometric line ornament for the Home Hero.
 * Depicts layered manuscript folios & an octagonal star in single-stroke SVG lines
 * that gently respond to pointer coordinates when motion is allowed.
 */
export function HairlineHeroFigure() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setOffset({ x: nx * 6, y: ny * 5 });
  }

  function handlePointerLeave() {
    setOffset({ x: 0, y: 0 });
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex h-44 w-44 items-center justify-center select-none sm:h-52 sm:w-52"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 220 220"
        fill="none"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Base isometric folio */}
        <g
          style={{
            transform: `translate(${offset.x * 0.4}px, ${offset.y * 0.4}px)`,
            transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <g className="animate-hero-float-base">
          <path
            d="M110 42 L176 80 L110 118 L44 80 Z"
            stroke="var(--border)"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d="M44 102 L110 140 L176 102"
            stroke="var(--border)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M44 124 L110 162 L176 124"
            stroke="var(--border)"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          </g>
        </g>

        {/* Middle emerald timeline plane */}
        <g
          style={{
            transform: `translate(${offset.x * 0.85}px, ${offset.y * 0.85}px)`,
            transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <g className="animate-hero-float-mid">
          <path
            d="M110 56 L160 85 L110 114 L60 85 Z"
            stroke="var(--accent)"
            strokeOpacity="0.6"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Timeline nodes */}
          <circle cx="88" cy="85" r="2.6" stroke="var(--accent)" strokeWidth="1.3" fill="var(--bg)" />
          <circle cx="110" cy="85" r="3" stroke="var(--gold)" strokeWidth="1.4" fill="var(--bg)" />
          <circle cx="132" cy="85" r="2.6" stroke="var(--accent)" strokeWidth="1.3" fill="var(--bg)" />
          <line x1="91" y1="85" x2="107" y2="85" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="1.2" />
          <line x1="113" y1="85" x2="129" y2="85" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="1.2" />
          </g>
        </g>

        {/* Subtle geometric Rub el Hizb emblem above */}
        <g
          style={{
            transform: `translate(${offset.x * 1.25}px, ${offset.y * 1.25}px)`,
            transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <g className="animate-hero-float-top">
            <g className="animate-hero-emblem-spin">
              <rect
                x="96"
                y="18"
                width="28"
                height="28"
                rx="3"
                stroke="var(--gold)"
                strokeWidth="1.35"
              />
              <rect
                x="96"
                y="18"
                width="28"
                height="28"
                rx="3"
                transform="rotate(45 110 32)"
                stroke="var(--gold)"
                strokeOpacity="0.7"
                strokeWidth="1.25"
              />
            </g>
            <circle cx="110" cy="32" r="3.2" stroke="var(--accent)" strokeWidth="1.3" />
          </g>
        </g>
      </svg>
    </div>
  );
}
