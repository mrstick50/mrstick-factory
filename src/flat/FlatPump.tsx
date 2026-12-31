import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ensureFonts } from "../fonts";

/**
 * Flat vector infographic: every scene is a diagram drawn from primitives.
 * Flat fills, one colour per object, one uniform black outline weight, no
 * gradients, no shading. The motion lives in the diagram itself.
 */

const INK = "#111111";
const SKY = "#BFE6F7";
const SUN = "#FFD34E";
const CLOUD = "#FFFFFF";
const SOIL_A = "#C08A52";
const SOIL_B = "#A9743F";
const SOIL_C = "#8A5C31";
const STONE = "#D9B489";
const SHAFT = "#6E4A2A";
const WATER = "#3FA9DC";
const METAL = "#AEB9C1";
const METAL_D = "#8C979F";
const BUILD = "#E7C48D";
const WIN = "#C79B63";
const GREEN = "#7FBF6A";
const RED = "#E8392B";

const O = 10; // the one outline weight

const useP = (from: number, to: number, ease = true) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f0 = from * fps;
  const f1 = to * fps;
  return interpolate(frame, [f0, f1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease ? (x) => 1 - Math.pow(1 - x, 3) : undefined,
  });
};

const Sun: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const spin = (frame / fps) * 6;
  return (
    <g>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = ((i * 360) / 8 + spin) * (Math.PI / 180);
        const r1 = r + 16;
        const r2 = r + 44;
        return (
          <line
            key={i}
            x1={x + Math.cos(a) * r1}
            y1={y + Math.sin(a) * r1}
            x2={x + Math.cos(a) * r2}
            y2={y + Math.sin(a) * r2}
            stroke={SUN}
            strokeWidth={12}
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={x} cy={y} r={r} fill={SUN} stroke={INK} strokeWidth={O} />
    </g>
  );
};

