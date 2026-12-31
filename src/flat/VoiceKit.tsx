import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { INK, RED, WATER, WATER_D, METAL, METAL_D, PALE, SUN, GREEN } from "./kit";

/* Flat pieces for the voice episode: a head in cross-section, sound paths,
   waveforms and a microphone. Same hand as the pump diagrams. */

export const O = 10;
export const BONE = "#EFCB9B";
export const SKIN = "#FFE9D2";
export const BRAIN = "#F3B9C4";

export const Head: React.FC<{ x: number; y: number; s?: number; p?: number; showBone?: number; showBrain?: number }> = ({
  x, y, s = 1, p = 1, showBone = 0, showBrain = 0,
}) => {
  if (p <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={p}>
      {/* neck and shoulder */}
      <path d="M 210 430 L 380 430 L 400 560 L 190 560 Z" fill={SKIN} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      {/* head in section, facing right */}
      <path d="M 70 270 C 70 140 175 45 300 45 C 425 45 505 135 512 235 C 545 262 545 300 528 318 L 512 330 C 524 350 520 366 506 374 C 516 392 510 410 496 418 C 500 442 486 462 460 472 C 440 486 420 486 400 486 L 210 486 C 150 486 110 430 100 372 C 80 340 70 305 70 270 Z"
        fill={SKIN} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      {showBrain > 0 ? (
        <path d="M 150 160 C 210 100 320 100 380 150 C 430 192 440 250 412 296 C 380 340 300 348 240 320 C 175 290 132 226 150 160 Z"
          fill={BRAIN} stroke={INK} strokeWidth={7} opacity={showBrain} />
      ) : null}
      {showBone > 0 ? (
        <g opacity={showBone}>
          <path d="M 252 512 C 236 450 200 390 168 350" fill="none" stroke={INK} strokeWidth={58} strokeLinecap="round" />
          <path d="M 252 512 C 236 450 200 390 168 350" fill="none" stroke={BONE} strokeWidth={46} strokeLinecap="round" />
        </g>
      ) : null}
      {/* ear */}
      <g>
        <ellipse cx={124} cy={330} rx={30} ry={44} fill={SKIN} stroke={INK} strokeWidth={8} />
        <path d="M 130 308 C 146 318 146 342 130 352" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      </g>
      {/* eye, nose, mouth */}
      <circle cx={452} cy={248} r={12} fill={INK} />
      
      <path d="M 498 400 q 16 10 0 20" fill={INK} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {/* throat */}
      <ellipse cx={252} cy={520} rx={26} ry={18} fill={RED} stroke={INK} strokeWidth={7} />
    </g>
  );
};

/* a packet of sound waves travelling from A to B */
export const Waves: React.FC<{ ax: number; ay: number; bx: number; by: number; p: number; n?: number; color?: string; bend?: number }> = ({
  ax, ay, bx, by, p, n = 5, color = WATER_D, bend = 60,
}) => {
  if (p <= 0) return null;
  return (
    <g opacity={Math.min(1, p * 1.4)}>
      {Array.from({ length: n }).map((_, i) => {
        const t = (i + 1) / (n + 1);
        const x = ax + (bx - ax) * t;
        const y = ay + (by - ay) * t - Math.sin(t * Math.PI) * bend;
        return <circle key={i} cx={x} cy={y} r={10 + 2 * Math.sin(t * 6)} fill={color} stroke={INK} strokeWidth={5} />;
      })}
    </g>
  );
};

/* one waveform row; lowFreq scales the slow, big swings */
export const Waveform: React.FC<{ x: number; y: number; w: number; h: number; p: number; lowFreq?: number; color?: string }> = ({
  x, y, w, h, p, lowFreq = 1, color = WATER_D,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (p <= 0) return null;
  const n = 64;
  const pts = Array.from({ length: n + 1 }).map((_, i) => {
    const u = i / n;
    const hi = Math.sin(u * 38 + t * 9) * 0.22;
    const lo = Math.sin(u * 6 + t * 3) * 0.5 * lowFreq;
    return [x + u * w, y + h / 2 - (hi + lo) * h * 0.42];
  });
  const d = pts.map(([px, py], i) => `${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
  return (
    <g opacity={Math.min(1, p * 1.4)}>
      <rect x={x} y={y} width={w} height={h} rx={14} fill="#FFFFFF" stroke={INK} strokeWidth={9} />
      <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={INK} strokeWidth={3} opacity={0.25} />
      <path d={d} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

export const Mic: React.FC<{ x: number; y: number; s?: number; p?: number }> = ({ x, y, s = 1, p = 1 }) => {
  if (p <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={p}>
      <rect x={-46} y={-120} width={92} height={170} rx={46} fill={METAL} stroke={INK} strokeWidth={O} />
      <rect x={-28} y={-96} width={56} height={120} rx={28} fill={PALE} stroke={INK} strokeWidth={6} />
      <path d="M -86 -10 q 0 90 86 90 q 86 0 86 -90" fill="none" stroke={INK} strokeWidth={O} strokeLinecap="round" />
      <line x1={0} y1={80} x2={0} y2={130} stroke={INK} strokeWidth={O} strokeLinecap="round" />
      <line x1={-56} y1={130} x2={56} y2={130} stroke={INK} strokeWidth={O} strokeLinecap="round" />
    </g>
  );
};

export const Phone: React.FC<{ x: number; y: number; s?: number; p?: number; bars?: number }> = ({ x, y, s = 1, p = 1, bars = 0 }) => {
  if (p <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={p}>
      <rect x={-110} y={-190} width={220} height={380} rx={28} fill={METAL} stroke={INK} strokeWidth={O} />
      <rect x={-92} y={-160} width={184} height={300} rx={12} fill="#FFFFFF" stroke={INK} strokeWidth={7} />
      {Array.from({ length: Math.round(bars * 9) }).map((_, i) => (
        <rect key={i} x={-70 + i * 16} y={-20 - (i % 3) * 26} width={10} height={60 + (i % 3) * 26} rx={5} fill={WATER} stroke={INK} strokeWidth={4} />
      ))}
      <circle cx={0} cy={168} r={12} fill={INK} />
    </g>
  );
};

/* a route drawn as a chain of waypoints: a dashed path with dots travelling
   along it, so it can go around the head instead of through it */
export const AirRoute: React.FC<{ pts: [number, number][]; p: number; n?: number }> = ({ pts, p, n = 9 }) => {
  if (p <= 0 || pts.length < 2) return null;
  const segs = pts.slice(1).map((b, i) => {
    const a = pts[i];
    return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
  const total = segs.reduce((s, q) => s + q.len, 0);
  const at = (d: number): [number, number] => {
    let run = 0;
    for (const q of segs) {
      if (d <= run + q.len || q === segs[segs.length - 1]) {
        const t = Math.min(1, Math.max(0, (d - run) / (q.len || 1)));
        return [q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t];
      }
      run += q.len;
    }
    return pts[pts.length - 1];
  };
  const d = pts.map((q, i) => `${i === 0 ? "M" : "L"} ${q[0]} ${q[1]}`).join(" ");
  return (
    <g opacity={Math.min(1, p * 1.4)}>
      <path d={d} fill="none" stroke={WATER_D} strokeWidth={7} strokeDasharray="18 16" strokeLinecap="round" strokeLinejoin="round" opacity={0.5} />
      {Array.from({ length: n }).map((_, i) => {
        const [x, y] = at((total * (i + 1)) / (n + 1));
        return <circle key={i} cx={x} cy={y} r={11} fill={WATER} stroke={INK} strokeWidth={5} />;
      })}
    </g>
  );
};
