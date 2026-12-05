"use client";

import { useEffect, useRef, useState } from "react";
import { useIsVisible } from "@/lib/motion";

type Line = {
  kind: "prompt" | "command" | "tool" | "ok" | "note" | "stream" | "comment";
  text: string;
  wait?: number;
};

const SCRIPT: Line[] = [
  { kind: "note", text: "nexus · build mode · anthropic/claude · key from env", wait: 500 },
  { kind: "stream", text: "you  add retry handling to the provider stream", wait: 260 },
  { kind: "tool", text: "read  src/providers/sse.ts", wait: 420 },
  { kind: "ok", text: "ok · 214 lines", wait: 220 },
  { kind: "tool", text: "grep  pattern:\"retry|backoff\" path:src", wait: 380 },
  { kind: "ok", text: "ok · 0 matches", wait: 200 },
  { kind: "comment", text: "no existing retry logic found — adding a bounded backoff around the SSE reader", wait: 620 },
  { kind: "tool", text: "edit  src/providers/sse.ts", wait: 420 },
  { kind: "stream", text: "+ const BACKOFF = [250, 500, 1000];", wait: 160 },
  { kind: "stream", text: "+ for (const delay of BACKOFF) { await sleep(delay); … }", wait: 160 },
  { kind: "ok", text: "ok · +18 −2", wait: 340 },
  { kind: "tool", text: "bash  bun test providers", wait: 420 },
  { kind: "ok", text: "ok · 12 passed · 0 failed", wait: 200 },
  { kind: "note", text: "turn complete · 4 steps · session saved", wait: 900 },
];

const KIND_CLASS: Record<Line["kind"], string> = {
  prompt: "text-[#e0a526]",
  command: "text-[#f4ede0]",
  tool: "text-[#c6a9ce]",
  ok: "text-[#8fcb86]",
  note: "text-[#f4ede0]/60",
  stream: "text-[#f4ede0]",
  comment: "text-[#f4ede0]/60 italic",
};

export function TerminalDemo() {
  const { ref: wrapRef, visible } = useIsVisible<HTMLDivElement>(0.15);
  const [lines, setLines] = useState<Line[]>([]);
  const [typing, setTyping] = useState<string>("");
  const [done, setDone] = useState(false);
  const index = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current) {
      setLines(SCRIPT);
      setDone(true);
    }
  }, []);

  useEffect(() => {
    if (reduced.current || !visible) return;

    let cancelled = false;

    const step = () => {
      if (cancelled) return;
      const i = index.current;
      if (i >= SCRIPT.length) {
        setDone(true);
        timer.current = window.setTimeout(() => {
          if (cancelled) return;
          index.current = 0;
          setLines([]);
          setDone(false);
          step();
        }, 2600);
        return;
      }

      const line = SCRIPT[i];
      setLines((prev) => [...prev, line]);
      index.current = i + 1;
      timer.current = window.setTimeout(step, line.wait ?? 240);
    };

    timer.current = window.setTimeout(step, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer.current);
    };
  }, [visible]);

  // typing caret line shown while the script runs
  useEffect(() => {
    if (reduced.current) return;
    let mounted = true;
    const tick = () => {
      if (!mounted) return;
      setTyping((t) => (t.length >= 3 ? "" : t + "·"));
      timer.current = window.setTimeout(tick, 420);
    };
    timer.current = window.setTimeout(tick, 420);
    return () => {
      mounted = false;
      window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <section id="demo" className="zone-dark grain relative overflow-hidden bg-[var(--surface)] py-20 sm:py-28">
      <div className="container-x relative z-10">
        <div className="mb-10 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-3 text-[#e0a526]">Live session</p>
            <h2 className="display display-lg max-w-[16ch] text-[#f4ede0]">A real turn, played back.</h2>
          </div>
          <p className="lede max-w-[34ch] text-[#f4ede0]/60">
            This is a scripted loop, not a video. Every line maps to something the
            harness actually does.
          </p>
        </div>

        <div ref={wrapRef} className="relative">
          <div className="term-window relative mx-auto max-w-[900px] overflow-hidden">
            <div className="term-chrome flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2" aria-hidden="true">
                <span className="term-dot" />
                <span className="term-dot" />
                <span className="term-dot" />
              </div>
              <span className="font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.22em] text-[#f4ede0]/60">
                nexus — ~/workspace
              </span>
              <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.18em] text-[#8fcb86]">
                {done ? "idle" : "running"}
              </span>
            </div>

            <div className="term min-h-[360px] px-5 py-5 sm:min-h-[420px]" role="log" aria-live="off">
              {lines.map((l, i) => (
                <div key={i} className="flex gap-2.5 py-[3px]">
                  <span className="select-none text-[#f4ede0]/60" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={`min-w-0 break-words ${KIND_CLASS[l.kind]}`}>
                    {l.kind === "stream" && <span className="text-[#e0a526]">│ </span>}
                    {l.text}
                  </span>
                </div>
              ))}
              {!done && (
                <div className="mt-2 flex items-center gap-2 text-[#e0a526]">
                  <span className="text-[#f4ede0]/60">›</span>
                  <span>{typing}</span>
                  <span className="term-caret" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(244,237,224,0.1)] px-5 py-3">
              <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em] text-[#f4ede0]/60">
                keys read locally · nothing uploaded to a server
              </span>
              <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.2em] text-[#f4ede0]/60">
                loop · pauses off-screen
              </span>
            </div>
          </div>
        </div>

        <div className="sr-only">
          <p>
            Example session: Nexus reads a provider file, searches for existing retry
            logic, edits the file to add bounded backoff, then runs the provider tests.
            All changes stay in the local workspace.
          </p>
        </div>
      </div>
    </section>
  );
}
