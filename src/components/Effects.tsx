import React from "react";
import { INK, YELLOW, RED, CREAM } from "../theme";

const rnd = (seed: number) => {
  const x = Math.sin(seed * 91.7 + 47.3) * 43758.5453;
  return x - Math.floor(x);
};

export const PopBurst: React.FC<{ t: number; from: number; color?: string }> = ({ t, from, color = YELLOW }) => {
  const p = (t - from) / 0.42;
  if (p < 0 || p > 1) return null;
  const s = 0.35 + p * 1.5;
  const o = 1 - p;
  return (
    <svg
      viewBox="-100 -100 200 200"
      style={{ position: "absolute", left: "50%", top: "42%", width: 900, marginLeft: -450, marginTop: -450, opacity: o * 0.95 }}
    >
      <g transform={`scale(${s})`}>
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const r1 = 60;
          const r2 = 100 + rnd(i) * 24;
          return (
            <polygon
              key={i}
              points={`${Math.cos(a) * r1},${Math.sin(a) * r1} ${Math.cos(a + 0.13) * r2},${Math.sin(a + 0.13) * r2} ${Math.cos(a - 0.13) * r2},${Math.sin(a - 0.13) * r2}`}
              fill={color}
              stroke={INK}
              strokeWidth={5}
            />
          );
        })}
      </g>
    </svg>
  );
};

export const Flash: React.FC<{ t: number; from: number; color?: string }> = ({ t, from, color = "#FFFFFF" }) => {
  const p = (t - from) / 0.22;
  if (p < 0 || p > 1) return null;
  return <div style={{ position: "absolute", inset: 0, background: color, opacity: 0.75 * (1 - p) }} />;
};

export const SpeedLines: React.FC<{ t: number; intensity: number; color?: string }> = ({ t, intensity, color = "#FFFFFF" }) => {
  if (intensity <= 0.02) return null;
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: intensity * 0.5 }}>
      {Array.from({ length: 26 }).map((_, i) => {
        const a = rnd(i + 3) * Math.PI * 2 + t * 0.4;
        const cx = 540;
        const cy = 820;
        const r0 = 520 + rnd(i) * 120;
        const r1 = 1200;
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * r0}
            y1={cy + Math.sin(a) * r0}
            x2={cx + Math.cos(a) * r1}
            y2={cy + Math.sin(a) * r1}
            stroke={color}
            strokeWidth={4 + rnd(i + 9) * 10}
            strokeLinecap="round"
            opacity={0.5 + rnd(i + 2) * 0.5}
          />
        );
      })}
    </svg>
  );
};

const ICONS: Array<(c: string) => JSX.Element> = [
  (c) => <path d="M50 6 l12 26 28 4 -20 20 5 28 -25 -13 -25 13 5 -28 -20 -20 28 -4 z" fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />,
  (c) => <path d="M58 4 L26 54 h20 l-8 42 34 -52 H52 z" fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />,
  (c) => <path d="M50 4 l10 32 32 10 -32 10 -10 32 -10 -32 -32 -10 32 -10 z" fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />,
  (c) => <g><rect x="42" y="8" width="16" height="52" rx="8" fill={c} stroke={INK} strokeWidth={5} /><circle cx="50" cy="80" r="10" fill={c} stroke={INK} strokeWidth={5} /></g>,
  (c) => <path d="M50 8 l10 30 30 10 -30 10 -10 30 -10 -30 -30 -10 30 -10 z" fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" transform="rotate(22 50 48)" />,
  (c) => <g><rect x="26" y="8" width="48" height="14" rx="7" fill={c} stroke={INK} strokeWidth={5} transform="rotate(-18 50 15)" /><rect x="26" y="44" width="48" height="14" rx="7" fill={c} stroke={INK} strokeWidth={5} transform="rotate(18 50 51)" /></g>,
];

export const IconField: React.FC<{ t: number; seed: number; count?: number; energy?: number }> = ({ t, seed, count = 5, energy = 1 }) => {
  const colors = [YELLOW, "#FFFFFF", "#5CE1E6", "#FF6FA8"];
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const s = seed * 31 + i * 7;
        const life = 2.0 + rnd(s) * 1.6;
        const local = ((t + rnd(s + 1) * life) % life) / life;
        const x = 40 + rnd(s + 2) * 940;
        const y = 1560 - local * (900 + rnd(s + 3) * 500) * energy;
        const op = Math.sin(local * Math.PI);
        const sz = 70 + rnd(s + 4) * 60;
        const icon = ICONS[Math.floor(rnd(s + 6) * ICONS.length)];
        return (
          <svg
            key={i}
            viewBox="0 0 100 100"
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: sz,
              height: sz,
              opacity: op,
              transform: `rotate(${(rnd(s + 5) - 0.5) * 60 + local * 50}deg)`,
              filter: "drop-shadow(0 6px 0 rgba(0,0,0,0.25))",
            }}
          >
            {icon(colors[Math.floor(rnd(s + 7) * colors.length)])}
          </svg>
        );
      })}
    </>
  );
};
