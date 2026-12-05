import { chromium } from "playwright";

const OUT = process.env.SHOT_DIR || ".";
const URL = "http://localhost:3000";

const errors = [];
const browser = await chromium.launch();

async function shot(name, { width, height, reduced = false, scrollTo = null, full = false, dark = false }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: reduced ? "reduce" : "no-preference",
    colorScheme: dark ? "dark" : "light",
  });
  const page = await context.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`[${name}] console: ${m.text().slice(0, 400)}`);
  });
  page.on("pageerror", (e) => errors.push(`[${name}] pageerror: ${e.message}`));
  await page.goto(URL, { waitUntil: "networkidle" });
  // wait for the intro overlay to detach
  try {
    await page.waitForSelector(".preloader", { state: "detached", timeout: 8000 });
  } catch {
    errors.push(`[${name}] preloader never detached`);
  }
  await page.waitForTimeout(600);
  if (scrollTo) {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (el) el.scrollIntoView({ block: "start" });
    }, scrollTo);
    await page.waitForTimeout(1600);
  }
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
  await context.close();
}

await shot("desktop-hero", { width: 1440, height: 900 });
await shot("desktop-hero-full", { width: 1440, height: 900, full: true });
await shot("desktop-demo", { width: 1440, height: 900, scrollTo: "#demo" });
await shot("desktop-install", { width: 1440, height: 900, scrollTo: "#install" });
await shot("desktop-features", { width: 1440, height: 900, scrollTo: "#features" });
await shot("desktop-open", { width: 1440, height: 900, scrollTo: "#open-source" });
await shot("desktop-faq", { width: 1440, height: 900, scrollTo: "#faq" });
await shot("mobile-hero", { width: 390, height: 844 });
await shot("mobile-full", { width: 390, height: 844, full: true });
await shot("reduced-hero", { width: 1440, height: 900, reduced: true });
await shot("dark-hero", { width: 1440, height: 900, dark: true });

await browser.close();
const uniq = [...new Set(errors)];
console.log(uniq.length ? `ERRORS (${uniq.length}):\n${uniq.join("\n")}` : "No console/page errors.");
