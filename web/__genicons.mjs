import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const TYRIAN = "#2B1230";
const SAFFRON = "#E0A526";

/** Monogram "N" built from a column + capital, drawn in a 100x100 box. */
function mark({ stroke, ticks }) {
  const parts = [
    // shafts
    `<path d="M31 24 V76" stroke-linecap="square" />`,
    `<path d="M69 24 V76" stroke-linecap="square" />`,
    // diagonal sits exactly on the shaft ends so it meets them without overshoot
    `<path d="M31 24 L69 76" stroke-linecap="butt" />`,
  ];
  if (ticks) {
    parts.push(
      `<path d="M24 24 H38" stroke-linecap="square" />`,
      `<path d="M62 24 H76" stroke-linecap="square" />`,
      `<path d="M24 76 H38" stroke-linecap="square" />`,
      `<path d="M62 76 H76" stroke-linecap="square" />`,
    );
  }
  return `<g stroke="${SAFFRON}" stroke-width="${stroke}" stroke-linejoin="miter" fill="none">${parts.join("")}</g>`;
}

function svg(size, { radius, stroke, ticks }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect x="0" y="0" width="100" height="100" rx="${radius}" ry="${radius}" fill="${TYRIAN}"/>
  ${mark({ stroke, ticks })}
</svg>`;
}

// Optical sizing: thin refined stroke with capitals on large sizes; heavier,
// simplified mark where antialiasing would eat the detail.
const LARGE = { radius: 22, stroke: 6.2, ticks: true };
const SMALL = { radius: 18, stroke: 10, ticks: false };
// The 16px tile is a separate optical pass: fatter strokes, tighter frame, so
// the diagonal survives pixel snapping instead of blurring into the ground.
const TINY = { radius: 13, stroke: 13, ticks: false };
const TINY_SIZE = 16;

const browser = await chromium.launch();

async function render(size, opts) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>html,body{margin:0;padding:0;background:transparent}svg{display:block}</style>${svg(size, opts)}`,
  );
  const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  await page.close();
  return png;
}

writeFileSync("app/icon.svg", svg(512, LARGE) + "\n");
writeFileSync("app/icon.png", await render(512, LARGE));
writeFileSync("app/apple-icon.png", await render(180, LARGE));

// Multi-resolution .ico with PNG payloads (16/32/48).
const sizes = [16, 32, 48];
const pngs = [];
for (const s of sizes) pngs.push({ size: s, data: await render(s, s === TINY_SIZE ? TINY : SMALL) });

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = 6 + pngs.length * 16;
const entries = [];
for (const { size, data } of pngs) {
  const e = Buffer.alloc(16);
  e.writeUInt8(size === 256 ? 0 : size, 0);
  e.writeUInt8(size === 256 ? 0 : size, 1);
  e.writeUInt8(0, 2);
  e.writeUInt8(0, 3);
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(data.length, 8);
  e.writeUInt32LE(offset, 12);
  entries.push(e);
  offset += data.length;
}
const ico = Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
writeFileSync("app/favicon.ico", ico);

await browser.close();
console.log("wrote icon.svg, icon.png, apple-icon.png, favicon.ico");
