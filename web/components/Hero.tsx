"use client";

import { useEffect, useRef, useState } from "react";
import { INSTALL_TABS, LINKS, type InstallTab } from "@/lib/content";
import { Column, MeanderStrip } from "./ornaments";
import { CopyButton, Magnetic } from "./controls";

function GoldDust() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const MOTE_COUNT = 34;
    const motes = Array.from({ length: MOTE_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.00018,
      vy: -0.00008 - Math.random() * 0.00022,
      a: 0.08 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let t = 0;
    const draw = () => {
      t += 0.016;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -0.05) m.y = 1.05;
        if (m.x < -0.05) m.x = 1.05;
        if (m.x > 1.05) m.x = -0.05;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 0.9 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224,165,38, ${m.a * twinkle})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!raf) raf = requestAnimationFrame(draw);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

function InstallCommand() {
  const [active, setActive] = useState<InstallTab["id"]>("macos");
  const tab = INSTALL_TABS.find((t) => t.id === active) ?? INSTALL_TABS[0];
  const display = tab.command.replace("{{INSTALL_URL_PS1}}", LINKS.installPs1).replace("{{INSTALL_URL}}", LINKS.install);

  return (
    <div id="install" className="w-full max-w-[640px]" data-install>
      <div
        role="tablist"
        aria-label="Install command by operating system"
        className="flex items-center gap-1 border-b border-[rgba(244,237,224,0.14)]"
      >
        {INSTALL_TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`install-tab-${t.id}`}
            aria-selected={active === t.id}
            aria-controls={`install-panel-${t.id}`}
            tabIndex={active === t.id ? 0 : -1}
            onClick={() => setActive(t.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const idx = INSTALL_TABS.findIndex((x) => x.id === active);
              const next =
                e.key === "ArrowRight"
                  ? (idx + 1) % INSTALL_TABS.length
                  : (idx - 1 + INSTALL_TABS.length) % INSTALL_TABS.length;
              setActive(INSTALL_TABS[next].id);
              document.getElementById(`install-tab-${INSTALL_TABS[next].id}`)?.focus();
            }}
            className={`relative -mb-px px-3.5 py-2.5 font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.2em] transition-colors ${
              active === t.id
                ? "text-[#f4ede0]"
                : "text-[#f4ede0]/60 hover:text-[#f4ede0]/80"
            }`}
          >
            {t.label}
            {active === t.id && (
              <span className="absolute inset-x-0 -bottom-px h-px bg-[#e0a526]" aria-hidden="true" />
            )}
          </button>
        ))}
        <span className="ml-auto pr-1 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em] text-[#f4ede0]/60">
          {tab.shell}
        </span>
      </div>

      <div
        role="tabpanel"
        id={`install-panel-${tab.id}`}
        aria-labelledby={`install-tab-${tab.id}`}
        className="flex items-start justify-between gap-4 border-b border-[rgba(244,237,224,0.14)] py-3.5"
      >
        <code className="term break-all text-[12.5px] text-[#f4ede0] sm:text-[13.5px]">
          <span className="text-[#e0a526]" aria-hidden="true">
            ${" "}
          </span>
          {display}
        </code>
        <CopyButton value={display} />
      </div>
      {tab.note && <p className="mt-2 font-[family-name:var(--font-mono)] text-[10.5px] text-[#f4ede0]/60">{tab.note}</p>}
    </div>
  );
}

function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    let raf = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    const onMove = (e: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      targetX = (e.clientX - (rect.left + rect.width / 2)) / rect.width;
      targetY = (e.clientY - (rect.top + rect.height / 2)) / rect.height;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const tick = () => {
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      node.style.transform = `perspective(1100px) rotateY(${(curX * 9).toFixed(2)}deg) rotateX(${(-curY * 7).toFixed(2)}deg) translate3d(${(curX * 12).toFixed(1)}px, ${(curY * 12).toFixed(1)}px, 0)`;
      if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative hidden h-[520px] w-full items-end justify-center lg:flex"
      style={{ willChange: "transform" }}
    >
      {/* arch niche */}
      <div className="arch absolute bottom-0 left-1/2 h-[440px] w-[300px] -translate-x-1/2 border border-[rgba(224,165,38,0.28)]" />
      <div className="arch absolute bottom-0 left-1/2 h-[380px] w-[244px] -translate-x-1/2 border border-[rgba(244,237,224,0.08)]" />
      {/* radiating rays behind the statue */}
      <svg className="absolute bottom-6 left-1/2 h-[420px] w-[420px] -translate-x-1/2 text-[#e0a526]" viewBox="0 0 420 420" fill="none" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2;
          const r = (n: number) => Math.round(n * 100) / 100;
          const x1 = r(210 + Math.cos(a) * 120);
          const y1 = r(210 + Math.sin(a) * 120);
          const x2 = r(210 + Math.cos(a) * 188);
          const y2 = r(210 + Math.sin(a) * 188);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={i % 2 ? 0.12 : 0.28} />;
        })}
        <circle cx="210" cy="210" r="196" stroke="currentColor" strokeOpacity="0.18" />
        <circle cx="210" cy="210" r="150" stroke="currentColor" strokeOpacity="0.1" strokeDasharray="2 6" />
      </svg>

      <Column
        order="ionic"
        className="relative z-10 h-[400px] w-[220px] text-[#e0a526]"
        style={{ filter: "drop-shadow(0 20px 30px rgba(0,0,0,0.35))" }}
      />
      <div className="absolute bottom-0 left-1/2 h-[2px] w-[260px] -translate-x-1/2 bg-gradient-to-r from-transparent via-[#e0a526]/60 to-transparent" />
    </div>
  );
}

export function Hero() {
  return (
    <section
      id="top"
      className="zone-dark grain relative overflow-hidden bg-[var(--surface)] pb-16 pt-[calc(var(--nav-h)+2.5rem)] sm:pb-24"
      style={{ ["--art-fill" as string]: "#e0a526" }}
    >
      <GoldDust />
      <div className="container-x relative z-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="flex flex-col items-start gap-8 pt-6 lg:pt-0">
            <p className="eyebrow flex items-center gap-3 text-[#e0a526]">
              <span className="inline-block h-px w-8 bg-[#e0a526]" aria-hidden="true" />
              Free &amp; open source · BYOK
            </p>

            <h1 className="display display-xl">
              <span className="mask">
                <span className="mask-inner block">Bring your</span>
              </span>
              <span className="mask">
                <span className="mask-inner block">own keys.</span>
              </span>
              <span className="mask">
                <span className="mask-inner block text-[#e0a526]">Command</span>
              </span>
              <span className="mask">
                <span className="mask-inner block text-[#e0a526]">everything.</span>
              </span>
            </h1>

            <p className="lede max-w-[46ch] text-[#f4ede0]/70">
              Nexus is a free, open-source CLI harness that runs on your keys, on your
              machine. Any provider. One terminal.
            </p>

            <InstallCommand />

            <div className="flex flex-wrap items-center gap-4">
              <Magnetic strength={0.3}>
                <a href="#install" className="btn btn-primary">
                  Install Nexus
                </a>
              </Magnetic>
              <Magnetic strength={0.24}>
                <a
                  href={LINKS.repo}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline !text-[#f4ede0]"
                >
                  View on GitHub
                </a>
              </Magnetic>
            </div>

            <p className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.24em] text-[#f4ede0]/60">
              Free. Open source. Your keys.
            </p>
          </div>

          <div className="relative">
            <HeroVisual />
          </div>
        </div>
      </div>

      <div className="container-x relative z-10 mt-16">
        <MeanderStrip fade />
      </div>
    </section>
  );
}
