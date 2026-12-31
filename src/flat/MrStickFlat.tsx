import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ensureFonts } from "../fonts";
import { INK, SKY, RED } from "./kit";

/* Mr Stick, flat vector in the diagram language: one outline weight, flat fills,
   no gradients. Outfit and the four gestures come from his own references:
   white round head, no hood over it - the hood is a collar at the neck -
   black shield badge with a white stickman on his left chest, gold trim on the
   robe and cuffs, black gloves, black oval shoes. */

const O = 12;
const RED_D = "#A8261C";
const GOLD = "#F2C14E";
const GLOVE = "#2A2A31";
const WHITE = "#FFFFFF";

export type Face = "smile" | "grin" | "surprise";
export type Dir = "up" | "down" | "left" | "right";
export type StickPose = {
  armL: number; armR: number;
  point?: "L" | "R";
  dir?: Dir;
  face?: Face;
  turn?: number;
  head?: number;
};

/* arm angle: 0 = straight down, 90 = straight out to that side, 150 = up */
export const POSES: Record<string, StickPose> = {
  up: { armL: 146, armR: 18, point: "L", dir: "up", face: "smile", turn: 0, head: 0 },
  right: { armL: 16, armR: 88, point: "R", dir: "right", face: "grin", turn: 6, head: -6 },
  left: { armL: 88, armR: 16, point: "L", dir: "left", face: "surprise", turn: -6, head: 6 },
  down: { armL: 34, armR: 34, point: "R", dir: "down", face: "surprise", turn: 0, head: 0 },
};

const FINGER: Record<Dir, [number, number]> = {
  up: [0, -1], down: [0, 1], right: [1, -0.12], left: [-1, -0.12],
};

const Badge: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -30 -34 L 30 -34 L 30 8 L 0 34 L -30 8 Z" fill={INK} stroke={GOLD} strokeWidth={7} strokeLinejoin="round" />
    <circle cx={0} cy={-14} r={8} fill={WHITE} />
    <line x1={0} y1={-6} x2={0} y2={12} stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
    <line x1={-13} y1={2} x2={13} y2={2} stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
    <line x1={0} y1={12} x2={-10} y2={26} stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
    <line x1={0} y1={12} x2={10} y2={26} stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
  </g>
);

