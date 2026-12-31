import React from "react";
import { INK } from "../theme";

/** A few simple outlined cartoon bystanders so the scene has life behind Mr Stick. */
const FIGURE_COLORS = [
  ["#3BA7F0", "#1C6FB0"],
  ["#7BD16A", "#3F9A34"],
  ["#F2A63B", "#C0701A"],
  ["#B77BE8", "#7C42B0"],
  ["#F06E8C", "#B23B57"],
];

const rnd = (s: number) => {
  const x = Math.sin(s * 73.1 + 19.7) * 43758.5453;
  return x - Math.floor(x);
};

const Bystander: React.FC<{ i: number; t: number; scale: number; x: number; y: number; flip: boolean }> = ({ i, t, scale, x, y, flip }) => {
  const [body, shade] = FIGURE_COLORS[i % FIGURE_COLORS.length];
  const bob = Math.sin(t * 2.2 + i * 1.7) * 6;
  const armUp = Math.sin(t * 1.6 + i) > 0.4;
  return (
    <svg
      viewBox="0 0 120 220"
      width={120 * scale}
      height={220 * scale}
      style={{ position: "absolute", left: x, top: y + bob, transform: `scaleX(${flip ? -1 : 1})`, overflow: "visible" }}
    >
      <g stroke={INK} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">
        <ellipse cx="60" cy="212" rx="42" ry="9" fill="#000" opacity={0.35} stroke="none" />
        <path d="M46 128 L 42 200" />
        <path d="M74 128 L 78 200" />
        <ellipse cx="40" cy="205" rx="15" ry="8" fill={INK} stroke="none" />
        <ellipse cx="80" cy="205" rx="15" ry="8" fill={INK} stroke="none" />
        <rect x="36" y="64" width="48" height="70" rx="18" fill={body} />
        <path d={armUp ? "M40 76 L 12 38" : "M40 76 L 14 112"} fill="none" />
        <path d={armUp ? "M80 76 L 108 38" : "M80 76 L 106 112"} fill="none" />
        <circle cx="12" cy={armUp ? 34 : 116} r="10" fill={shade} />
        <circle cx="108" cy={armUp ? 34 : 116} r="10" fill={shade} />
        <circle cx="60" cy="36" r="31" fill="#FFF6E5" />
        <circle cx="50" cy="32" r="4.5" fill={INK} stroke="none" />
        <circle cx="70" cy="32" r="4.5" fill={INK} stroke="none" />
        <path d="M50 46 q 10 9 20 0" fill="none" />
      </g>
    </svg>
  );
};

export const Crowd: React.FC<{ t: number; seed: number; count?: number }> = ({ t, seed, count = 4 }) => {
  const figs = [];
  for (let i = 0; i < count; i++) {
    const s = seed * 13 + i;
    const scale = 0.75 + rnd(s) * 0.5;
    const left = 40 + rnd(s + 1) * 880;
    const top = 1180 + rnd(s + 2) * 180;
    figs.push({ i, scale, left, top, flip: rnd(s + 3) > 0.5 });
  }
  return (
    <>
      {figs.map((f) => (
        <Bystander key={f.i} i={f.i} t={t} scale={f.scale} x={f.left} y={f.top} flip={f.flip} />
      ))}
    </>
  );
};
