import React from "react";

export function GeometricDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`my-6 flex items-center justify-center gap-3 opacity-70 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--gold)]/45 to-transparent" />
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="6" y="6" width="12" height="12" rx="1.5" stroke="var(--gold)" strokeWidth="1.2" />
        <rect
          x="6"
          y="6"
          width="12"
          height="12"
          rx="1.5"
          transform="rotate(45 12 12)"
          stroke="var(--accent)"
          strokeWidth="1.2"
        />
        <circle cx="12" cy="12" r="2" fill="var(--gold)" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--gold)]/45 to-transparent" />
    </div>
  );
}
