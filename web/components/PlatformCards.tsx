"use client";

import { LINKS } from "@/lib/content";
import { CopyButton } from "./controls";

type Platform = {
  os: string;
  arch: string;
  command: string;
  meta: string;
  glyph: string;
};

const COMMAND_SH = `curl -fsSL ${LINKS.install} | sh`;
const COMMAND_PS = `irm ${LINKS.installPs1} | iex`;

const PLATFORMS: Platform[] = [
  {
    os: "macOS",
    arch: "Apple silicon · Intel",
    command: COMMAND_SH,
    meta: "Installs to ~/.local/bin",
    glyph: "M12 2c1.2 0 2.4.6 3.1 1.5-.9.5-1.5 1.4-1.5 2.6 0 1.3.8 2.3 1.9 2.7-.3.9-1.4 2.9-2.5 4-.8.8-1.5 1.6-2.6 1.6-1 0-1.4-.6-2.6-.6s-1.6.6-2.6.6c-1.1 0-1.9-.9-2.7-1.7C1.6 11.6.6 8.5 2 6.6c.7-.9 1.7-1.5 2.9-1.5 1 0 1.9.6 2.6.6.6 0 1.7-.7 2.9-.7Z M16.6 5.6c0 1-.4 1.9-1 2.6-.7.8-1.7 1.3-2.7 1.2 0-1 .4-1.9 1-2.6.7-.8 1.8-1.3 2.7-1.2Z",
  },
  {
    os: "Linux",
    arch: "x86_64 · arm64",
    command: COMMAND_SH,
    meta: "Installs to ~/.local/bin",
    glyph: "M12 2a4 4 0 0 0-4 4v3.2c0 .7-.2 1.4-.6 2L5 15.5c-.5.8.1 1.9 1.1 1.9h1.3c.5 0 .9.4.9.9v.7c0 .6.5 1 1 1h5.4c.5 0 1-.4 1-1v-.7c0-.5.4-.9.9-.9h1.3c1 0 1.6-1.1 1.1-1.9l-2.4-4.3c-.4-.6-.6-1.3-.6-2V6a4 4 0 0 0-4-4Z M9.5 6.5h1.2 M13.3 6.5h1.2 M11 9.5l1 1 1-1",
  },
  {
    os: "Windows",
    arch: "x64 · arm64",
    command: COMMAND_PS,
    meta: "Installs to %USERPROFILE%\\.local\\bin",
    glyph: "M3 5.5 10.5 4.3v7.2H3V5.5Z M11.5 4.1 21 2.5v9H11.5V4.1Z M3 12.5h7.5v7.2L3 18.5v-6Z M11.5 12.5H21v9l-9.5-1.6v-7.4Z",
  },
];

export function PlatformCards() {
  return (
    <section id="install" className="section zone-light relative bg-[var(--surface)]">
      <div className="container-x">
        <div className="max-w-[640px]">
          <p className="eyebrow mb-4 flex items-center gap-3">
            <span className="inline-block h-px w-8 bg-[var(--saffron)]" aria-hidden="true" />
            Install
          </p>
          <h2 className="display display-lg">
            <span className="mask">
              <span className="mask-inner block">One command.</span>
            </span>
            <span className="mask">
              <span className="mask-inner block">Three platforms.</span>
            </span>
          </h2>
          <p className="lede mt-5 max-w-[52ch]">
            A single signed binary per platform. No daemon, no account, no telemetry.
            Copy the line for your shell and you are done.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden border border-[var(--rule)] bg-[var(--rule)] md:grid-cols-3">
          {PLATFORMS.map((p, i) => (
            <article
              key={p.os}
              data-reveal
              data-delay={String(i * 0.06)}
              className="flex flex-col gap-5 bg-[var(--surface-raised)] p-7 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <svg
                  viewBox="0 0 24 24"
                  className="h-7 w-7 text-[var(--ink)]"
                  fill={p.os === "macOS" ? "currentColor" : "none"}
                  stroke={p.os === "macOS" ? "none" : "currentColor"}
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={p.glyph} />
                </svg>
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em] text-[var(--ink-faint)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>

              <div>
                <h3 className="display text-[1.5rem] leading-none tracking-[0.02em]">{p.os}</h3>
                <p className="mt-1.5 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] text-[var(--ink-faint)]">
                  {p.arch}
                </p>
              </div>

              <div className="flex items-start justify-between gap-3 border-y border-[var(--rule)] py-3">
                <code className="mono min-w-0 break-all text-[11.5px] leading-relaxed text-[var(--ink-muted)]">
                  {p.command}
                </code>
                <CopyButtonOnLight value={p.command} />
              </div>

              <p className="font-[family-name:var(--font-mono)] text-[10.5px] text-[var(--ink-faint)]">
                {p.meta}
              </p>
            </article>
          ))}
        </div>

        <p className="mt-6 font-[family-name:var(--font-mono)] text-[11px] text-[var(--ink-faint)]">
          Or build from source:{" "}
          <code className="text-[var(--ink-muted)]">git clone &amp;&amp; bun install &amp;&amp; bun run build:compile</code>{" "}
          <span className="text-[var(--ink-faint)]">{"{{TODO: confirm install script URLs}}"}</span>
        </p>
      </div>
    </section>
  );
}

function CopyButtonOnLight({ value }: { value: string }) {
  return (
    <div className="[&_button]:border-[var(--rule-strong)] [&_button]:text-[var(--ink-muted)] [&_button]:hover:border-[var(--saffron)] [&_button]:hover:text-[var(--ink-strong)]">
      <CopyButton value={value} />
    </div>
  );
}
