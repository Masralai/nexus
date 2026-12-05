"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Global motion wiring: Lenis smooth scroll bridged into GSAP's ticker,
 * delegated scroll reveals, and theme scrubbing between marble and deep-sea.
 *
 * Everything here is progressive enhancement. Without JS the page renders
 * statically and all content is readable.
 */
export function MotionProvider() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let killed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const [{ gsap }, { ScrollTrigger }, LenisMod] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("lenis"),
      ]);
      if (killed) return;

      gsap.registerPlugin(ScrollTrigger);
      const Lenis = LenisMod.default;

      let lenis: InstanceType<typeof Lenis> | null = null;

      if (!reduce) {
        lenis = new Lenis({
          duration: 1.1,
          easing: (t: number) => 1 - Math.pow(1 - t, 3),
          smoothWheel: true,
          syncTouch: false,
        });

        lenis.on("scroll", ScrollTrigger.update);

        const raf = (time: number) => lenis?.raf(time * 1000);
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);

        // anchor links move through Lenis so easing matches the rest of the page
        const onAnchor = (e: MouseEvent) => {
          const target = (e.target as HTMLElement)?.closest?.('a[href^="#"]');
          if (!target) return;
          const id = target.getAttribute("href");
          if (!id || id.length < 2) return;
          const el = document.querySelector(id);
          if (!el) return;
          e.preventDefault();
          lenis?.scrollTo(el as HTMLElement, { offset: -76, duration: 1.1 });
        };
        document.addEventListener("click", onAnchor);

        const prevOnAnchor = onAnchor;

        cleanup = () => {
          document.removeEventListener("click", prevOnAnchor);
          gsap.ticker.remove(raf);
          lenis?.destroy();
          lenis = null;
        };
      }

      /* ---------------- delegated reveals ---------------- */

      const ctx = gsap.context(() => {
        // masked line rises
        if (!reduce) {
          gsap.utils.toArray<HTMLElement>(".mask").forEach((wrap) => {
            const inner = wrap.querySelector<HTMLElement>(".mask-inner");
            if (!inner) return;
            gsap.fromTo(
              inner,
              { yPercent: 108 },
              {
                yPercent: 0,
                duration: 1.05,
                ease: "power3.out",
                scrollTrigger: { trigger: wrap, start: "top 88%", once: true },
              },
            );
          });

          // generic fade/rise
          gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
            const delay = Number(el.dataset.delay ?? 0);
            gsap.fromTo(
              el,
              { autoAlpha: 0, y: 28 },
              {
                autoAlpha: 1,
                y: 0,
                duration: Number(el.dataset.duration ?? 0.9),
                delay,
                ease: "power3.out",
                scrollTrigger: { trigger: el, start: "top 90%", once: true },
              },
            );
          });

          // meander draw-on
          gsap.utils.toArray<SVGPathElement>(".meander-trace").forEach((path) => {
            const len = path.getTotalLength();
            gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
            gsap.to(path, {
              strokeDashoffset: 0,
              duration: 1.6,
              ease: "power2.inOut",
              scrollTrigger: {
                trigger: path.closest("svg") ?? path,
                start: "top 92%",
                once: true,
              },
            });
          });

          // letter carving for headings marked data-carve
          gsap.utils.toArray<HTMLElement>("[data-carve]").forEach((el) => {
            const text = el.textContent ?? "";
            if (!text.trim()) return;
            const frag = document.createDocumentFragment();
            Array.from(text).forEach((ch) => {
              const span = document.createElement("span");
              span.style.display = "inline-block";
              span.style.whiteSpace = "pre";
              span.textContent = ch;
              frag.appendChild(span);
            });
            el.setAttribute("aria-label", text);
            el.textContent = "";
            el.appendChild(frag);
            const chars = el.querySelectorAll("span");
            gsap.fromTo(
              chars,
              { autoAlpha: 0, filter: "blur(6px)", y: 6 },
              {
                autoAlpha: 1,
                filter: "blur(0px)",
                y: 0,
                duration: 1.1,
                ease: "power2.out",
                stagger: 0.028,
                scrollTrigger: { trigger: el, start: "top 85%", once: true },
              },
            );
          });

          // section background scrubbing between zones
          gsap.utils.toArray<HTMLElement>("[data-bg-scrub]").forEach((el) => {
            const from = el.dataset.bgFrom ?? "#f4ede0";
            const to = el.dataset.bgTo ?? "#2b1230";
            gsap.fromTo(
              el,
              { backgroundColor: from },
              {
                backgroundColor: to,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top 70%",
                  end: "top 20%",
                  scrub: true,
                },
              },
            );
          });
        }

        ScrollTrigger.refresh();
      });

      const ro = () => setTimeout(() => ScrollTrigger.refresh(), 150);
      window.addEventListener("load", ro);

      const prevCleanup = cleanup;
      cleanup = () => {
        window.removeEventListener("load", ro);
        ctx.revert();
        prevCleanup?.();
      };
    })();

    return () => {
      killed = true;
      cleanup?.();
    };
  }, [pathname]);

  return null;
}
