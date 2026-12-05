"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Intro sequence (<= 2.2s, skippable).
 * 1. meander draws itself via stroke-dashoffset
 * 2. monogram assembles from its column strokes
 * 3. two panels split like temple doors, revealing the page
 *
 * Skipped entirely when prefers-reduced-motion is set, and removable at any
 * time with Escape / click / tap.
 */
export function Preloader() {
  const [active, setActive] = useState(false);
  const [done, setDone] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const timeline = useRef<{ kill: () => void } | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || sessionStorage.getItem("nexus:intro") === "1") {
      setActive(false);
      setDone(true);
      return;
    }
    setActive(true);
    setDone(false);
    document.documentElement.style.overflow = "hidden";

    let cancelled = false;
    let completed = false;
    (async () => {
      const { gsap } = await import("gsap");
      if (cancelled) return;
      const el = root.current;
      if (!el) return;

      const path = el.querySelector<SVGPathElement>(".intro-meander-path");
      const strokes = el.querySelectorAll<SVGPathElement>(".intro-mono path");
      const wordmark = el.querySelector(".intro-wordmark");
      const left = el.querySelector(".intro-door--l");
      const right = el.querySelector(".intro-door--r");

      const tl = gsap.timeline({
        defaults: { ease: "power3.inOut" },
        onComplete: () => finish(),
      });

      if (path) {
        const len = path.getTotalLength();
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        tl.to(path, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" }, 0);
      }

      if (strokes.length) {
        gsap.set(strokes, { strokeDashoffset: 26, opacity: 0 });
        tl.to(strokes, { strokeDashoffset: 0, opacity: 1, duration: 0.55, stagger: 0.06 }, 0.15);
      }

      if (wordmark) {
        gsap.set(wordmark, { opacity: 0, letterSpacing: "0.6em" });
        tl.to(wordmark, { opacity: 1, letterSpacing: "0.28em", duration: 0.6, ease: "power2.out" }, 0.45);
      }

      tl.to([left, right], { xPercent: (i) => (i === 0 ? -101 : 101), duration: 0.95 }, 1.15);
      tl.to(el, { autoAlpha: 0, duration: 0.3 }, 1.9);

      timeline.current = { kill: () => tl.kill() };

      function finish() {
        completed = true;
        sessionStorage.setItem("nexus:intro", "1");
        document.documentElement.style.overflow = "";
        setActive(false);
        setDone(true);
      }
    })();

    return () => {
      cancelled = true;
      timeline.current?.kill();
      document.documentElement.style.overflow = "";
      // Never leave the overlay stuck on screen if the effect is torn down early.
      if (!completed) {
        setActive(false);
        setDone(true);
      }
    };
  }, []);

  const skip = () => {
    timeline.current?.kill();
    document.documentElement.style.overflow = "";
    setActive(false);
    setDone(true);
  };

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  if (done && !active) return null;

  return (
    <div
      ref={root}
      className="preloader fixed inset-0 z-[150]"
      aria-hidden="true"
      onClick={skip}
    >
      <div className="intro-door--l absolute inset-y-0 left-0 w-1/2 bg-[#2b1230]" />
      <div className="intro-door--r absolute inset-y-0 right-0 w-1/2 bg-[#2b1230]" />

      <div className="absolute inset-0 grid place-items-center">
        <div className="flex flex-col items-center gap-6 px-6 text-center">
          <svg
            className="h-10 w-[240px] text-[#e0a526] sm:w-[320px]"
            viewBox="0 0 480 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              className="intro-meander-path"
              d={Array.from({ length: 20 }, (_, i) => {
                const x = i * 24;
                return `M${x + 3} 16 V4 H${x + 19} V12 H${x + 9} V7 H${x + 15}`;
              }).join(" ")}
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="square"
            />
          </svg>

          <svg
            className="intro-mono h-16 w-16 text-[#f4ede0]"
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="square"
            aria-hidden="true"
          >
            <path d="M11 31 V11" />
            <path d="M11 11 L29 31" />
            <path d="M29 31 V11" />
            <path d="M8 11 H14" />
            <path d="M26 11 H32" />
            <path d="M8 31 H14" />
            <path d="M26 31 H32" />
          </svg>

          <span className="intro-wordmark font-[family-name:var(--font-display)] text-[11px] uppercase tracking-[0.28em] text-[#e0a526]">
            Nexus
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={skip}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.3em] text-[#f4ede0]/60 hover:text-[#f4ede0]/80"
      >
        Skip intro
      </button>
    </div>
  );
}
