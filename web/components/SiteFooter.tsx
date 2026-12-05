"use client";

import { useEffect, useRef } from "react";
import { LINKS, LICENSE } from "@/lib/content";

function GhostWordmark() {
  const wrap = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = wrap.current;
    const label = text.current;
    if (!node || !label) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ctx: { revert: () => void } | undefined;
    let cancelled = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        // fill from the bottom as the footer scrolls in
        gsap.fromTo(
          label,
          { backgroundPosition: "0% 120%" },
          {
            backgroundPosition: "0% 0%",
            ease: "none",
            scrollTrigger: {
              trigger: node,
              start: "top bottom",
              end: "bottom bottom",
              scrub: true,
            },
          },
        );

        // cursor proximity parallax
        const onMove = (e: PointerEvent) => {
          const rect = node.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
          gsap.to(label, {
            x: dx * 18,
            duration: 0.8,
            ease: "power2.out",
            overwrite: true,
          });
        };
        node.addEventListener("pointermove", onMove);
        return () => node.removeEventListener("pointermove", onMove);
      }, node);
    })();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return (
    <div ref={wrap} aria-hidden="true" className="relative select-none overflow-hidden">
      <span
        ref={text}
        className="block whitespace-nowrap bg-clip-text text-center font-[family-name:var(--font-display)] text-[clamp(4.5rem,17vw,15rem)] font-semibold uppercase leading-[0.8] tracking-[0.02em] text-transparent"
        style={{
          backgroundImage:
            "linear-gradient(180deg, #b8964b 0%, #b8964b 28%, rgba(244,241,234,0.07) 28%)",
          backgroundSize: "100% 220%",
          backgroundPosition: "0% 120%",
          WebkitBackgroundClip: "text",
        }}
      >
        Nexus
      </span>
    </div>
  );
}

const FOOT_LINKS = [
  { label: "Docs", href: LINKS.docs },
  { label: "GitHub", href: LINKS.repo },
  { label: "Issues", href: LINKS.issues },
  { label: "License", href: LINKS.license },
  { label: "Community", href: LINKS.community },
];

export function SiteFooter() {
  return (
    <footer className="zone-dark grain relative overflow-hidden bg-[var(--surface-sunken)] pt-20">
      <div className="container-x relative z-10">
        <div className="flex flex-col gap-10 border-b border-[rgba(244,241,234,0.1)] pb-12 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="font-[family-name:var(--font-display)] text-[16px] uppercase tracking-[0.24em] text-[#f4f1ea]">
              Nexus
            </p>
            <p className="mt-3 max-w-[34ch] font-[family-name:var(--font-mono)] text-[11px] leading-relaxed text-[#f4f1ea]/40">
              A free, open-source BYOK CLI harness. Your terminal is the interface. Your
              keys never leave it.
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-3">
            {FOOT_LINKS.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="link font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.22em]"
              >
                {l.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-b border-[rgba(244,241,234,0.1)] py-6 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em] text-[#f4f1ea]/35 sm:flex-row sm:items-center sm:justify-between">
          <p>
            License · <span className="text-[#b8964b]">{LICENSE}</span>{" "}
            <span className="text-[#f4f1ea]/25">{"{{TODO: confirm license}}"}</span>
          </p>
          <p>No analytics. No trackers. No accounts.</p>
        </div>
      </div>

      <div className="container-x relative z-10 mt-10">
        <GhostWordmark />
      </div>

      <div className="relative z-10 mt-6 flex flex-col items-center gap-2 pb-8 text-center">
        <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.24em] text-[#f4f1ea]/25">
          Made for the terminal
        </span>
      </div>
    </footer>
  );
}
