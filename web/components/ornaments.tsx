"use client";

import type { CSSProperties, SVGProps } from "react";

/* ------------------------------------------------------------------ */
/* Meander (Greek key)                                                 */
/* ------------------------------------------------------------------ */

export function MeanderStrip({
  className = "",
  fade = false,
  style,
}: {
  className?: string;
  fade?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      className={`meander ${fade ? "meander--fade" : ""} ${className}`}
      style={style}
    />
  );
}

/**
 * A scalable, drawable meander frame drawn as a single path so it can be
 * animated with stroke-dashoffset on scroll.
 */
export function MeanderFrame({
  className = "",
  strokeWidth = 1.25,
  ...props
}: SVGProps<SVGSVGElement> & { strokeWidth?: number }) {
  const unit = 22;
  const h = 16;
  const cols = 24;
  const path: string[] = [];
  for (let i = 0; i < cols; i++) {
    const x = i * unit;
    path.push(
      `M${x + 3} ${h} V3 H${x + unit - 5} V${h - 4} H${x + 8} V6 H${x + unit - 9} V11 H${x + 12}`,
    );
  }
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox={`0 0 ${cols * unit} ${h}`}
      preserveAspectRatio="none"
      fill="none"
      {...props}
    >
      <path
        className="meander-trace"
        d={path.join(" ")}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="square"
        strokeLinejoin="miter"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Column                                                              */
/* ------------------------------------------------------------------ */

export function Column({
  className = "",
  order = "doric",
  ...props
}: SVGProps<SVGSVGElement> & { order?: "doric" | "ionic" }) {
  const flutes = Array.from({ length: 6 }, (_, i) => 30 + i * 7.2);
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 100 420"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      preserveAspectRatio="xMidYMax meet"
      {...props}
    >
      {/* capital */}
      {order === "ionic" ? (
        <>
          <path d="M18 30 H82 V38 H18 Z" />
          <ellipse cx="18" cy="34" rx="9" ry="9" />
          <ellipse cx="82" cy="34" rx="9" ry="9" />
          <rect x="24" y="22" width="52" height="9" />
          <path d="M24 38 H76 V46 H24 Z" />
        </>
      ) : (
        <>
          <rect x="14" y="22" width="72" height="8" />
          <path d="M24 30 H76 L70 44 H30 Z" />
          <rect x="26" y="44" width="48" height="6" />
        </>
      )}
      {/* shaft */}
      <rect x="30" y="50" width="40" height="330" />
      {flutes.map((x, i) => (
        <line key={i} x1={x} y1="56" x2={x} y2="374" opacity="0.7" />
      ))}
      {/* base */}
      <rect x="24" y="380" width="52" height="8" />
      <path d="M24 388 H76 L84 404 H16 Z" />
      <rect x="10" y="404" width="80" height="8" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Laurel wreath                                                       */
/* ------------------------------------------------------------------ */

function leaf(tx: number, ty: number, rot: number, s = 1) {
  return `M0 0 C ${5 * s} ${-5 * s}, ${11 * s} ${-4 * s}, ${14 * s} 0 C ${11 * s} ${4 * s}, ${5 * s} ${5 * s}, 0 0 Z`;
}

export function LaurelWreath({
  className = "",
  animate = false,
}: {
  className?: string;
  animate?: boolean;
}) {
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    const angle = -70 + t * 140;
    const rad = (angle * Math.PI) / 180;
    const r = 168;
    const x = 200 + Math.sin(rad) * r;
    const y = 200 + Math.cos(rad) * r;
    return { x, y, angle: (angle < 0 ? angle : angle - 180), i };
  });
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 400 400"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      {/* two branch stems */}
      <path
        className={animate ? "laurel-stem laurel-stem--l" : undefined}
        d="M200 372 C 108 356 58 284 70 196 C 80 120 132 74 200 66"
        opacity="0.85"
      />
      <path
        className={animate ? "laurel-stem laurel-stem--r" : undefined}
        d="M200 372 C 292 356 342 284 330 196 C 320 120 268 74 200 66"
        opacity="0.85"
      />
      {/* leaves along both stems */}
      <g className={animate ? "laurel-leaves" : undefined}>
        {leaves.map(({ x, y, angle, i }) => {
          const leftMirror = 400 - x;
          return (
            <g key={i}>
              <path
                d={leaf(0, 0, 1, 0.9)}
                transform={`translate(${x} ${y}) rotate(${angle})`}
                fill="currentColor"
                fillOpacity="0.08"
              />
              <path
                d={leaf(0, 0, 1, 0.9)}
                transform={`translate(${leftMirror} ${y}) rotate(${-angle})`}
                fill="currentColor"
                fillOpacity="0.08"
              />
            </g>
          );
        })}
      </g>
      {/* laurel berry knot at crown */}
      <circle cx="200" cy="60" r="4.5" fill="currentColor" fillOpacity="0.5" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Monogram — N built from a column + capital                          */
/* ------------------------------------------------------------------ */

export function Monogram({
  className = "",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="square"
      {...props}
    >
      {/* left shaft */}
      <path d="M11 31 V11" />
      {/* diagonal */}
      <path d="M11 11 L29 31" />
      {/* right shaft */}
      <path d="M29 31 V11" />
      {/* capitals */}
      <path d="M8 11 H14" />
      <path d="M26 11 H32" />
      <path d="M8 31 H14" />
      <path d="M26 31 H32" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Feature illustrations — engraved single-colour line art             */
/* ------------------------------------------------------------------ */

type ArtName = "connect" | "remember" | "schedule" | "delegate" | "search" | "isolate";

function Stipple({ id }: { id: string }) {
  return (
    <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
      <circle cx="1.2" cy="1.2" r="0.7" fill="currentColor" fillOpacity="0.35" />
      <circle cx="4.2" cy="4" r="0.5" fill="currentColor" fillOpacity="0.22" />
    </pattern>
  );
}

export function FeatureArt({
  name,
  className = "",
}: {
  name: ArtName;
  className?: string;
}) {
  const common = {
    className,
    viewBox: "0 0 240 200",
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.15,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    /* C O N N E C T — a hub with radiating keys/providers */
    case "connect":
      return (
        <svg {...common}>
          <defs>
            <Stipple id="st-connect" />
          </defs>
          <circle cx="120" cy="100" r="70" strokeOpacity="0.18" />
          <circle cx="120" cy="100" r="46" strokeOpacity="0.18" strokeDasharray="2 4" />
          {/* hub */}
          <circle cx="120" cy="100" r="16" fill="var(--art-fill, currentColor)" fillOpacity="0.06" />
          <path d="M112 92 H128 V108 H112 Z" />
          <circle cx="120" cy="100" r="4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => {
            const rad = (a * Math.PI) / 180;
            const x = 120 + Math.cos(rad) * 58;
            const y = 100 + Math.sin(rad) * 58;
            return (
              <g key={a}>
                <line x1="120" y1="100" x2={x} y2={y} strokeOpacity="0.35" />
                <circle cx={x} cy={y} r={i % 2 === 0 ? 5 : 3.5} fill="var(--art-fill, currentColor)" fillOpacity="0.08" />
                <circle cx={x} cy={y} r="1.4" fill="currentColor" stroke="none" />
              </g>
            );
          })}
        </svg>
      );

    /* R E M E M B E R — stacked amphora / layered records */
    case "remember":
      return (
        <svg {...common}>
          <defs>
            <Stipple id="st-remember" />
          </defs>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(0 ${i * 14})`} strokeOpacity={1 - i * 0.22}>
              <path d="M84 60 C 84 40 96 34 96 20 H144 C144 34 156 40 156 60 V96 C156 120 144 130 120 130 C96 130 84 120 84 96 Z" />
              <path d="M96 20 H144" />
              <path d="M100 86 H140" strokeOpacity="0.5" />
              <path d="M104 96 H136" strokeOpacity="0.5" />
            </g>
          ))}
          <path d="M120 130 V148" strokeOpacity="0.6" />
          <path d="M104 148 H136" strokeOpacity="0.6" />
          <rect x="88" y="46" width="64" height="60" fill="url(#st-remember)" opacity="0.35" stroke="none" />
        </svg>
      );

    /* S C H E D U L E — sundial / clepsydra */
    case "schedule":
      return (
        <svg {...common}>
          <defs>
            <Stipple id="st-schedule" />
          </defs>
          <path d="M120 20 V148" />
          <path d="M60 148 H180" />
          <path d="M70 150 L120 26 L170 150" strokeOpacity="0.35" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = -60 + i * 24;
            const rad = (a * Math.PI) / 180;
            const x1 = 120 + Math.sin(rad) * 96;
            const y1 = 148 - Math.cos(rad) * 96;
            const x2 = 120 + Math.sin(rad) * 78;
            const y2 = 148 - Math.cos(rad) * 78;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeOpacity="0.55" />;
          })}
          <circle cx="120" cy="148" r="6" fill="var(--art-fill, currentColor)" fillOpacity="0.1" />
          {/* gnomon shadow */}
          <path d="M120 26 L176 148" strokeOpacity="0.2" strokeDasharray="3 5" />
          <rect x="64" y="30" width="112" height="118" fill="url(#st-schedule)" opacity="0.25" stroke="none" />
        </svg>
      );

    /* D E L E G A T E — branching sub-agents / tripods */
    case "delegate":
      return (
        <svg {...common}>
          <defs>
            <Stipple id="st-delegate" />
          </defs>
          <circle cx="56" cy="100" r="13" fill="var(--art-fill, currentColor)" fillOpacity="0.07" />
          <circle cx="56" cy="100" r="4" />
          <path d="M70 100 C 100 100 104 56 132 56" strokeOpacity="0.5" />
          <path d="M70 100 C 104 100 104 100 132 100" strokeOpacity="0.5" />
          <path d="M70 100 C 100 100 104 144 132 144" strokeOpacity="0.5" />
          {[56, 100, 144].map((y, i) => (
            <g key={y} strokeOpacity={0.9 - i * 0.12}>
              <circle cx="150" cy={y} r="18" fill="var(--art-fill, currentColor)" fillOpacity="0.05" />
              <path d={`M142 ${y - 8} H158 V${y + 8} H142 Z`} />
              <path d={`M146 ${y} H154`} strokeOpacity="0.5" />
              <path d={`M150 ${y - 8} V${y + 8}`} strokeOpacity="0.3" />
            </g>
          ))}
          <rect x="120" y="40" width="100" height="122" fill="url(#st-delegate)" opacity="0.22" stroke="none" />
        </svg>
      );

    /* S E A R C H — column + magnifier over a meander field */
    case "search":
      return (
        <svg {...common}>
          <defs>
            <Stipple id="st-search" />
          </defs>
          <path d="M64 40 H96" />
          <path d="M70 48 H90 L86 62 H74 Z" />
          <path d="M74 62 H86 V150 H74 Z" />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={76 + i * 2.6} y1="68" x2={76 + i * 2.6} y2="148" strokeOpacity="0.4" />
          ))}
          <path d="M66 150 H94" />
          {/* magnifier */}
          <circle cx="150" cy="92" r="34" fill="var(--surface-raised, transparent)" fillOpacity="0.5" />
          <circle cx="150" cy="92" r="34" />
          <path d="M174 116 L198 140" strokeWidth="3" strokeLinecap="round" />
          <path d="M134 86 H166" strokeOpacity="0.5" />
          <path d="M134 96 H158" strokeOpacity="0.35" />
          <rect x="120" y="62" width="66" height="66" fill="url(#st-search)" opacity="0.2" stroke="none" />
        </svg>
      );

    /* I S O L A T E — split temple / two chambers */
    case "isolate":
      return (
        <svg {...common}>
          <defs>
            <Stipple id="st-isolate" />
          </defs>
          <path d="M48 70 L120 34 L192 70" />
          <path d="M48 70 H192" />
          <path d="M60 70 V150 H180 V70" />
          <path d="M112 70 V150" strokeDasharray="3 4" strokeOpacity="0.75" />
          {/* left chamber: solid block */}
          <rect x="70" y="112" width="34" height="30" fill="var(--art-fill, currentColor)" fillOpacity="0.1" />
          <path d="M70 112 H104 V142 H70 Z" />
          <path d="M80 142 V154" strokeOpacity="0.5" />
          {/* right chamber: open / empty */}
          <path d="M134 112 H168 V142 H134 Z" strokeOpacity="0.4" strokeDasharray="3 4" />
          <circle cx="151" cy="127" r="3" strokeOpacity="0.55" />
          <rect x="126" y="80" width="56" height="66" fill="url(#st-isolate)" opacity="0.2" stroke="none" />
          <path d="M60 150 H180" />
        </svg>
      );

    default:
      return null;
  }
}
