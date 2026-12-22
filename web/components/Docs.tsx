"use client";

import Link from "next/link";
import {
  DOC_OVERVIEW,
  DOCS_COVER,
  docNeighbors,
  type DocBlock,
  type DocPage,
} from "@/lib/docs";
import { cn } from "@/lib/utils";
import { CopyButton } from "./controls";
import { MeanderStrip } from "./ornaments";

/* ------------------------------------------------------------------ */
/* Inline markdown: `code` spans become terminal chips                 */
/* ------------------------------------------------------------------ */

function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.length > 1 && part.startsWith("`") && part.endsWith("`") ? (
          <code
            key={i}
            className="rounded-[1px] border border-[var(--rule)] bg-[var(--surface-sunken)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[0.85em] text-[var(--ink-strong)]"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Code block — always a deep-tyrian terminal window                   */
/* ------------------------------------------------------------------ */

function CodeBlock({
  code,
  label,
  shell = false,
}: {
  code: string;
  label?: string;
  shell?: boolean;
}) {
  const lines = code.split("\n");
  return (
    <div className="term-window overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[rgba(244,237,224,0.1)] px-4 py-2">
        <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em] text-[#f4ede0]/50">
          {label ?? "shell"}
        </span>
        <CopyButton value={code} />
      </div>
      <pre className="term overflow-x-auto px-4 py-3.5 text-[12.5px] leading-relaxed">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="block whitespace-pre">
              {shell && (
                <span className="select-none text-[#e0a526]" aria-hidden="true">
                  {i === 0 ? "$ " : "  "}
                </span>
              )}
              {line}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Table                                                               */
/* ------------------------------------------------------------------ */

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto border border-[var(--rule)]">
      <table className="w-full border-collapse text-left text-[13.5px]">
        <thead>
          <tr className="bg-[var(--surface-sunken)]">
            {head.map((h) => (
              <th
                key={h}
                scope="col"
                className="whitespace-nowrap border-b border-[var(--rule)] px-4 py-2.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-faint)]"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} className="align-top">
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={cn(
                    "border-b border-[var(--rule)] px-4 py-2.5 text-[var(--ink-muted)]",
                    ci === 0 &&
                      "font-[family-name:var(--font-mono)] text-[12px] text-[var(--ink-strong)]",
                  )}
                >
                  <Inline text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Callout                                                             */
/* ------------------------------------------------------------------ */

const CALLOUT = {
  note: { label: "Note", tint: "#8a5f08" },
  tip: { label: "Tip", tint: "#3f6b3a" },
  warning: { label: "Warning", tint: "#9c3d1e" },
} as const;

function Callout({ tone, text }: { tone: keyof typeof CALLOUT; text: string }) {
  const c = CALLOUT[tone];
  return (
    <div
      className="flex flex-col gap-1.5 border border-[var(--rule)] border-l-2 bg-[var(--surface-raised)] px-4 py-3.5 sm:flex-row sm:items-baseline sm:gap-4"
      style={{ borderLeftColor: c.tint }}
    >
      <span
        className="flex-none font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em]"
        style={{ color: c.tint }}
      >
        {c.label}
      </span>
      <p className="text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
        <Inline text={text} />
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cards                                                               */
/* ------------------------------------------------------------------ */

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  const className =
    "group flex flex-col gap-1.5 border border-[var(--rule)] bg-[var(--surface-raised)] p-4 transition-colors hover:border-[var(--saffron)]";
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function Cards({ items }: { items: { title: string; href: string; text?: string }[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <CardLink key={item.href} href={item.href}>
          <span className="flex items-center justify-between gap-3">
            <span className="font-[family-name:var(--font-display)] text-[14px] uppercase tracking-[0.1em] text-[var(--ink-strong)] group-hover:text-[var(--purple)]">
              {item.title}
            </span>
            <span
              className="font-[family-name:var(--font-mono)] text-[12px] text-[var(--saffron-deep)] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              →
            </span>
          </span>
          {item.text && (
            <span className="text-[13px] leading-relaxed text-[var(--ink-muted)]">{item.text}</span>
          )}
        </CardLink>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Block renderer                                                      */
/* ------------------------------------------------------------------ */

function Block({ block }: { block: DocBlock }) {
  switch (block.kind) {
    case "p":
      return (
        <p className="max-w-[70ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">
          <Inline text={block.text} />
        </p>
      );
    case "h3":
      return (
        <h3 className="mt-2 font-[family-name:var(--font-display)] text-[14px] font-semibold uppercase tracking-[0.2em] text-[var(--saffron-deep)]">
          {block.text}
        </h3>
      );
    case "code":
      return <CodeBlock code={block.code} label={block.label} shell={block.shell} />;
    case "steps":
      return (
        <ol className="flex flex-col gap-5">
          {block.items.map((item, i) => (
            <li key={i} className="grid grid-cols-[32px_1fr] gap-4">
              <span className="mt-0.5 flex h-7 w-7 items-center justify-center border border-[var(--rule-strong)] font-[family-name:var(--font-mono)] text-[10px] text-[var(--saffron-deep)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[var(--ink-strong)]">{item.title}</p>
                {item.text && (
                  <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink-muted)]">
                    <Inline text={item.text} />
                  </p>
                )}
                {item.code && (
                  <div className="mt-3">
                    <CodeBlock code={item.code} shell={item.shell} />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      );
    case "table":
      return <Table head={block.head} rows={block.rows} />;
    case "list":
      return (
        <ul className="flex flex-col gap-2.5">
          {block.items.map((item, i) => (
            <li
              key={i}
              className="flex gap-3 text-[14.5px] leading-relaxed text-[var(--ink-muted)]"
            >
              <span
                className="mt-[0.55em] h-1.5 w-1.5 flex-none bg-[var(--saffron)]"
                aria-hidden="true"
              />
              <span>
                <Inline text={item} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "callout":
      return <Callout tone={block.tone} text={block.text} />;
    case "cards":
      return <Cards items={block.items} />;
    default:
      return null;
  }
}

function Blocks({ blocks }: { blocks: DocBlock[] }) {
  return (
    <div className="flex flex-col gap-6">
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero + public composition                                           */
/* ------------------------------------------------------------------ */

function DocsHero({
  eyebrow,
  title,
  lede,
  size = "lg",
}: {
  eyebrow: string;
  title: { text: string; accent?: boolean }[];
  lede: string;
  size?: "lg" | "xl";
}) {
  return (
    <section
      id="top"
      className="zone-dark grain relative overflow-hidden bg-[var(--surface)] pb-12 pt-[calc(var(--nav-h)+clamp(2.75rem,7vw,5rem))]"
    >
      <div className="container-x relative z-10">
        <p className="eyebrow mb-5 flex items-center gap-3 text-[#e0a526]">
          <span className="inline-block h-px w-8 bg-[#e0a526]" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1
          className={cn(
            "display max-w-[24ch] text-[#f4ede0]",
            size === "xl" ? "display-xl" : "display-lg",
          )}
        >
          {title.map((line, i) => (
            <span key={i} className={cn("block", line.accent && "text-[#e0a526]")}>
              {line.text}
            </span>
          ))}
        </h1>
        <p className="lede mt-6 max-w-[62ch] text-[#f4ede0]/70">{lede}</p>
        <div className="mt-10">
          <MeanderStrip fade />
        </div>
      </div>
    </section>
  );
}

export function DocsOverview() {
  return (
    <>
      <DocsHero
        eyebrow={DOCS_COVER.eyebrow}
        title={DOCS_COVER.title}
        lede={DOCS_COVER.lede}
        size="xl"
      />
      <div className="zone-light relative bg-[var(--surface)]">
        <div className="container-x section-tight">
          <div className="mx-auto max-w-[900px]">
            <Blocks blocks={DOC_OVERVIEW} />
          </div>
        </div>
      </div>
    </>
  );
}

export function DocsArticle({ page }: { page: DocPage }) {
  const nav = docNeighbors(page.slug);
  return (
    <>
      <DocsHero eyebrow={page.group} title={[{ text: page.title }]} lede={page.lede} size="lg" />
      <article className="zone-light relative bg-[var(--surface)]">
        <div className="container-x section-tight">
          <div className="mx-auto max-w-[900px]">
            <div className="flex items-center gap-4">
              <span className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.2em] text-[var(--saffron-deep)]">
                {page.number}
              </span>
              <span className="h-px flex-1 bg-[var(--rule)]" aria-hidden="true" />
            </div>

            <div className="mt-8">
              <Blocks blocks={page.blocks} />
            </div>

            {(nav.prev || nav.next) && (
              <nav
                aria-label="Documentation pages"
                className="mt-14 grid grid-cols-1 gap-4 border-t border-[var(--rule)] pt-8 sm:grid-cols-2"
              >
                {nav.prev ? (
                  <Link
                    href={nav.prev.href}
                    className="group flex flex-col gap-1 border border-[var(--rule)] bg-[var(--surface-raised)] px-4 py-3 transition-colors hover:border-[var(--saffron)]"
                  >
                    <span className="font-[family-name:var(--font-mono)] text-[9.5px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
                      ← Previous
                    </span>
                    <span className="text-[14px] font-medium text-[var(--ink-strong)] group-hover:text-[var(--purple)]">
                      {nav.prev.title}
                    </span>
                  </Link>
                ) : (
                  <span />
                )}
                {nav.next ? (
                  <Link
                    href={nav.next.href}
                    className="group flex flex-col gap-1 border border-[var(--rule)] bg-[var(--surface-raised)] px-4 py-3 text-right transition-colors hover:border-[var(--saffron)] sm:col-start-2"
                  >
                    <span className="font-[family-name:var(--font-mono)] text-[9.5px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
                      Next →
                    </span>
                    <span className="text-[14px] font-medium text-[var(--ink-strong)] group-hover:text-[var(--purple)]">
                      {nav.next.title}
                    </span>
                  </Link>
                ) : null}
              </nav>
            )}
          </div>
        </div>
      </article>
    </>
  );
}