const Cloud: React.FC<{ x: number; y: number; s: number; o?: number }> = ({ x, y, s, o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <path
      d="M 0 30 A 30 30 0 0 1 34 6 A 38 38 0 0 1 104 0 A 34 34 0 0 1 150 22 A 26 26 0 0 1 150 62 L 18 62 A 22 22 0 0 1 0 30 Z"
      fill={CLOUD}
      stroke={INK}
      strokeWidth={O}
      strokeLinejoin="round"
    />
  </g>
);

const Birds: React.FC = () => (
  <g stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round">
    <path d="M 1560 180 q 14 -12 28 0" />
    <path d="M 1588 180 q 14 -12 28 0" />
    <path d="M 1500 236 q 10 -9 20 0" />
    <path d="M 1520 236 q 10 -9 20 0" />
  </g>
);

const Skyline: React.FC<{ p: number }> = ({ p }) => {
  const groundY = 560;
  const towers = [
    { x: 120, w: 150, h: 200 },
    { x: 290, w: 110, h: 260 },
    { x: 420, w: 170, h: 160 },
    { x: 1120, w: 130, h: 190 },
    { x: 1270, w: 160, h: 250 },
    { x: 1450, w: 120, h: 170 },
    { x: 1590, w: 180, h: 210 },
  ];
  return (
    <g>
      {towers.map((t, i) => {
        const rise = 1 - Math.min(1, Math.max(0, p * 1.6 - i * 0.08));
        const h = t.h * (1 - rise);
        return (
          <g key={i}>
            <rect
              x={t.x}
              y={groundY - h}
              width={t.w}
              height={h}
              fill={BUILD}
              stroke={INK}
              strokeWidth={O}
            />
            {Array.from({ length: Math.floor(h / 60) }).map((_, r) =>
              Array.from({ length: Math.floor(t.w / 55) }).map((_, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={t.x + 18 + c * 55}
                  y={groundY - h + 20 + r * 60}
                  width={26}
                  height={26}
                  fill={WIN}
                  stroke={INK}
                  strokeWidth={4}
                />
              )),
            )}
          </g>
        );
      })}
    </g>
  );
};

const Ground: React.FC<{ p: number; shaftP: number; waterP: number }> = ({ p, shaftP, waterP }) => {
  const top = 560;
  const bottom = 1080;
  const bands = [
    { y: top, h: 90, fill: SOIL_A },
    { y: top + 90, h: 110, fill: SOIL_B },
    { y: top + 200, h: 120, fill: SOIL_A },
    { y: top + 320, h: 200, fill: SOIL_B },
  ];
  const sx = 880;
  const sw = 160;
  const shaftH = 340 * shaftP;
  const waterTop = 900;
  return (
    <g>
      <g clipPath="url(#groundClip)">
        {bands.map((b, i) => (
          <g key={i}>
            <rect x={0} y={b.y} width={1920} height={b.h * p} fill={b.fill} />
            <line x1={0} y1={b.y + b.h * p} x2={1920} y2={b.y + b.h * p} stroke={INK} strokeWidth={6} opacity={0.5} />
          </g>
        ))}
        {Array.from({ length: 26 }).map((_, i) => {
          const x = 60 + ((i * 73) % 1780);
          const y = top + 40 + ((i * 97) % 380);
          return <rect key={i} x={x} y={y} width={26} height={16} rx={4} fill={SOIL_C} opacity={0.7 * p} />;
        })}
        {/* the water table, a blue band at the bottom of the cut */}
        <rect x={0} y={waterTop} width={1920} height={(bottom - waterTop) * waterP} fill={WATER} />
        <line x1={0} y1={waterTop} x2={1920} y2={waterTop} stroke={INK} strokeWidth={8} />
        {/* the shaft cut down through the soil */}
        <rect x={sx} y={top} width={sw} height={shaftH} fill={SHAFT} stroke={INK} strokeWidth={O} />
        <rect x={sx + 18} y={top + 18} width={sw - 36} height={Math.max(0, shaftH - 36)} fill="#4E3218" />
        <rect x={sx + 18} y={waterTop} width={sw - 36} height={Math.max(0, (bottom - waterTop) * waterP - 18)} fill={WATER} />
      </g>
      <rect x={0} y={top} width={1920} height={bottom - top} fill="none" stroke={INK} strokeWidth={O} />
    </g>
  );
};

const Pump: React.FC<{ p: number; lever: number; waterInPipe: number }> = ({ p, lever, waterInPipe }) => {
  if (p <= 0) return null;
  const bodyX = 700;
  const bodyY = 300;
  const bodyW = 380;
  const bodyH = 260;
  const pipeX = 920;
  const pipeW = 44;
  const pipeTop = 560;
  const pipeBottom = 890;
  const waterH = (pipeBottom - pipeTop - 24) * waterInPipe;
  return (
    <g opacity={p}>
      {/* riser pipe down into the water */}
      <rect x={pipeX} y={pipeTop} width={pipeW} height={pipeBottom - pipeTop} fill={METAL} stroke={INK} strokeWidth={8} />
      <rect x={pipeX + 10} y={pipeBottom - 12 - waterH} width={pipeW - 20} height={waterH} fill={WATER} />
      {/* body */}
      <rect x={bodyX} y={bodyY} width={bodyW} height={bodyH} rx={26} fill={METAL} stroke={INK} strokeWidth={O} />
      <rect x={bodyX + 30} y={bodyY + 30} width={bodyW - 60} height={bodyH - 60} rx={14} fill="#E9EEF2" stroke={INK} strokeWidth={6} />
      {/* piston */}
      <rect x={bodyX + 150} y={bodyY + 40} width={76} height={70 + lever * 60} rx={10} fill={METAL_D} stroke={INK} strokeWidth={6} />
      {/* lever */}
      <g transform={`rotate(${-16 + lever * 20} ${bodyX + 188} ${bodyY})`}>
        <rect x={bodyX + 176} y={bodyY - 150} width={24} height={160} rx={10} fill={METAL_D} stroke={INK} strokeWidth={6} />
        <rect x={bodyX + 60} y={bodyY - 176} width={300} height={40} rx={20} fill={METAL} stroke={INK} strokeWidth={6} />
      </g>
      {/* spout pouring to the right */}
      <path
        d={`M ${bodyX + bodyW - 10} ${bodyY + 120} L ${bodyX + bodyW + 110} ${bodyY + 120} L ${bodyX + bodyW + 110} ${bodyY + 160} L ${bodyX + bodyW - 10} ${bodyY + 160} Z`}
        fill={METAL}
        stroke={INK}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      {waterInPipe > 0.5 ? (
        <path
          d={`M ${bodyX + bodyW + 104} ${bodyY + 162} q 12 40 2 90`}
          stroke={WATER}
          strokeWidth={18}
          fill="none"
          strokeLinecap="round"
        />
      ) : null}
      {/* base plate on the ground line */}
      <rect x={bodyX - 50} y={544} width={bodyW + 100} height={30} rx={8} fill={METAL_D} stroke={INK} strokeWidth={8} />
    </g>
  );
};

const Bucket: React.FC<{ y: number; ropeTop: number; o: number }> = ({ y, ropeTop, o }) => (
  <g opacity={o}>
    <line x1={960} y1={ropeTop} x2={960} y2={y} stroke={INK} strokeWidth={5} />
    <path d={`M 918 ${y} L 1002 ${y} L 990 ${y + 62} L 930 ${y + 62} Z`} fill="#C9D2D8" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <line x1={918} y1={y + 16} x2={1002} y2={y + 16} stroke={INK} strokeWidth={5} />
  </g>
);

const Label: React.FC<{ text: string; x: number; y: number; size?: number; p: number; accent?: string }> = ({
  text,
  x,
  y,
  size = 96,
  p,
  accent,
}) => {
  if (p <= 0) return null;
  const s = 0.86 + 0.14 * p;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.min(1, p * 1.4)}>
      <text
        x={0}
        y={0}
        textAnchor="middle"
        fontFamily="Cairo, sans-serif"
        fontWeight={900}
        fontSize={size}
        fill={accent || "#FFFFFF"}
        stroke={INK}
        strokeWidth={16}
        strokeLinejoin="round"
        paintOrder="stroke"
        style={{ filter: "drop-shadow(6px 8px 0 rgba(0,0,0,0.35))" }}
      >
        {text}
      </text>
    </g>
  );
};

