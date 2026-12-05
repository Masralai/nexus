"use client";

import { useEffect, useState } from "react";
import { NAV_LINKS, LINKS } from "@/lib/content";
import { Monogram } from "./ornaments";
import { Magnetic } from "./controls";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Over the dark hero the nav is light; once it sits on a light section it
  // flips to ink. Both states are driven by the same tokens.
  const tone = scrolled ? "scrolled" : "over-hero";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[60] transition-[background-color,border-color,backdrop-filter,color] duration-500 ${
        scrolled
          ? "border-b border-[var(--rule)] bg-[var(--surface)]/88 text-[var(--ink)] backdrop-blur-md"
          : "over-hero border-b border-transparent bg-transparent text-[#f4ede0]"
      }`}
      style={{ height: "var(--nav-h)" }}
      data-tone={tone}
    >
      <div className="container-x flex h-full items-center justify-between gap-6">
        <nav aria-label="Primary" className="hidden flex-1 items-center gap-7 md:flex">
          {NAV_LINKS.slice(0, 2).map((l) => (
            <a
              key={l.label}
              href={l.href}
              target={l.external ? "_blank" : undefined}
              rel={l.external ? "noreferrer" : undefined}
              className={`font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.24em] transition-colors ${
                scrolled
                  ? "text-[var(--ink-muted)] hover:text-[var(--ink-strong)]"
                  : "text-[#f4ede0]/65 hover:text-[#f4ede0]"
              }`}
            >
              {l.label}
            </a>
          ))}
        </nav>

        <a
          href="#top"
          className="group flex items-center gap-2.5 md:absolute md:left-1/2 md:-translate-x-1/2"
          aria-label="Nexus — back to top"
        >
          <Monogram
            className={`h-[22px] w-[22px] transition-colors ${
              scrolled
                ? "text-[var(--ink)] group-hover:text-[var(--purple)]"
                : "text-[#e0a526] group-hover:text-[#f0bc55]"
            }`}
          />
          <span
            className={`font-[family-name:var(--font-display)] text-[15px] uppercase tracking-[0.24em] ${
              scrolled ? "text-[var(--ink-strong)]" : "text-[#f4ede0]"
            }`}
          >
            Nexus
          </span>
        </a>

        <div className="flex flex-1 items-center justify-end gap-5">
          <a
            href={LINKS.community}
            target="_blank"
            rel="noreferrer"
            className={`hidden font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.24em] transition-colors md:inline-flex ${
              scrolled
                ? "text-[var(--ink-muted)] hover:text-[var(--ink-strong)]"
                : "text-[#f4ede0]/65 hover:text-[#f4ede0]"
            }`}
          >
            Community
          </a>
          <a
            href={LINKS.repo}
            target="_blank"
            rel="noreferrer"
            className={`hidden items-center gap-2 border px-2.5 py-1.5 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.18em] transition-colors sm:inline-flex ${
              scrolled
                ? "border-[var(--rule)] text-[var(--ink-muted)] hover:border-[var(--saffron)] hover:text-[var(--ink-strong)]"
                : "border-[#f4ede0]/25 text-[#f4ede0]/70 hover:border-[#e0a526] hover:text-[#f4ede0]"
            }`}
            aria-label="Star Nexus on GitHub"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
              <path d="M8 .2a8 8 0 0 0-2.53 15.6c.4.07.55-.17.55-.38v-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.81.06 1.23.83 1.23.83.72 1.23 1.88.87 2.34.67.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 .2Z" />
            </svg>
            <span>Star</span>
            <span className={`${scrolled ? "text-[var(--saffron-deep)]" : "text-[#e0a526]"}`} aria-hidden="true">
              &#9733;
            </span>
          </a>
          <Magnetic strength={0.18}>
            <a
              href="#install"
              className={`btn !min-h-[38px] !px-4 !py-2 !text-[10px] ${
                scrolled ? "btn-primary" : "btn-primary on-dark"
              }`}
            >
              Install
            </a>
          </Magnetic>
        </div>
      </div>
    </header>
  );
}
