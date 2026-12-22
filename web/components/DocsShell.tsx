"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DOC_GROUPS } from "@/lib/docs";
import { cn } from "@/lib/utils";

export function DocsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const nav = (
    <nav aria-label="Documentation table of contents" className="flex flex-col gap-6">
      <Link
        href="/docs"
        className={cn(
          "flex items-center justify-between border-l-2 py-1.5 pl-3 pr-2 text-[12.5px] transition-colors",
          pathname === "/docs"
            ? "border-[#e0a526] bg-[rgba(224,165,38,0.08)] text-[#f4ede0]"
            : "border-transparent text-[#f4ede0]/60 hover:border-[#e0a526]/60 hover:text-[#f4ede0]",
        )}
      >
        <span>Overview</span>
        <span className="font-[family-name:var(--font-mono)] text-[9.5px] text-[#f4ede0]/35">§ 00</span>
      </Link>

      {DOC_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mb-2 pl-3 font-[family-name:var(--font-mono)] text-[9.5px] uppercase tracking-[0.24em] text-[#f4ede0]/40">
            {group.title}
          </p>
          <ul className="flex flex-col">
            {group.pages.map((pg) => {
              const href = `/docs/${pg.slug}`;
              const on = pathname === href;
              return (
                <li key={pg.slug}>
                  <Link
                    href={href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "flex items-baseline gap-2.5 border-l-2 py-1.5 pl-3 pr-2 text-[12.5px] transition-colors",
                      on
                        ? "border-[#e0a526] bg-[rgba(224,165,38,0.08)] text-[#f4ede0]"
                        : "border-transparent text-[#f4ede0]/55 hover:border-[#e0a526]/60 hover:text-[#f4ede0]",
                    )}
                  >
                    <span className="font-[family-name:var(--font-mono)] text-[9.5px] text-[#f4ede0]/35">
                      {pg.number}
                    </span>
                    <span>{pg.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="relative">
      <div className="grid w-full grid-cols-1 lg:grid-cols-[286px_minmax(0,1fr)]">
        {/* desktop sidebar */}
        <aside className="zone-dark sticky top-0 hidden h-screen border-r border-[rgba(244,237,224,0.1)] bg-[#1e0c22] lg:block">
          <div className="flex h-full flex-col overflow-y-auto pb-10 pt-[calc(var(--nav-h)+1.5rem)]">
            <div className="mb-5 px-5">
              <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.26em] text-[#e0a526]">
                Manual
              </p>
              <p className="mt-1 text-[11px] text-[#f4ede0]/50">
                Nexus docs
              </p>
            </div>
            <div className="px-3">{nav}</div>
          </div>
        </aside>

        <main id="main" className="min-w-0">
          {children}
        </main>
      </div>

      {/* mobile contents toggle + drawer */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="docs-mobile-nav"
        className="fixed bottom-5 right-5 z-[70] border border-[rgba(224,165,38,0.5)] bg-[#1e0c22] px-4 py-3 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em] text-[#f4ede0] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.7)] transition-colors hover:border-[#e0a526] lg:hidden"
      >
        Contents
      </button>

      {open && (
        <div id="docs-mobile-nav" className="fixed inset-0 z-[80] lg:hidden">
          <button
            type="button"
            aria-label="Close contents"
            className="absolute inset-0 bg-[rgba(20,8,24,0.75)]"
            onClick={() => setOpen(false)}
          />
          <div className="zone-dark absolute inset-y-0 left-0 flex w-[86%] max-w-[330px] flex-col border-r border-[rgba(244,237,224,0.12)] bg-[#1e0c22] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[rgba(244,237,224,0.12)] px-5 py-4">
              <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.24em] text-[#e0a526]">
                Contents
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em] text-[#f4ede0]/70 transition-colors hover:text-[#f4ede0]"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5">{nav}</div>
          </div>
        </div>
      )}
    </div>
  );
}