const Arrow: React.FC<{ x: number; y1: number; y2: number; p: number }> = ({ x, y1, y2, p }) => {
  const len = (y2 - y1) * p;
  if (p <= 0) return null;
  return (
    <g stroke={RED} strokeWidth={10} strokeLinecap="round" fill="none">
      <line x1={x} y1={y2} x2={x} y2={y2 - len + 26} />
      <path d={`M ${x - 22} ${y2 - len + 30} L ${x} ${y2 - len} L ${x + 22} ${y2 - len + 30}`} fill={RED} stroke={RED} />
    </g>
  );
};

const RedX: React.FC<{ x: number; y: number; p: number; r?: number }> = ({ x, y, p, r = 44 }) => {
  if (p <= 0) return null;
  const k = Math.min(1, p * 1.6);
  return (
    <g opacity={k} transform={`translate(${x} ${y}) scale(${0.7 + 0.3 * k})`}>
      <circle r={r} fill="#FFFFFF" stroke={INK} strokeWidth={8} />
      <line x1={-r * 0.45} y1={-r * 0.45} x2={r * 0.45} y2={r * 0.45} stroke={RED} strokeWidth={12} strokeLinecap="round" />
      <line x1={r * 0.45} y1={-r * 0.45} x2={-r * 0.45} y2={r * 0.45} stroke={RED} strokeWidth={12} strokeLinecap="round" />
    </g>
  );
};

export type FlatPumpProps = { title?: string };

export const FlatPump: React.FC<FlatPumpProps> = () => {
  ensureFonts();
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;

  const skyP = useP(0, 0.6);
  const skylineP = useP(0.7, 1.8);
  const groundP = useP(1.2, 2.3);
  const shaftP = useP(2.0, 2.8);
  const waterP = useP(2.4, 3.2);
  const pumpP = useP(3.0, 3.8);
  const label1 = useP(3.3, 4.0);
  const bucketIn = useP(4.2, 4.7);
  const bucketDrop = useP(4.6, 6.4, false);
  const leverP = useP(6.2, 8.2, false);
  const pipeWater = useP(6.8, 8.6, false);
  const label2 = useP(8.1, 8.8);
  const arrowP = useP(8.3, 9.0);
  const xP = useP(8.9, 9.4);
  const label3 = useP(9.0, 9.6);

  const bucketY = 610 + bucketDrop * 240;

  return (
    <AbsoluteFill style={{ background: SKY }}>
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        <defs>
          <clipPath id="groundClip">
            <rect x={0} y={560} width={1920} height={1080 - 560} />
          </clipPath>
        </defs>

        {/* sky */}
        <rect x={0} y={0} width={1920} height={560} fill={SKY} opacity={skyP} />
        <g opacity={skyP}>
          <Sun x={250} y={190} r={78} />
          <Cloud x={560} y={110} s={1.05} />
          <Cloud x={1380} y={150} s={0.8} o={0.95} />
          <Birds />
        </g>

        <Skyline p={skylineP} />
        <Ground p={groundP} shaftP={shaftP} waterP={waterP} />
        <Pump p={pumpP} lever={leverP} waterInPipe={pipeWater} />
        <Bucket y={bucketY} ropeTop={570} o={bucketIn} />
        <Arrow x={1030} y1={860} y2={640} p={arrowP} />

        <Label text="الطلمبة اليدوية" x={420} y={210} p={label1} size={92} />
        <Label text="المية بتطلع لفوق" x={1480} y={230} p={label2} size={88} />
        <Label text="من غير كهربا" x={470} y={820} p={label3} size={84} accent="#FFFFFF" />
        <RedX x={760} y={806} p={xP} r={40} />
      </svg>
    </AbsoluteFill>
  );
};
