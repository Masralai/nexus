"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Copy,
} from "@phosphor-icons/react";
import { useState } from "react";
import MacTerminal, { type TerminalLine } from "@/components/ui/smoothui/mac-terminal";

function Nav() {
  return (
    <nav className="sticky top-0 z-40 bg-[#09090b]/80 backdrop-blur-xl border-b border-zinc-800">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-[64px] flex items-center justify-between gap-6">
        <div className="flex items-center gap-8 shrink-0">
          <div className="flex items-center gap-3">
            
            <span className="font-mono text-[14px] tracking-[-0.02em] font-semibold text-zinc-100">Nexus</span>
            
          </div>
          <div className="hidden lg:flex items-center gap-6 font-mono text-[12px] tracking-wide text-zinc-400">
            <a href="https://github.com/masralai/nexus/blob/main/README.md" target="_blank" className="hover:text-zinc-100 transition-colors">Docs</a>
            <a href="https://github.com/masralai/nexus" target="_blank" className="hover:text-zinc-100 transition-colors">GitHub</a>
          </div>
        </div>
      </div>
    </nav>
  );
}

const heroLines: TerminalLine[] = [
  { id: "1", type: "command", text: "nexus build" },
  { id: "2", type: "output", text: "you  look for vulnerabilities and provide a security report" },
  { id: "3", type: "command", text: "read src/engine/permission.ts" },
  { id: "4", type: "success", text: "ok 42 lines - permission gate, decide() + gateToolCall()" },
  { id: "5", type: "command", text: "grep \"eval.*\\(\"" },
  { id: "6", type: "success", text: "ok 2 matches - src/tools/index.ts:88, src/providers/sse.ts:42" },
  { id: "7", type: "command", text: "glob \"src/**/*\"" },
  { id: "8", type: "success", text: "ok 18 files - no new surface" },
  { id: "9", type: "output", text: "No critical vulnerabilities. 2 low findings: grep avoids node_modules, bash is gated." },
  { id: "10", type: "comment", text: "report written to ./security-report.md" },
];

function InstallStrip() {
  const [active, setActive] = useState<"curl" | "ps1">("curl");
  const [copied, setCopied] = useState(false);
  const channels = [
    {
      id: "curl" as const,
      label: "CURL",
      platform: "MACOS · LINUX",
      cmd: "curl -fsSL https://raw.githubusercontent.com/masralai/nexus/main/scripts/install.sh | sh",
    },
    {
      id: "ps1" as const,
      label: "PS1",
      platform: "WINDOWS",
      cmd: "irm https://raw.githubusercontent.com/masralai/nexus/main/scripts/install.ps1 | iex",
    },
  ];
  const current = channels.find((c) => c.id === active)!;
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="rounded-card border border-zinc-800 bg-zinc-900 overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-3 border-b border-zinc-800 bg-[#09090b] overflow-x-auto">
        <div className="flex gap-5">
          {channels.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setActive(c.id);
                setCopied(false);
              }}
              className={`shrink-0 border-b-2 px-1 py-2.5 font-mono text-[11px] tracking-wide transition-colors ${active === c.id ? "border-cyan-400 text-zinc-100" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <span className="hidden sm:inline shrink-0 font-mono text-[10px] tracking-[0.14em] text-zinc-600">{current.platform}</span>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <pre className="font-mono text-[12px] leading-relaxed whitespace-pre-wrap break-all text-zinc-300">
          <span className="text-cyan-400">$ </span>
          {current.cmd}
        </pre>
        <button onClick={() => copy(current.cmd)} className="shrink-0 inline-flex items-center gap-1.5 font-mono text-[11px] tracking-wide text-zinc-500 hover:text-zinc-100 transition-colors">
          {copied ? <Check size={12} className="text-cyan-400" /> : <Copy size={12} />}
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>
    </div>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 lg:pt-2 pb-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center min-h-[520px]">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex flex-col gap-6"
        >
          <h1 className="font-sans text-4xl md:text-5xl lg:text-[56px] font-[650] tracking-[-0.04em] leading-[0.95] text-zinc-100">
            The terminal
            <br />
            <span className="text-zinc-100">that ships.</span>
          </h1>
          <p className="max-w-[520px] text-[16px] leading-relaxed text-zinc-400">
            Model agnostic harness for developers who live in the shell. Bring your key, choose your model, keep your sessions.
          </p>
          <div className="pt-1">
            <InstallStrip />
          </div>
          
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 lg:pl-6"
        >
          <MacTerminal
            autoPlay
            lines={heroLines}
            maxHeight={340}
            prompt="~ %"
            title="nexus — build mode"
            typingSpeed={14}
          />
        </motion.div>
      </div>
    </section>
  );
}

function ProvidersMarquee() {
  const providers: { name: string; slug: string; src?: string }[] = [
    { name: "OpenAI", slug: "openai", src: "/logos/openai.svg" },
    { name: "Anthropic", slug: "anthropic" },
    { name: "Gemini", slug: "google" },
    { name: "OpenRouter", slug: "openrouter" },
    { name: "Groq", slug: "groq", src: "/logos/groq.svg" },
    { name: "DeepSeek", slug: "deepseek" },
    { name: "Ollama", slug: "ollama" },
  ];
  const doubled = [...providers, ...providers];
  return (
    <section className="border-y border-zinc-800 bg-zinc-900/40 overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-4">
        <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-zinc-500 shrink-0 hidden md:block">Works with any provider</p>
        <div className="flex-1 relative overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-zinc-900/40 to-transparent pointer-events-none z-10" />
          <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-zinc-900/40 to-transparent pointer-events-none z-10" />
          <div className="flex animate-[marquee_28s_linear_infinite] hover:[animation-play-state:paused] gap-10 will-change-transform">
            {doubled.map((p, i) => (
              <div key={`${p.slug}-${i}`} className="flex items-center gap-2.5 shrink-0 opacity-70 hover:opacity-100 transition-opacity">
                <img src={p.src ?? `https://cdn.simpleicons.org/${p.slug}/ffffff`} alt={p.name} className="h-5 w-auto" />
                <span className="font-mono text-[12px] tracking-wide text-zinc-300">{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`@keyframes marquee { 0% { transform: translateX(0) } 100% { transform: translateX(-50%) } }`}</style>
    </section>
  );
}

export default function Page() {
  return (
    <main className="bg-[#09090b] min-h-screen">
      <Nav />
      <Hero />
      <ProvidersMarquee />
    </main>
  );
}
