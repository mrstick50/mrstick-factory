import React from "react";
import { Emotion } from "../types";
import { INK, RED, RED_DARK, YELLOW, CREAM } from "../theme";

type Props = {
  emotion: Emotion;
  t: number; // seconds
  energy?: number;
  talking?: boolean;
  scale?: number;
};

const OUT = 11;

const armAngles: Record<Emotion, [number, number]> = {
  happy: [58, 58],
  excited: [132, 132],
  shocked: [150, 150],
  smug: [18, 34],
  angry: [26, 26],
  sad: [-8, -8],
};

export const MrStick: React.FC<Props> = ({ emotion, t, energy = 1, talking = true, scale = 1 }) => {
  const beat = t * 2 * Math.PI * 1.7;
  const bob = Math.sin(beat) * 9;
  const lean = Math.sin(beat * 0.5) * 3;
  const [baseL, baseR] = armAngles[emotion] || [30, 30];
  const swing = Math.sin(beat * 1.3) * 14 * energy;
  const shakeAmp = emotion === "angry" ? 3.2 : emotion === "shocked" ? 1.6 : 1;
  const jitter = Math.sin(t * 61) * shakeAmp;

  const armL = baseL + swing + jitter;
  const armR = baseR - swing + jitter;

  const talkOpen = talking ? Math.abs(Math.sin(t * 11.5)) : 0.12;

  const capeWave = Math.sin(t * 3.1) * 10;

  return (
    <svg viewBox="0 0 400 720" width="100%" height="100%" style={{ overflow: "visible", transform: `scale(${scale})` }}>
      <defs>
        <linearGradient id="robe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={RED} />
          <stop offset="100%" stopColor={RED_DARK} />
        </linearGradient>
        <linearGradient id="headG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F1E7D8" />
        </linearGradient>
      </defs>

      {/* ground shadow */}
      <ellipse cx="200" cy="690" rx="120" ry="20" fill={INK} opacity={0.35} />

      <g transform={`translate(0 ${bob}) rotate(${lean} 200 500)`}>
        {/* cape */}
        <path
          d={`M148 262 C 90 ${300 + capeWave} 70 ${420} 96 ${470 + capeWave * 0.6} L 200 430 L 304 ${470 - capeWave * 0.6} C 330 420 310 ${300 - capeWave} 252 262 Z`}
          fill={RED_DARK}
          stroke={INK}
          strokeWidth={OUT}
          strokeLinejoin="round"
        />

        {/* legs */}
        <g stroke={INK} strokeWidth={26} strokeLinecap="round" fill="none">
          <path d={`M170 470 L ${162 + Math.sin(beat) * 6} 620`} />
          <path d={`M230 470 L ${238 - Math.sin(beat) * 6} 620`} />
        </g>
        <ellipse cx={158 + Math.sin(beat) * 6} cy="636" rx="34" ry="20" fill={INK} />
        <ellipse cx={242 - Math.sin(beat) * 6} cy="636" rx="34" ry="20" fill={INK} />

        {/* body / robe */}
        <path
          d="M200 250 C 158 250 140 268 136 300 L 118 452 C 116 470 132 480 150 480 L 250 480 C 268 480 284 470 282 452 L 264 300 C 260 268 242 250 200 250 Z"
          fill="url(#robe)"
          stroke={INK}
          strokeWidth={OUT}
          strokeLinejoin="round"
        />
        {/* collar */}
        <path d="M170 252 L 200 300 L 230 252" fill={CREAM} stroke={INK} strokeWidth={OUT - 2} strokeLinejoin="round" />
        {/* star */}
        <path
          d="M200 336 l 15 31 34 5 -25 24 6 34 -30 -16 -30 16 6 -34 -25 -24 34 -5 z"
          fill={YELLOW}
          stroke={INK}
          strokeWidth={8}
          strokeLinejoin="round"
        />
        {/* belt */}
        <rect x="128" y="432" width="146" height="22" rx="11" fill={INK} />

        {/* arms */}
        <g transform={`rotate(${armL} 138 292)`}>
          <path d="M138 292 L 132 388" stroke={INK} strokeWidth={24} strokeLinecap="round" />
          <circle cx="131" cy="404" r="22" fill={INK} />
          <circle cx="131" cy="404" r="10" fill="#2A2A33" />
        </g>
        <g transform={`rotate(${-armR} 262 292)`}>
          <path d="M262 292 L 268 388" stroke={INK} strokeWidth={24} strokeLinecap="round" />
          <circle cx="269" cy="404" r="22" fill={INK} />
          <circle cx="269" cy="404" r="10" fill="#2A2A33" />
        </g>

        {/* head */}
        <g transform={`translate(200 ${140 + bob * 0.3}) rotate(${Math.sin(beat * 0.8) * 4})`}>
          <circle r="104" fill="url(#headG)" stroke={INK} strokeWidth={OUT + 1} />
          <Face emotion={emotion} talkOpen={talkOpen} t={t} />
        </g>
      </g>
    </svg>
  );
};

