/**
 * Single source of truth for every string and placeholder on the page.
 *
 * Placeholders are intentional. Replace each {{TODO: ...}} with real content.
 * {{LICENSE}}, {{REPO_URL}} and {{INSTALL_URL}} are also unwired on purpose.
 */

export const SITE = {
  name: "Nexus",
  tagline: "Bring your own keys. Command everything.",
  sub: "Nexus is a free, open-source CLI harness that runs on your keys, on your machine.",
};

// {{TODO: point these at the real destinations}}
export const LINKS = {
  repo: "https://github.com/masralai/nexus",
  install: "https://raw.githubusercontent.com/masralai/nexus/main/scripts/install.sh",
  installPs1: "https://raw.githubusercontent.com/masralai/nexus/main/scripts/install.ps1",
  docs: "https://github.com/masralai/nexus/blob/main/README.md",
  issues: "https://github.com/masralai/nexus/issues",
  community: "https://github.com/masralai/nexus/discussions",
  license: "https://github.com/masralai/nexus/blob/main/LICENSE",
};

export const LICENSE = "MIT"; // {{TODO: confirm license}}

export type InstallTab = {
  id: "macos" | "linux" | "windows";
  label: string;
  shell: string;
  command: string;
  note?: string;
};

export const INSTALL_TABS: InstallTab[] = [
  {
    id: "macos",
    label: "macOS",
    shell: "sh",
    command: "curl -fsSL {{INSTALL_URL}} | sh",
    note: "Installs to ~/.local/bin",
  },
  {
    id: "linux",
    label: "Linux",
    shell: "sh",
    command: "curl -fsSL {{INSTALL_URL}} | sh",
    note: "Installs to ~/.local/bin",
  },
  {
    id: "windows",
    label: "Windows",
    shell: "powershell",
    command: "irm {{INSTALL_URL_PS1}} | iex",
    note: "Installs to %USERPROFILE%\\.local\\bin",
  },
];

export const NAV_LINKS = [
  { label: "Docs", href: LINKS.docs, external: true },
  { label: "GitHub", href: LINKS.repo, external: true },
  { label: "Community", href: LINKS.community, external: true },
];

export type Feature = {
  number: string;
  verb: string;
  title: string;
  body: string;
  art: "connect" | "remember" | "schedule" | "delegate" | "search" | "isolate";
};

export const FEATURES: Feature[] = [
  {
    number: "I",
    verb: "Connect",
    title: "Any Model",
    body: "Point Nexus at Anthropic, OpenAI, Gemini, or any OpenAI-compatible endpoint. Your keys resolve from the environment or a local file. Nothing leaves your machine but the request.",
    art: "connect",
  },
  {
    number: "II",
    verb: "Remember",
    title: "Durable Sessions",
    body: "Every turn is stored in a local database with typed message parts. Resume, revert, fork, or export a session without losing the thread.",
    art: "remember",
  },
  {
    number: "III",
    verb: "Schedule",
    title: "Scoped Turns",
    body: "Run one-shot in CI or keep an interactive shell open. Sessions carry a step limit, a status, and token accounting you can inspect after the fact.",
    art: "schedule",
  },
  {
    number: "IV",
    verb: "Delegate",
    title: "Sub-Agents",
    body: "Dispatch parallel research agents, background jobs, and isolated git worktrees. Work fans out, results come back to the same session. {{TODO: confirm sub-agent limits}}",
    art: "delegate",
  },
  {
    number: "V",
    verb: "Search",
    title: "Six Tools",
    body: "Read, write, edit, list, glob, and grep — plus language-server navigation. Every call is gated by a permission decision you control.",
    art: "search",
  },
  {
    number: "VI",
    verb: "Isolate",
    title: "Plan Or Build",
    body: "Plan mode advertises read-only tools and denies mutation. Build mode opens the full set. Toggle mid-session with Shift+Tab.",
    art: "isolate",
  },
];

export type Faq = { q: string; a: string };

export const FAQ: Faq[] = [
  {
    q: "What does BYOK mean?",
    a: "Bring your own key. Nexus never ships or resells model access. You provide an API key for the provider you already pay, and Nexus uses it directly from your terminal.",
  },
  {
    q: "Where are my keys stored?",
    a: "In ~/.nexus/credentials.json on your machine, written with mode 600. Environment variables always take precedence, so you can skip the file entirely.",
  },
  {
    q: "Which providers work?",
    a: "Anthropic, OpenAI, Gemini, OpenRouter, Groq, DeepSeek, xAI, Mistral, Cohere, and local Ollama. Any OpenAI-compatible endpoint can be added with a custom base URL.",
  },
  {
    q: "Is Nexus really free?",
    a: `Yes. Nexus is free and open source under ${LICENSE}. You only pay your own model provider for usage. There are no tiers, plans, or accounts.`,
  },
  {
    q: "How can I contribute?",
    a: "Open an issue, comment on one, or send a pull request. The repository and contribution guide are public. {{TODO: link CONTRIBUTING.md}}",
  },
  {
    q: "How do I update?",
    a: "Re-run the install command for your platform. It replaces the binary in place. {{TODO: confirm upgrade/self-update behavior}}",
  },
];

export const WHY_OPEN = [
  "The source is public, so anyone can audit exactly what leaves your machine and what does not.",
  "There is no account, no telemetry, and no lock-in. Fork it, vendor it, or run it offline.",
];
