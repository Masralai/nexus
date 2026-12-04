import { chromium } from "playwright";

const PORT = process.env.PORT ?? "3200";
const url = `http://localhost:${PORT}/`;

for (let i = 0; i < 40; i++) {
  try {
    const r = await fetch(url);
    if (r.ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 1500));
}

const browser = await chromium.launch();
const sizes = [
  [1440, 900],
  [1440, 800],
  [1440, 768],
  [1280, 800],
  [390, 844],
];

const rows = [];
for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => {
    const nav = document.querySelector("nav");
    const hero = document.querySelector("section");
    const marquee = document.querySelectorAll("section")[1];
    const r = (el) => (el ? Math.round(el.getBoundingClientRect().height) : null);
    return {
      scrollH: document.documentElement.scrollHeight,
      clientH: document.documentElement.clientHeight,
      overflow: document.documentElement.scrollHeight - document.documentElement.clientHeight,
      nav: r(nav),
      hero: r(hero),
      marquee: r(marquee),
      heroPadTop: hero ? getComputedStyle(hero).paddingTop : null,
      bodyH: Math.round(document.body.getBoundingClientRect().height),
    };
  });
  rows.push({ viewport: `${w}x${h}`, ...m });
  await page.close();
}

console.log(JSON.stringify(rows, null, 2));
await browser.close();