const Eye: React.FC<{ cx: number; cy: number; r?: number; pupil?: number; look?: number }> = ({ cx, cy, r = 17, pupil = 8, look = 0 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={INK} strokeWidth={6} />
    <circle cx={cx + look} cy={cy + 1} r={pupil} fill={INK} />
  </g>
);

const Brow: React.FC<{ cx: number; cy: number; rot: number; w?: number }> = ({ cx, cy, rot, w = 46 }) => (
  <rect x={cx - w / 2} y={cy} width={w} height={15} rx={7} fill={INK} transform={`rotate(${rot} ${cx} ${cy})`} />
);

const Face: React.FC<{ emotion: Emotion; talkOpen: number; t: number }> = ({ emotion, talkOpen, t }) => {
  const L = -38;
  const R = 38;

  if (emotion === "shocked") {
    return (
      <g>
        <Brow cx={L} cy={-52} rot={-14} />
        <Brow cx={R} cy={-52} rot={14} />
        <circle cx={L} cy={-6} r="24" fill="#fff" stroke={INK} strokeWidth={6} />
        <circle cx={L} cy={-6} r="7" fill={INK} />
        <circle cx={R} cy={-6} r="24" fill="#fff" stroke={INK} strokeWidth={6} />
        <circle cx={R} cy={-6} r="7" fill={INK} />
        <ellipse cx="0" cy="44" rx={22 + talkOpen * 8} ry={26 + talkOpen * 10} fill={INK} />
        <ellipse cx="0" cy={56 + talkOpen * 4} rx="12" ry="8" fill="#B4382E" />
      </g>
    );
  }
  if (emotion === "angry") {
    return (
      <g>
        <Brow cx={L} cy={-44} rot={18} />
        <Brow cx={R} cy={-44} rot={-18} />
        <path d={`M${L - 20} -6 q 20 -14 40 0`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`M${R - 20} -6 q 20 -14 40 0`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`M-34 52 q 34 -22 68 0`} stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
        <path d={`M-52 -86 q 14 -16 30 -4`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`M52 -86 q -14 -16 -30 -4`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (emotion === "smug") {
    return (
      <g>
        <Brow cx={L} cy={-46} rot={8} w={42} />
        <Brow cx={R} cy={-58} rot={-4} w={42} />
        <path d={`M${L - 20} -4 q 20 12 40 0`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`M${R - 20} -10 q 20 12 40 -2`} stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d="M-30 46 q 26 22 62 -6" stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (emotion === "sad") {
    return (
      <g>
        <Brow cx={L} cy={-52} rot={-16} />
        <Brow cx={R} cy={-52} rot={16} />
        <Eye cx={L} cy={-4} />
        <Eye cx={R} cy={-4} />
        <path d="M-32 58 q 32 -26 64 0" stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  // happy / excited
  const big = emotion === "excited";
  return (
    <g>
      <Brow cx={L} cy={big ? -62 : -54} rot={-6} />
      <Brow cx={R} cy={big ? -62 : -54} rot={6} />
      <path d={`M${L - 22} -2 q 22 -22 44 0`} stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d={`M${R - 22} -2 q 22 -22 44 0`} stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path
        d={`M-42 34 q 42 ${28 + talkOpen * 34} 84 0`}
        fill={INK}
        stroke={INK}
        strokeWidth={10}
        strokeLinejoin="round"
      />
      <ellipse cx={-66} cy="26" rx="14" ry="9" fill="#FF8A80" opacity={0.75} />
      <ellipse cx={66} cy="26" rx="14" ry="9" fill="#FF8A80" opacity={0.75} />
    </g>
  );
};
