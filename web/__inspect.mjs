import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
await page.waitForSelector(".preloader", { state: "detached", timeout: 8000 }).catch(() => {});
await page.waitForTimeout(800);

const info = await page.evaluate(() => {
  const a = document.querySelector(".sheen");
  if (!a) return { found: false };
  const cs = getComputedStyle(a);
  const rect = a.getBoundingClientRect();
  return {
    found: true,
    text: a.textContent,
    color: cs.color,
    bg: cs.backgroundColor,
    overflow: cs.overflow,
    isolation: cs.isolation,
    font: cs.fontFamily,
    size: cs.fontSize,
    rect: { w: rect.width, h: rect.height },
    html: a.innerHTML.slice(0, 300),
    childColor: a.querySelector("svg") ? getComputedStyle(a.querySelector("svg")).color : null,
  };
});
console.log(JSON.stringify(info, null, 2));

// also check heading container widths
const widths = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll("h2.display").forEach((h) => {
    out.push({ text: h.textContent?.slice(0, 40), w: h.getBoundingClientRect().width, parentW: h.parentElement?.getBoundingClientRect().width });
  });
  return out;
});
console.log(JSON.stringify(widths, null, 2));
await browser.close();
