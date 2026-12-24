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

const SHEET_COUNT = 9;

/**
 * Hairline Idea 1 — Folio Riffle.
 * Interactive row of isometric manuscript sheets representing saved bookmarks, notes & stories.
 */
export function HairlineFolioRiffle({ className = "" }: { className?: string }) {
  const groupRefs = useRef<Array<SVGGElement | null>>([]);
  const bodyRefs = useRef<Array<SVGPathElement | null>>([]);
  const lineRefs = useRef<Array<SVGLineElement | null>>([]);
  const dotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef({ active: false, hover: -1 });

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const springsY: SpringState[] = Array.from({ length: SHEET_COUNT }, () => ({ x: 0, v: 0 }));
    const springsX: SpringState[] = Array.from({ length: SHEET_COUNT }, () => ({ x: 0, v: 0 }));

    function applyRest() {
      for (let i = 0; i < SHEET_COUNT; i++) {
        groupRefs.current[i]?.setAttribute("transform", "translate(0, 0)");
        bodyRefs.current[i]?.setAttribute("stroke", "var(--border)");
        bodyRefs.current[i]?.setAttribute("stroke-width", "1.35");
        lineRefs.current[i]?.setAttribute("stroke", "var(--border)");
        dotRefs.current[i]?.setAttribute("fill", "var(--bg)");
      }
      if (readoutRef.current) readoutRef.current.textContent = "rest";
    }

    if (reducedMotion) {
      applyRest();
      return;
    }

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const sec = now / 1000;
      const p = pointerRef.current;

      const hoverIdx = p.active
        ? p.hover
        : Math.floor((Math.sin(sec * 0.5) * 0.5 + 0.5) * (SHEET_COUNT - 0.01));

      for (let i = 0; i < SHEET_COUNT; i++) {
        const dist = hoverIdx >= 0 ? Math.abs(i - hoverIdx) : 99;
        const targetY = hoverIdx === i ? -22 : hoverIdx >= 0 ? -Math.max(0, 9 - dist * 3.5) : 0;
        const targetX =
          hoverIdx >= 0 && i !== hoverIdx
            ? i < hoverIdx
              ? -Math.max(0, 10 - dist * 2.5)
              : Math.max(0, 10 - dist * 2.5)
            : 0;

        const y = stepSpring(springsY[i], targetY, 130, 15, dt);
        const x = stepSpring(springsX[i], targetX, 130, 15, dt);
        groupRefs.current[i]?.setAttribute("transform", `translate(${x.toFixed(2)}, ${y.toFixed(2)})`);

        const hi = hoverIdx === i;
        bodyRefs.current[i]?.setAttribute("stroke", hi ? "var(--accent)" : "var(--border)");
        bodyRefs.current[i]?.setAttribute("stroke-width", hi ? "2.1" : "1.35");
        lineRefs.current[i]?.setAttribute("stroke", hi ? "var(--accent)" : "var(--border)");
        dotRefs.current[i]?.setAttribute("fill", hi ? "var(--gold)" : "var(--bg)");
      }

      if (readoutRef.current) {
        readoutRef.current.textContent =
          hoverIdx >= 0 ? `folio ${String(hoverIdx + 1).padStart(2, "0")}` : "rest";
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width));
    pointerRef.current.active = true;
    pointerRef.current.hover = Math.floor(rel * SHEET_COUNT);
  }

  function handlePointerLeave() {
    pointerRef.current.active = false;
    pointerRef.current.hover = -1;
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative flex h-36 w-52 cursor-pointer items-center justify-center select-none sm:h-40 sm:w-60 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 320 220" fill="none" className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        {Array.from({ length: SHEET_COUNT }).map((_, i) => {
          const baseX = 58 + i * 24;
          const baseY = 152 - i * 7;
          return (
            <g key={i} ref={(el) => { groupRefs.current[i] = el; }}>
              <path
                ref={(el) => { bodyRefs.current[i] = el; }}
                d={`M${baseX - 34},${baseY - 12} L${baseX + 34},${baseY - 32} L${baseX + 34},${baseY + 24} L${baseX - 34},${baseY + 44} Z`}
                fill="var(--surface)"
                stroke="var(--border)"
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <line
                ref={(el) => { lineRefs.current[i] = el; }}
                x1={baseX - 20}
                y1={baseY - 2}
                x2={baseX + 18}
                y2={baseY - 13}
                stroke="var(--border)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <line
                x1={baseX - 20}
                y1={baseY + 10}
                x2={baseX + 10}
                y2={baseY + 1}
                stroke="var(--border)"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
              <circle
                ref={(el) => { dotRefs.current[i] = el; }}
                cx={baseX + 18}
                cy={baseY - 19}
                r="2.4"
                fill="var(--bg)"
                stroke="var(--gold)"
                strokeWidth="1.2"
              />
            </g>
          );
        })}
      </svg>

      <span
        ref={readoutRef}
        dir="ltr"
        className="pointer-events-none absolute bottom-1 end-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]/95 px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--accent)] shadow-sm"
      >
        rest
      </span>
    </div>
  );
}