export const MrStickFlat: React.FC<{ pose?: StickPose; scale?: number; x?: number; y?: number; breathe?: number }> = ({
  pose = POSES.up, scale = 1, x = 0, y = 0, breathe = 0,
}) => {
  const armLen = 158;
  const turn = pose.turn || 0;
  const hd = pose.head || 0;
  const bob = Math.sin(breathe * 2) * 4;
  const face = pose.face || "smile";
  const dir = pose.dir || "up";
  const shL = { x: 150 + turn, y: 316 };
  const shR = { x: 250 + turn * 0.8, y: 316 };

  const limb = (s0: { x: number; y: number }, side: 1 | -1, ang: number, pointing: boolean) => {
    const a = (ang * Math.PI) / 180;
    const hx = s0.x + side * Math.sin(a) * armLen;
    const hy = s0.y + Math.cos(a) * armLen;
    const cx = s0.x + side * Math.sin(a) * armLen * 0.82;
    const cy = s0.y + Math.cos(a) * armLen * 0.82;
    const f = FINGER[dir];
    const fl = pointing ? 96 : 0;
    return (
      <g>
        <line x1={s0.x} y1={s0.y} x2={hx} y2={hy} stroke={INK} strokeWidth={40} strokeLinecap="round" />
        <line x1={s0.x} y1={s0.y} x2={hx} y2={hy} stroke={RED} strokeWidth={24} strokeLinecap="round" />
        {/* gold cuff */}
        <line x1={cx} y1={cy} x2={hx} y2={hy} stroke={GOLD} strokeWidth={26} strokeLinecap="butt" />
        <line x1={cx} y1={cy} x2={hx} y2={hy} stroke={INK} strokeWidth={40} strokeLinecap="butt" opacity={0} />
        {pointing ? (
          <g>
            <line x1={hx} y1={hy} x2={hx + f[0] * fl} y2={hy + f[1] * fl} stroke={INK} strokeWidth={30} strokeLinecap="round" />
            <line x1={hx} y1={hy} x2={hx + f[0] * fl} y2={hy + f[1] * fl} stroke={GLOVE} strokeWidth={15} strokeLinecap="round" />
          </g>
        ) : null}
        <circle cx={hx} cy={hy} r={28} fill={GLOVE} stroke={INK} strokeWidth={9} />
      </g>
    );
  };

  return (
    <g transform={`translate(${x} ${y + bob}) scale(${scale})`}>
      {/* cape */}
      <path d={`M ${190 + turn} 266 L ${46 + turn} 546 L 200 476 L ${354 + turn} 546 L ${210 + turn} 266 Z`}
        fill={RED} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      <path d={`M 200 316 L ${122 + turn} 520 L 200 476 L ${278 + turn} 520 Z`}
        fill={RED_D} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      {/* legs and black oval shoes */}
      <line x1={180} y1={470} x2={172} y2={612} stroke={INK} strokeWidth={24} strokeLinecap="round" />
      <line x1={220} y1={470} x2={230} y2={612} stroke={INK} strokeWidth={24} strokeLinecap="round" />
      <ellipse cx={166} cy={634} rx={40} ry={20} fill={INK} />
      <ellipse cx={236} cy={634} rx={40} ry={20} fill={INK} />
      {/* arms behind the robe */}
      {limb(shL, -1, pose.armL, pose.point === "L")}
      {limb(shR, 1, pose.armR, pose.point === "R")}
      {/* robe */}
      <path d={`M ${200 + turn * 0.4} 268 C ${168 + turn} 268 ${150 + turn} 286 ${146 + turn} 316 L ${128 + turn} 452 C ${126 + turn} 474 ${140 + turn} 488 ${160 + turn} 488 L ${240 + turn * 0.6} 488 C ${260 + turn * 0.6} 488 ${274 + turn} 474 ${272 + turn} 452 L ${254 + turn} 316 C ${250 + turn} 286 ${232 + turn} 268 ${200 + turn * 0.4} 268 Z`}
        fill={RED} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      {/* gold trim down the front */}
      <path d={`M ${200 + turn * 0.5} 276 L ${200 + turn * 0.5} 484`} stroke={GOLD} strokeWidth={9} strokeLinecap="round" />
      {/* hood collar around the neck */}
      <path d={`M ${124 + turn} 330 C ${124 + turn} 268 ${160 + turn} 244 ${200 + turn * 0.5} 244 C ${240 + turn} 244 ${276 + turn} 268 ${276 + turn} 330 C ${258 + turn} 306 ${230 + turn} 296 ${200 + turn * 0.5} 296 C ${170 + turn} 296 ${142 + turn} 306 ${124 + turn} 330 Z`}
        fill={RED} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      {/* neck */}
      <rect x={182 + turn * 0.5} y={214} width={36} height={70} fill={INK} />
      {/* badge on his left chest */}
      <Badge x={244 + turn * 0.6} y={356} s={0.92} />
      {/* head */}
      <circle cx={200 + turn * 0.7} cy={162} r={96} fill={WHITE} stroke={INK} strokeWidth={O} />
      <g transform={`translate(${hd} 0)`}>
        {/* eyebrows */}
        {face === "smile" ? (
          <g>
            <path d={`M ${156 + turn * 0.7} 132 L ${188 + turn * 0.7} 122`} stroke={INK} strokeWidth={14} strokeLinecap="round" />
            <path d={`M ${244 + turn * 0.7} 130 L ${212 + turn * 0.7} 142`} stroke={INK} strokeWidth={14} strokeLinecap="round" />
          </g>
        ) : face === "grin" ? (
          <g>
            <path d={`M ${154 + turn * 0.7} 122 L ${190 + turn * 0.7} 140`} stroke={INK} strokeWidth={15} strokeLinecap="round" />
            <path d={`M ${246 + turn * 0.7} 120 L ${210 + turn * 0.7} 138`} stroke={INK} strokeWidth={15} strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <path d={`M ${158 + turn * 0.7} 116 Q ${174 + turn * 0.7} 100 ${192 + turn * 0.7} 116`} stroke={INK} strokeWidth={13} fill="none" strokeLinecap="round" />
            <path d={`M ${242 + turn * 0.7} 114 Q ${226 + turn * 0.7} 98 ${208 + turn * 0.7} 114`} stroke={INK} strokeWidth={13} fill="none" strokeLinecap="round" />
          </g>
        )}
        {/* eyes */}
        <ellipse cx={176 + turn * 0.7} cy={164} rx={14} ry={20} fill={INK} />
        <ellipse cx={224 + turn * 0.7} cy={164} rx={14} ry={20} fill={INK} />
        <circle cx={181 + turn * 0.7} cy={156} r={5} fill={WHITE} />
        <circle cx={229 + turn * 0.7} cy={156} r={5} fill={WHITE} />
        {/* mouth */}
        {face === "smile" ? (
          <path d={`M ${176 + turn * 0.7} 202 Q ${200 + turn * 0.7} 220 ${224 + turn * 0.7} 202`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        ) : face === "grin" ? (
          <g>
            <path d={`M ${168 + turn * 0.7} 196 Q ${200 + turn * 0.7} 246 ${232 + turn * 0.7} 196 Q ${200 + turn * 0.7} 214 ${168 + turn * 0.7} 196 Z`}
              fill={INK} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
            <path d={`M ${176 + turn * 0.7} 199 Q ${200 + turn * 0.7} 214 ${224 + turn * 0.7} 199 L ${220 + turn * 0.7} 207 Q ${200 + turn * 0.7} 222 ${180 + turn * 0.7} 207 Z`}
              fill={WHITE} />
          </g>
        ) : (
          <ellipse cx={200 + turn * 0.7} cy={204} rx={20} ry={26} fill={INK} />
        )}
      </g>
    </g>
  );
};

const LABELS: [string, keyof typeof POSES][] = [
  ["فوق", "up"],
  ["يمين", "right"],
  ["شمال", "left"],
  ["تحت", "down"],
];

export const StickSheet: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ background: SKY }}>
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        <rect x={0} y={0} width={1920} height={1080} fill={SKY} />
        {LABELS.map(([ar, key], i) => (
          <g key={key} transform={`translate(${110 + i * 445} 110)`}>
            <rect x={-16} y={-16} width={410} height={880} rx={24} fill="#FFFFFF" stroke={INK} strokeWidth={10} />
            <MrStickFlat pose={POSES[key]} scale={0.76} x={key === "right" ? -96 : key === "left" ? 96 : 40} y={96} breathe={t + i} />
            <text x={190} y={915} textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={46} fill={INK}>{ar}</text>
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
};
