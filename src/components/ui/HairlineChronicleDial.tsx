"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/types/corpus";

const CHRONICLE_PROPHETS: Array<{ slug: string; nameAr: string }> = [
  { slug: "adam", nameAr: "آدم" },
  { slug: "idris", nameAr: "إدريس" },
  { slug: "nuh", nameAr: "نوح" },
  { slug: "hud", nameAr: "هود" },
  { slug: "salih", nameAr: "صالح" },
  { slug: "ibrahim", nameAr: "إبراهيم" },
  { slug: "lut", nameAr: "لوط" },
  { slug: "ismail", nameAr: "إسماعيل" },
  { slug: "ishaq", nameAr: "إسحاق" },
  { slug: "yaqub", nameAr: "يعقوب" },
  { slug: "yusuf", nameAr: "يوسف" },
  { slug: "ayyub", nameAr: "أيوب" },
  { slug: "shuayb", nameAr: "شعيب" },
  { slug: "musa", nameAr: "موسى" },
  { slug: "harun", nameAr: "هارون" },
  { slug: "dhul-kifl", nameAr: "ذو الكفل" },
  { slug: "dawud", nameAr: "داود" },
  { slug: "sulayman", nameAr: "سليمان" },
  { slug: "ilyas", nameAr: "إلياس" },
  { slug: "alyasa", nameAr: "اليسع" },
  { slug: "yunus", nameAr: "يونس" },
  { slug: "zakariyya", nameAr: "زكريا" },
  { slug: "yahya", nameAr: "يحيى" },
  { slug: "isa", nameAr: "عيسى" },
  { slug: "muhammad", nameAr: "محمد ﷺ" },
];

/**
 * Hairline Idea 3 — Chronicle Dial (Astrolabe).
 * Isometric dial carrying 25 prophet nodes with drag friction & detent snapping.
 */
export function HairlineChronicleDial({
  locale,
  className = "",
}: {
  locale: Locale;
  className?: string;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const stateRef = useRef({ angle: 0, vel: 0, dragging: false, lastX: 0, topIdx: 0 });
  const [activeProphet, setActiveProphet] = useState(CHRONICLE_PROPHETS[0]);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function layout(angle: number) {
      let topIdx = 0;
      let minY = 999;
      for (let i = 0; i < 25; i++) {
        const a = angle + (i / 25) * Math.PI * 2 - Math.PI / 2;
        const cx = 160 + Math.cos(a) * 98;
        const cy = 104 + Math.sin(a) * 50;
        const c = dotRefs.current[i];
        if (c) {
          c.setAttribute("cx", cx.toFixed(2));
          c.setAttribute("cy", cy.toFixed(2));
        }
        if (cy < minY) {
          minY = cy;
          topIdx = i;
        }
      }
      for (let i = 0; i < 25; i++) {
        const c = dotRefs.current[i];
        if (!c) continue;
        const hi = i === topIdx;
        c.setAttribute("r", hi ? "5.2" : "3.1");
        c.setAttribute("fill", hi ? "var(--gold)" : "var(--surface)");
        c.setAttribute("stroke", hi ? "var(--accent)" : "var(--border)");
      }
      if (topIdx !== stateRef.current.topIdx) {
        stateRef.current.topIdx = topIdx;
        setActiveProphet(CHRONICLE_PROPHETS[topIdx]);
      }
    }

    layout(0);
    if (reducedMotion) return;

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      if (!st.dragging) {
        if (Math.abs(st.vel) < 0.0015) {
          st.angle += 0.14 * dt;
        } else {
          st.angle += st.vel;
          st.vel *= 0.94;
          if (Math.abs(st.vel) < 0.001) {
            const step = (Math.PI * 2) / 25;
            const snapped = Math.round(st.angle / step) * step;
            st.angle += (snapped - st.angle) * 0.08;
          }
        }
      }
      layout(st.angle);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    stateRef.current.lastX = e.clientX;
    stateRef.current.vel = dx * 0.015;
    stateRef.current.angle += dx * 0.011;
  }

  function handlePointerUp() {
    stateRef.current.dragging = false;
  }

  return (
    <div className={`relative flex flex-col items-center gap-1 ${className}`}>
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex h-36 w-56 cursor-grab touch-none items-center justify-center select-none active:cursor-grabbing sm:w-64"
        aria-hidden="true"
      >
        <svg viewBox="0 0 320 200" fill="none" className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="160" cy="114" rx="108" ry="56" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.35" />
          <ellipse cx="160" cy="104" rx="98" ry="50" fill="none" stroke="var(--border)" strokeWidth="1.1" />
          <ellipse cx="160" cy="104" rx="56" ry="28" fill="none" stroke="var(--gold)" strokeWidth="1.15" strokeDasharray="4 4" />
          <circle cx="160" cy="104" r="4.8" fill="var(--accent)" opacity="0.9" />
          <line x1="160" y1="42" x2="160" y2="59" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" />
          {CHRONICLE_PROPHETS.map((p, i) => (
            <circle
              key={p.slug}
              ref={(el) => { dotRefs.current[i] = el; }}
              r="3.2"
              fill="var(--surface)"
              stroke="var(--border)"
              strokeWidth="1.4"
            />
          ))}
        </svg>
      </div>

      <Link
        href={`/${locale}/prophets/${activeProphet.slug}`}
        className="inline-flex min-h-[32px] items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-bold text-[var(--accent)] shadow-sm transition-colors hover:border-[var(--accent)]"
      >
        {activeProphet.nameAr}
      </Link>
    </div>
  );
}
