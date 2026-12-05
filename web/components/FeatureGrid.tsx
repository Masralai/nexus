"use client";

import { useEffect, useRef, useState } from "react";
import { FEATURES } from "@/lib/content";
import { FeatureArt } from "./ornaments";

export function FeatureGrid() {
  const listRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;

    const cards = Array.from(container.querySelectorAll<HTMLElement>("[data-feature]"));

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number((entry.target as HTMLElement).dataset.feature);
          setActive(idx);
        });
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 },
    );

    cards.forEach((c) => io.observe(c));

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const rect = container.getBoundingClientRect();
        const viewport = window.innerHeight;
        const total = rect.height - viewport * 0.2;
        const scrolled = Math.min(Math.max(viewport * 0.5 - rect.top, 0), Math.max(total, 1));
        setProgress(total > 0 ? Math.min(scrolled / total, 1) : 0);
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section id="features" className="section zone-light relative bg-[var(--surface-sunken)]">
      <div className="container-x">
        <div className="mb-14 flex flex-col gap-6 lg:mb-20 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[560px]">
            <p className="eyebrow mb-4 flex items-center gap-3">
              <span className="inline-block h-px w-8 bg-[var(--saffron)]" aria-hidden="true" />
              Six movements
            </p>
            <h2 className="display display-lg">
              <span className="mask">
                <span className="mask-inner block">What it does</span>
              </span>
              <span className="mask">
                <span className="mask-inner block">in the shell.</span>
              </span>
            </h2>
          </div>
          <p className="lede max-w-[42ch]">
            A harness is only as good as what it refuses to do. Each capability below
            is bounded, inspectable, and yours to change.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[64px_1fr] lg:gap-10">
          {/* progress column */}
          <div className="sticky top-[calc(var(--nav-h)+2rem)] hidden h-[420px] flex-col items-center justify-between self-start py-2 lg:flex">
            <div className="relative flex h-full w-px flex-col items-center">
              <div className="absolute inset-0 w-px bg-[var(--rule)]" aria-hidden="true" />
              <div
                className="absolute top-0 w-px origin-top bg-[var(--saffron)] transition-[height] duration-300 ease-out"
                style={{ height: `${progress * 100}%` }}
                aria-hidden="true"
              />
              {FEATURES.map((f, i) => (
                <span
                  key={f.number}
                  className={`absolute flex h-6 w-6 items-center justify-center rounded-full border font-[family-name:var(--font-mono)] text-[9px] transition-colors duration-300 ${
                    i <= active
                      ? "border-[var(--saffron)] bg-[var(--surface-raised)] text-[var(--ink)]"
                      : "border-[var(--rule)] bg-[var(--surface-raised)] text-[var(--ink-faint)]"
                  }`}
                  style={{ top: `calc(${(i / (FEATURES.length - 1)) * 100}% - 12px)` }}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </div>

          <ol ref={listRef} className="flex flex-col gap-px border-t border-[var(--rule)]">
            {FEATURES.map((f, i) => (
              <li key={f.number} data-feature={i} className="feature-card">
                <article
                  className={`group relative grid grid-cols-1 items-center gap-6 border-b border-[var(--rule)] bg-[var(--surface-raised)] px-1 py-9 transition-colors duration-500 sm:grid-cols-[1fr_260px] sm:gap-10 sm:px-6 sm:py-12 ${
                    active === i ? "bg-[var(--surface-raised)]" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <div className="mb-3 flex items-center gap-3">
                      <span className="font-[family-name:var(--font-display)] text-[13px] tracking-[0.2em] text-[var(--saffron-deep)]">
                        {f.number}
                      </span>
                      <span className="h-px w-6 bg-[var(--rule-strong)]" aria-hidden="true" />
                      <span className="font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.24em] text-[var(--ink-faint)]">
                        {f.verb}
                      </span>
                    </div>
                    <h3 className="display display-md">
                      <span className="mask">
                        <span className="mask-inner block">{f.title}</span>
                      </span>
                    </h3>
                    <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
                      {f.body}
                    </p>
                  </div>

                  <div className="relative flex items-center justify-center">
                    <div
                      className="absolute inset-0 border border-[var(--rule)] bg-[var(--surface-sunken)]"
                      aria-hidden="true"
                      style={{ clipPath: "inset(0 0 0 0)" }}
                    />
                    <FeatureArt
                      name={f.art}
                      className="relative z-10 h-auto w-full max-w-[240px] text-[var(--purple)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                    <span
                      className="pointer-events-none absolute inset-x-6 bottom-3 h-px bg-gradient-to-r from-transparent via-[var(--rule-accent)] to-transparent"
                      aria-hidden="true"
                    />
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
