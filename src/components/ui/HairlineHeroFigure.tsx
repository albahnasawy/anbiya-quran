"use client";

import React, { useEffect, useRef } from "react";

interface SpringState {
  x: number;
  v: number;
}

function stepSpring(s: SpringState, target: number, k: number, d: number, dt: number): number {
  const a = (target - s.x) * k - s.v * d;
  s.v += a * dt;
  s.x += s.v * dt;
  return s.x;
}

const LAYER_LABELS = ["السور", "المراحل", "الآيات", "النجمة"];

/**
 * Hairline Idea 2 — Layered Mushaf.
 * Real spring-physics isometric planes representing surahs, stages, verses, and the Rub el Hizb emblem.
 * Horizontal pointer scrubs layer separation; vertical pointer highlights a layer.
 */
export function HairlineHeroFigure() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<Array<SVGGElement | null>>([null, null, null, null]);
  const mainStrokeRefs = useRef<Array<SVGElement | null>>([null, null, null, null]);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef({ active: false, gapTarget: 16, pick: -1 });

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gapSpring: SpringState = { x: 16, v: 0 };
    const baseStrokes = ["var(--border)", "var(--accent)", "var(--border)", "var(--gold)"];

    function applyFrame(gap: number, pick: number) {
      for (let i = 0; i < 4; i++) {
        const g = layerRefs.current[i];
        const m = mainStrokeRefs.current[i];
        const dy = (1.5 - i) * gap;
        if (g) g.setAttribute("transform", `translate(0, ${dy.toFixed(2)})`);
        if (m) {
          const hi = pick === i;
          m.setAttribute("stroke", hi ? "var(--accent)" : baseStrokes[i]);
          m.setAttribute("stroke-width", hi ? "2.15" : i === 1 ? "1.6" : "1.35");
        }
      }
      if (readoutRef.current) {
        readoutRef.current.textContent = pick >= 0 ? LAYER_LABELS[pick] : "rest";
      }
    }

    if (reducedMotion) {
      applyFrame(16, -1);
      return;
    }

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const sec = now / 1000;
      const p = pointerRef.current;

      const targetGap = p.active ? p.gapTarget : 16 + Math.sin(sec * 0.65) * 9;
      const pick = p.active ? p.pick : Math.floor((Math.sin(sec * 0.45) * 0.5 + 0.5) * 3.99);
      const gap = stepSpring(gapSpring, targetGap, 105, 16, dt);

      applyFrame(gap, pick);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    pointerRef.current.active = true;
    pointerRef.current.gapTarget = 9 + nx * 24;
    pointerRef.current.pick = Math.max(0, Math.min(3, Math.floor(ny * 4)));
  }

  function handlePointerLeave() {
    pointerRef.current.active = false;
    pointerRef.current.gapTarget = 16;
    pointerRef.current.pick = -1;
  }

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex h-48 w-48 cursor-pointer items-center justify-center select-none sm:h-56 sm:w-56"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 240 220"
        fill="none"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Layer 0: Base folio (السور) */}
        <g ref={(el) => { layerRefs.current[0] = el; }}>
          <path
            ref={(el) => { mainStrokeRefs.current[0] = el; }}
            d="M120 74 L192 114 L120 154 L48 114 Z"
            fill="var(--surface)"
            fillOpacity="0.65"
            stroke="var(--border)"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 1: Timeline plane (المراحل) */}
        <g ref={(el) => { layerRefs.current[1] = el; }}>
          <path
            ref={(el) => { mainStrokeRefs.current[1] = el; }}
            d="M120 80 L182 114 L120 148 L58 114 Z"
            fill="var(--surface)"
            fillOpacity="0.72"
            stroke="var(--accent)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="90" y1="114" x2="150" y2="114" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="90" cy="114" r="2.8" fill="var(--bg)" stroke="var(--accent)" strokeWidth="1.35" />
          <circle cx="120" cy="114" r="3.4" fill="var(--bg)" stroke="var(--gold)" strokeWidth="1.45" />
          <circle cx="150" cy="114" r="2.8" fill="var(--bg)" stroke="var(--accent)" strokeWidth="1.35" />
        </g>

        {/* Layer 2: Verses plane (الآيات) */}
        <g ref={(el) => { layerRefs.current[2] = el; }}>
          <path
            ref={(el) => { mainStrokeRefs.current[2] = el; }}
            d="M120 86 L172 114 L120 142 L68 114 Z"
            fill="var(--surface)"
            fillOpacity="0.78"
            stroke="var(--border)"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 3: Rub el Hizb emblem (النجمة) */}
        <g ref={(el) => { layerRefs.current[3] = el; }}>
          <rect
            ref={(el) => { mainStrokeRefs.current[3] = el; }}
            x="105"
            y="99"
            width="30"
            height="30"
            rx="3"
            fill="var(--surface)"
            stroke="var(--gold)"
            strokeWidth="1.45"
          />
          <rect
            x="105"
            y="99"
            width="30"
            height="30"
            rx="3"
            transform="rotate(45 120 114)"
            fill="none"
            stroke="var(--gold)"
            strokeWidth="1.3"
          />
          <circle cx="120" cy="114" r="3.5" fill="var(--bg)" stroke="var(--accent)" strokeWidth="1.4" />
        </g>
      </svg>

      <span
        ref={readoutRef}
        className="pointer-events-none absolute bottom-1 start-1/2 -translate-x-1/2 rounded-lg border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent)] shadow-sm"
      >
        rest
      </span>
    </div>
  );
}
