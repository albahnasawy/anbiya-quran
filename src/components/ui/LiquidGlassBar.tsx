"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";

interface LiquidGlassBarProps {
  children: React.ReactNode;
  className?: string;
  radius?: number;
  blur?: number;
  scale?: number;
}

function buildDisplacementMapUri(width: number, height: number, radius: number): string {
  const safeW = Math.max(120, Math.round(width));
  const safeH = Math.max(40, Math.round(height));
  const safeR = Math.min(radius, Math.round(safeH / 2));
  const blurStdDev = Math.max(4, Math.round(safeR * 0.35));
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${safeW}' height='${safeH}'><defs><linearGradient id='gx' x1='0%' y1='0%' x2='100%' y2='0%'><stop offset='0%' stop-color='#000'/><stop offset='100%' stop-color='#f00'/></linearGradient><linearGradient id='gy' x1='0%' y1='0%' x2='0%' y2='100%'><stop offset='0%' stop-color='#000'/><stop offset='100%' stop-color='#0f0'/></linearGradient><filter id='b'><feGaussianBlur stdDeviation='${blurStdDev}'/></filter></defs><rect width='${safeW}' height='${safeH}' rx='${safeR}' fill='url(#gx)' style='mix-blend-mode:screen'/><rect width='${safeW}' height='${safeH}' rx='${safeR}' fill='url(#gy)' style='mix-blend-mode:screen'/><rect width='${safeW}' height='${safeH}' rx='${safeR}' fill='#808080' filter='url(#b)'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * Apple HIG-aligned Liquid Glass floating control bar.
 * Strictly reserved for navigation/floating control layers, never over reading text.
 */
export function LiquidGlassBar({
  children,
  className = "",
  radius = 22,
  blur = 14,
  scale = -24,
}: LiquidGlassBarProps) {
  const rawId = useId();
  const filterId = `lg-${rawId.replace(/:/g, "")}`;
  const containerRef = useRef<HTMLDivElement>(null);

  const [size, setSize] = useState({ width: 960, height: 60 });
  const [enableSvgRefraction, setEnableSvgRefraction] = useState(false);

  useEffect(() => {
    const reduceTransparency = window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ua = navigator.userAgent;
    const isChromium = /Chrome\//.test(ua) || /Edg\//.test(ua);
    const isDesktop = window.innerWidth >= 768;

    if (isChromium && isDesktop && !reduceTransparency && !reduceMotion) {
      setEnableSvgRefraction(true);
    }

    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mapHref = useMemo(
    () => buildDisplacementMapUri(size.width, size.height, radius),
    [size.width, size.height, radius]
  );

  const backdropValue = enableSvgRefraction
    ? `blur(${blur}px) url(#${filterId}) saturate(1.22)`
    : `blur(${blur}px) saturate(1.15)`;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      style={{
        borderRadius: `${radius}px`,
        border: "1px solid var(--glass-border)",
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.08)",
      }}
    >
      {enableSvgRefraction && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={0}
          height={0}
          style={{ position: "absolute", overflow: "hidden", pointerEvents: "none" }}
          aria-hidden="true"
        >
          <defs>
            <filter id={filterId} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
              <feImage
                result="dispMap"
                x={0}
                y={0}
                width={size.width}
                height={size.height}
                preserveAspectRatio="none"
                href={mapHref}
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale={scale}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      {/* Layer 0: Refraction + Frosted Backdrop */}
      <div
        className="liquid-glass-refract pointer-events-none absolute inset-0"
        style={{
          borderRadius: "inherit",
          backdropFilter: backdropValue,
          WebkitBackdropFilter: backdropValue,
          isolation: "isolate",
        }}
      />

      {/* Layer 1: Adaptive Theme Tint */}
      <div
        className="liquid-glass-tint pointer-events-none absolute inset-0"
        style={{
          borderRadius: "inherit",
          background: "var(--glass-tint)",
        }}
      />

      {/* Layer 2: Specular Rim Highlight */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius: "inherit",
          boxShadow:
            "inset 0 1px 0 var(--glass-specular-top), inset 0 -1px 0 var(--glass-specular-bottom)",
        }}
      />

      {/* Layer 3: Foreground Controls */}
      <div className="relative z-10 w-full min-w-0">{children}</div>
    </div>
  );
}
