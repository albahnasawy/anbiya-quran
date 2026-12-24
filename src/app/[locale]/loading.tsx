import React from "react";

export default function LocaleLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      <section className="editorial-card rounded-3xl p-6 sm:p-8">
        <div className="h-5 w-28 rounded-full bg-[var(--bg-subtle)]" />
        <div className="mt-4 h-9 w-2/3 max-w-md rounded-xl bg-[var(--bg-subtle)]" />
        <div className="mt-3 h-4 w-full max-w-2xl rounded-lg bg-[var(--bg-subtle)]" />
        <div className="mt-2 h-4 w-4/5 max-w-xl rounded-lg bg-[var(--bg-subtle)]" />
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="editorial-card h-36 rounded-2xl p-5"
          >
            <div className="h-5 w-1/2 rounded-lg bg-[var(--bg-subtle)]" />
            <div className="mt-3 h-4 w-3/4 rounded-md bg-[var(--bg-subtle)]" />
            <div className="mt-6 h-3 w-1/3 rounded-md bg-[var(--bg-subtle)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
