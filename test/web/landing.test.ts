import { expect, test, describe } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "../..");
const pagePath = join(ROOT, "web/app/page.tsx");
const configPath = join(ROOT, "web/next.config.mjs");
const componentPath = (name: string) => join(ROOT, "web/components", `${name}.tsx`);
const read = (name: string) => readFileSync(componentPath(name), "utf8");

describe("landing placeholders removed", () => {
  test("web/app/page.tsx contains no picsum.photos", () => {
    const src = readFileSync(pagePath, "utf8");
    expect(src).not.toContain("picsum.photos");
  });

  test("web/next.config.mjs contains no picsum.photos", () => {
    const src = readFileSync(configPath, "utf8");
    expect(src).not.toContain("picsum.photos");
    expect(src).toContain("cdn.simpleicons.org");
  });

  test("page composes the expected sections in order", () => {
    const src = readFileSync(pagePath, "utf8");
    for (const section of ["Hero", "TerminalDemo", "FeatureGrid", "OpenSourceFrieze", "Faq", "SiteFooter"]) {
      expect(src).toContain(`<${section}`);
    }
  });
});

describe("landing components exist and render expected content", () => {
  test("Hero renders the tagline, install tabs, and reduced-motion guard", () => {
    const src = read("Hero");
    expect(src).toContain("Bring your");
    expect(src).toContain("Command");
    expect(src).toContain("Any provider. One terminal.");
    expect(src).toContain("INSTALL_TABS");
    expect(src).toContain("prefers-reduced-motion");
  });

  test("TerminalDemo plays a scripted build-mode turn", () => {
    const src = read("TerminalDemo");
    expect(src).toContain("nexus · build mode · anthropic/claude");
    expect(src).toContain("read  src/providers/sse.ts");
    expect(src).toContain("edit  src/providers/sse.ts");
    expect(src).toContain("bash  bun test providers");
    expect(src).toContain("ok · 214 lines");
    expect(src).toContain("term-chrome");
    expect(src).toContain("nexus — ~/workspace");
  });

  test("TerminalDemo skips the script when reduced motion is set", () => {
    const src = read("TerminalDemo");
    expect(src).toContain("prefers-reduced-motion");
    expect(src).toContain("setLines(SCRIPT)");
  });

  test("FeatureGrid renders the six feature movements", () => {
    const src = read("FeatureGrid");
    expect(src).toContain("FEATURES");
    expect(src).toContain("Six movements");
    expect(src).toContain("FeatureArt");
  });

  test("OpenSourceFrieze renders the open-source call to action", () => {
    const src = read("OpenSourceFrieze");
    expect(src).toContain("Free. Open. Yours.");
    expect(src).toContain("Why open source");
    expect(src).toContain("No lock-in");
    expect(src).toContain("LINKS.issues");
  });
});

describe("subtle animation respects reduced motion", () => {
  test("shared motion hook reads prefers-reduced-motion", () => {
    const src = readFileSync(join(ROOT, "web/lib/motion.ts"), "utf8");
    expect(src).toContain("usePrefersReducedMotion");
    expect(src).toContain("prefers-reduced-motion");
  });

  test("every animated component guards on prefers-reduced-motion", () => {
    for (const name of ["Hero", "TerminalDemo", "OpenSourceFrieze", "Preloader"]) {
      expect(read(name)).toContain("prefers-reduced-motion");
    }
  });

  test("no component still references the removed app/components path", () => {
    expect(existsSync(join(ROOT, "web/app/components"))).toBe(false);
  });
});
