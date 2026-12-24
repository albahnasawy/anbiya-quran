"use client";

import React from "react";

interface LiquidGlassBarProps {
  children: React.ReactNode;
  className?: string;
  radius?: number;
  blur?: number;
  scale?: number;
}

/**
 * Apple HIG-aligned Liquid Glass floating control bar.
 * Strictly reserved for navigation/floating control layers, never over reading text.
 * Uses GPU-composited backdrop blur, tint, and specular rims without heavy live SVG displacement.
 */
export function LiquidGlassBar({
  children,
  className = "",
  radius = 22,
  blur = 14,
}: LiquidGlassBarProps) {
  const backdropValue = `blur(${blur}px) saturate(1.18)`;

  return (
    <div
      className={`relative ${className}`}
      style={{
        borderRadius: `${radius}px`,
        border: "1px solid var(--glass-border)",
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.08)",
      }}
    >
      {/* Layer 0: Frosted Backdrop */}
      <div
        className="liquid-glass-refract pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          borderRadius: "inherit",
          backdropFilter: backdropValue,
          WebkitBackdropFilter: backdropValue,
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
