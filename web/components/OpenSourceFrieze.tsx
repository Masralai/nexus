"use client";

import { useEffect, useRef } from "react";
import { LINKS, LICENSE, WHY_OPEN } from "@/lib/content";
import { LaurelWreath, MeanderFrame, MeanderStrip } from "./ornaments";
import { Magnetic } from "./controls";

export function OpenSourceFrieze() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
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
        const stemL = node.querySelector(".laurel-stem--l") as SVGPathElement | null;
        const stemR = node.querySelector(".laurel-stem--r") as SVGPathElement | null;

        [stemL, stemR].forEach((stem) => {
          if (!stem) return;
          const len = stem.getTotalLength();
          gsap.set(stem, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(stem, {
            strokeDashoffset: 0,
            duration: 1.8,
            ease: "power2.inOut",
            scrollTrigger: { trigger: node, start: "top 72%", once: true },
          });
        });

        const leaves = node.querySelectorAll(".laurel-leaves path");
        gsap.set(leaves, { scale: 0.2, transformOrigin: "center", autoAlpha: 0 });
        gsap.to(leaves, {
          scale: 1,
          autoAlpha: 1,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.03,
          scrollTrigger: { trigger: node, start: "top 72%", once: true },
        });

        const frame = node.querySelector(".frame-trace") as SVGPathElement | null;
        if (frame) {
          const len = frame.getTotalLength();
          gsap.set(frame, { strokeDasharray: len, strokeDashoffset: len });
          gsap.to(frame, {
            strokeDashoffset: 0,
            duration: 2.1,
            ease: "power2.inOut",
            scrollTrigger: { trigger: node, start: "top 65%", once: true },
          });
        }
      }, node);
    })();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="open-source"
      className="zone-dark grain relative overflow-hidden bg-[var(--surface)] py-24 sm:py-32"
      style={{ ["--art-fill" as string]: "#e0a526" }}
    >
      {/* perimeter meander frame (drawn on scroll) */}
      <div className="pointer-events-none absolute inset-4 hidden text-[rgba(224,165,38,0.4)] sm:inset-6 md:block" aria-hidden="true">
        <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
          <path
            className="frame-trace"
            d="M2 98 V2 H98 V98 H2 Z"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div className="container-x relative z-10">
        <div className="mx-auto flex max-w-[760px] flex-col items-center text-center">
          <p className="eyebrow mb-8 text-[#e0a526]">The public square</p>

          <div className="relative flex w-full items-center justify-center">
            <LaurelWreath
              animate
              className="pointer-events-none absolute left-1/2 top-1/2 h-[290px] w-[290px] -translate-x-1/2 -translate-y-1/2 text-[rgba(224,165,38,0.5)] sm:h-[360px] sm:w-[360px]"
            />

            <h2 className="display relative z-10 text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.96] text-[#f4ede0]" data-carve>
              Free. Open. Yours.
            </h2>
          </div>

          <div className="mt-9 max-w-[56ch]">
            <p className="lede text-[#f4ede0]/70">
              Nexus is free and open source under{" "}
              <span className="mono whitespace-nowrap text-[#e0a526]">{LICENSE}</span>. There
              are no tiers, no accounts, and no upsell. You pay only your own model
              provider for usage.
            </p>
          </div>

          <div className="mt-9 w-full max-w-[620px]">
            <MeanderStrip />
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Magnetic strength={0.26}>
              <a
                href={LINKS.repo}
                target="_blank"
                rel="noreferrer"
                className="sheen group inline-flex items-center gap-2.5 bg-[#f4ede0] px-6 py-3.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--purple)] transition-colors hover:bg-[var(--saffron)] hover:text-[var(--tyrian)]"
              >
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M8 .2a8 8 0 0 0-2.53 15.6c.4.07.55-.17.55-.38v-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.81.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 .2Z" />
                </svg>
                Star on GitHub
              </a>
            </Magnetic>

            <a href={LINKS.repo} target="_blank" rel="noreferrer" className="link btn-ghost !text-[10.5px] !uppercase !tracking-[0.2em]">
              Read the source
            </a>
            <a href={LINKS.issues} target="_blank" rel="noreferrer" className="link btn-ghost !text-[10.5px] !uppercase !tracking-[0.2em]">
              Report an issue
            </a>
            <a href={LINKS.community} target="_blank" rel="noreferrer" className="link btn-ghost !text-[10.5px] !uppercase !tracking-[0.2em]">
              Contribute
            </a>
          </div>
        </div>

        <div className="mx-auto mt-16 grid max-w-[820px] grid-cols-1 gap-px border border-[rgba(224,165,38,0.22)] bg-[rgba(224,165,38,0.18)] sm:grid-cols-2">
          <div className="bg-[var(--surface)] p-7 sm:p-8">
            <h3 className="font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.22em] text-[#e0a526]">
              Why open source
            </h3>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[#f4ede0]/70">{WHY_OPEN[0]}</p>
          </div>
          <div className="bg-[var(--surface)] p-7 sm:p-8">
            <h3 className="font-[family-name:var(--font-display)] text-[13px] uppercase tracking-[0.22em] text-[#e0a526]">
              No lock-in
            </h3>
            <p className="mt-3 text-[14.5px] leading-relaxed text-[#f4ede0]/70">{WHY_OPEN[1]}</p>
          </div>
        </div>

        {/* contributors strip — deliberate placeholder, no fake people */}
        <div className="mx-auto mt-10 flex max-w-[820px] flex-wrap items-center justify-between gap-4 border-t border-[rgba(244,237,224,0.1)] pt-6">
          <p className="font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.2em] text-[#f4ede0]/60">
            Contributors
          </p>
          <div className="flex items-center gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <span
                key={i}
                className="grid h-9 w-9 place-items-center rounded-full border border-[rgba(224,165,38,0.3)] font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-widest text-[#f4ede0]/60"
              >
                —
              </span>
            ))}
            <span className="ml-2 font-[family-name:var(--font-mono)] text-[10px] text-[#f4ede0]/60">
              {"{{TODO: contributor avatars / count}}"}
            </span>
          </div>
        </div>

        <div className="mt-14">
          <MeanderFrame className="meander h-3 w-full text-[rgba(224,165,38,0.45)]" />
        </div>
      </div>

      <style>{`
        .sheen { position: relative; overflow: hidden; isolation: isolate; }
        .sheen::after {
          content: "";
          position: absolute;
          top: 0; bottom: 0; width: 40%;
          background: linear-gradient(100deg, transparent, rgba(224,165,38,0.35), transparent);
          transform: translateX(-160%) skewX(-16deg);
          transition: transform 0.9s cubic-bezier(0.16,1,0.3,1);
          pointer-events: none;
        }
        .sheen:hover::after, .sheen:focus-visible::after { transform: translateX(360%) skewX(-16deg); }
        @media (prefers-reduced-motion: reduce) { .sheen::after { display: none; } }
      `}</style>
    </section>
  );
}
