import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ensureFonts } from "../fonts";

/* Flat 2D vector infographic: flat fills, one colour per object, one black
   outline weight, no gradients or shading. Every scene is a diagram. */

const INK = "#111111";
const SKY = "#BFE6F7";
const SUN = "#FFD34E";
const SOIL1 = "#C08A52";
const SOIL2 = "#A9743F";
const SOIL3 = "#8A5C31";
const WATER = "#3FA9DC";
const WATER_D = "#2E8FBE";
const METAL = "#B7C2CA";
const METAL_D = "#8C979F";
const RED = "#E8392B";
const PALE = "#EAF0F4";
const O = 10;

const GY = 470;
const WATERY = 860;
const SH = { x: 780, w: 280, bottom: 950 };
const BD = { x: 800, y: 200, w: 220, h: 270 };
const PP = { x: 892, w: 56, bottom: 900 };

const useP = (from: number, to: number, ease = true) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(frame, [from * fps, to * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease ? (x: number) => 1 - Math.pow(1 - x, 3) : undefined,
  });
};

const Label: React.FC<{ text: string; x: number; y: number; p: number; size?: number }> = ({ text, x, y, p, size = 66 }) => {
  if (p <= 0) return null;
  return (
    <g opacity={Math.min(1, p * 1.5)} transform={`translate(${x} ${y}) scale(${0.88 + 0.12 * p})`}>
      <text textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={size} fill="#FFFFFF"
        stroke={INK} strokeWidth={14} strokeLinejoin="round" paintOrder="stroke"
        style={{ filter: "drop-shadow(5px 7px 0 rgba(0,0,0,0.32))" }}>{text}</text>
    </g>
  );
};

const Leader: React.FC<{ x1: number; y1: number; x2: number; y2: number; p: number }> = ({ x1, y1, x2, y2, p }) => {
  if (p <= 0) return null;
  return <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke={INK} strokeWidth={7} strokeLinecap="round" opacity={0.9} />;
};

const Sky: React.FC<{ p: number }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const spin = (frame / fps) * 8;
  return (
    <g opacity={p}>
      <rect x={0} y={0} width={1920} height={GY} fill={SKY} />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = ((i * 45 + spin) * Math.PI) / 180;
        return <line key={i} x1={1780 + Math.cos(a) * 96} y1={132 + Math.sin(a) * 96}
          x2={1780 + Math.cos(a) * 128} y2={132 + Math.sin(a) * 128} stroke={SUN} strokeWidth={14} strokeLinecap="round" />;
      })}
      <circle cx={1780} cy={132} r={72} fill={SUN} stroke={INK} strokeWidth={O} />
      <g transform="translate(220 120)">
        <path d="M 0 34 A 32 32 0 0 1 36 8 A 40 40 0 0 1 110 0 A 36 36 0 0 1 158 24 A 28 28 0 0 1 158 66 L 18 66 A 24 24 0 0 1 0 34 Z"
          fill="#FFFFFF" stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      </g>
    </g>
  );
};

const Soil: React.FC<{ p: number; shaftP: number; waterP: number }> = ({ p, shaftP, waterP }) => {
  const bands = [
    { y: GY, h: 120, f: SOIL1 },
    { y: GY + 120, h: 150, f: SOIL2 },
    { y: GY + 270, h: 120, f: SOIL1 },
    { y: GY + 390, h: 220, f: SOIL3 },
  ];
  const shH = (SH.bottom - GY) * shaftP;
  return (
    <g>
      <defs><clipPath id="cut"><rect x={0} y={GY} width={1920} height={1080 - GY} /></clipPath></defs>
      <g clipPath="url(#cut)">
        {bands.map((b, i) => (
          <g key={i}>
            <rect x={0} y={b.y} width={1920} height={b.h * p} fill={b.f} />
            <line x1={0} y1={b.y + b.h * p} x2={1920} y2={b.y + b.h * p} stroke={INK} strokeWidth={5} opacity={0.45} />
          </g>
        ))}
        {Array.from({ length: 22 }).map((_, i) => (
          <rect key={i} x={40 + ((i * 89) % 1840)} y={GY + 40 + ((i * 113) % 400)} width={30} height={18} rx={5} fill={SOIL3} opacity={0.55 * p} />
        ))}
        <rect x={0} y={WATERY} width={1920} height={(1080 - WATERY) * waterP} fill={WATER} />
        <line x1={0} y1={WATERY} x2={1920} y2={WATERY} stroke={INK} strokeWidth={8} opacity={waterP} />
        <rect x={SH.x} y={GY} width={SH.w} height={shH} fill="#5C3D22" stroke={INK} strokeWidth={O} />
        <rect x={SH.x + 20} y={GY} width={SH.w - 40} height={Math.max(0, shH)} fill="#3F2A15" />
        <rect x={SH.x + 20} y={WATERY} width={SH.w - 40} height={Math.max(0, (SH.bottom - WATERY) * waterP)} fill={WATER_D} />
      </g>
      <line x1={0} y1={GY} x2={1920} y2={GY} stroke={INK} strokeWidth={O} />
    </g>
  );
};

const Pump: React.FC<{ p: number; lever: number; pistonY: number; pipeFill: number }> = ({ p, lever, pistonY, pipeFill }) => {
  if (p <= 0) return null;
  const fillH = (PP.bottom - GY - 20) * pipeFill;
  return (
    <g opacity={p}>
      <rect x={PP.x} y={GY} width={PP.w} height={PP.bottom - GY} fill={METAL_D} stroke={INK} strokeWidth={8} />
      <rect x={PP.x + 9} y={PP.bottom - 6 - fillH} width={PP.w - 18} height={fillH} fill={WATER} />
      <rect x={BD.x - 40} y={GY - 26} width={BD.w + 80} height={30} rx={6} fill={METAL_D} stroke={INK} strokeWidth={8} />
      <rect x={BD.x} y={BD.y} width={BD.w} height={BD.h} rx={26} fill={METAL} stroke={INK} strokeWidth={O} />
      <rect x={BD.x + 26} y={BD.y + 26} width={BD.w - 52} height={BD.h - 52} rx={12} fill={PALE} stroke={INK} strokeWidth={6} />
      <rect x={BD.x + 34} y={pistonY} width={BD.w - 68} height={34} rx={8} fill={METAL_D} stroke={INK} strokeWidth={7} />
      <rect x={BD.x + BD.w / 2 - 13} y={BD.y - 30} width={26} height={Math.max(0, pistonY - BD.y + 30)} fill={METAL_D} stroke={INK} strokeWidth={6} />
      <path d={`M ${BD.x + 34} ${BD.y} L ${BD.x + 74} ${BD.y - 96} L ${BD.x + 114} ${BD.y} Z`} fill={METAL_D} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <g transform={`rotate(${-14 + lever * 22} ${BD.x + 74} ${BD.y - 96})`}>
        <rect x={BD.x + 60} y={BD.y - 112} width={340} height={32} rx={16} fill={METAL} stroke={INK} strokeWidth={7} />
      </g>
      <path d={`M ${BD.x + BD.w - 4} ${BD.y + 150} L ${BD.x + BD.w + 150} ${BD.y + 150} L ${BD.x + BD.w + 150} ${BD.y + 196} L ${BD.x + BD.w - 4} ${BD.y + 196} Z`}
        fill={METAL} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d="M 1120 400 L 1236 400 L 1218 468 L 1138 468 Z" fill="#C9D2D8" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <line x1={1120} y1={414} x2={1236} y2={414} stroke={INK} strokeWidth={6} />
      {fillH > 60 ? (
        <path d={`M ${BD.x + BD.w + 142} ${BD.y + 200} q 10 30 0 66`} stroke={WATER} strokeWidth={20} fill="none" strokeLinecap="round" />
      ) : null}
    </g>
  );
};

const Plug: React.FC<{ p: number; x: number; y: number }> = ({ p, x, y }) => {
  if (p <= 0) return null;
  return (
    <g opacity={p} transform={`translate(${x} ${y})`}>
      <circle r={48} cx={0} cy={0} fill="#FFFFFF" stroke={INK} strokeWidth={8} />
      <path d="M 10 -34 L -16 4 L 0 4 L -8 34 L 20 -8 L 2 -8 Z" fill={SUN} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <line x1={-36} y1={-36} x2={36} y2={36} stroke={RED} strokeWidth={13} strokeLinecap="round" />
    </g>
  );
};

const Atmo: React.FC<{ p: number }> = ({ p }) => {
  if (p <= 0) return null;
  const xs = [SH.x + 46, SH.x + 88, SH.x + SH.w - 88, SH.x + SH.w - 46];
  const y1 = 540;
  const y2 = WATERY - 14;
  const len = (y2 - y1) * p;
  return (
    <g opacity={p}>
      {xs.map((x, i) => (
        <g key={i}>
          <line x1={x} y1={y2 - len + 30} x2={x} y2={y2} stroke={RED} strokeWidth={14} strokeLinecap="round" />
          <path d={`M ${x - 26} ${y2 - 34} L ${x} ${y2} L ${x + 26} ${y2 - 34}`} fill="none" stroke={RED} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </g>
  );
};

export const Pump1: React.FC = () => {
  ensureFonts();
  const sky = useP(0, 0.6);
  const soil = useP(0.4, 1.2);
  const shaft = useP(1.0, 1.8);
  const water = useP(1.4, 2.2);
  const pump = useP(2.2, 3.0);
  const lHandle = useP(3.1, 3.7);
  const lBody = useP(3.9, 4.5);
  const lPipe = useP(4.7, 5.3);
  const lSpout = useP(5.5, 6.1);
  const plug = useP(6.6, 7.2);
  const noElec = useP(6.9, 7.6);
  return (
    <AbsoluteFill style={{ background: SKY }}>
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        <Sky p={sky} />
        <Soil p={soil} shaftP={shaft} waterP={water} />
        <Pump p={pump} lever={0} pistonY={BD.y + 96} pipeFill={0.25} />
        <Leader x1={700} y1={120} x2={BD.x + 66} y2={BD.y - 118} p={lHandle} />
        <Label text="الذراع" x={640} y={110} p={lHandle} />
        <Leader x1={1352} y1={168} x2={BD.x + BD.w + 6} y2={BD.y + 70} p={lBody} />
        <Label text="الجسم" x={1420} y={140} p={lBody} />
        <Leader x1={600} y1={726} x2={PP.x - 8} y2={700} p={lPipe} />
        <Label text="الماسورة النازلة" x={410} y={722} p={lPipe} size={58} />
        <Leader x1={1450} y1={352} x2={BD.x + BD.w + 152} y2={BD.y + 172} p={lSpout} />
        <Label text="البزبوز" x={1540} y={330} p={lSpout} />
        <Plug p={plug} x={168} y={846} />
        <Label text="من غير كهربا" x={520} y={850} p={noElec} size={70} />
      </svg>
    </AbsoluteFill>
  );
};

export const Pump4: React.FC = () => {
  ensureFonts();
  const sky = useP(0, 0.3);
  const soil = useP(0, 0.5);
  const shaft = useP(0, 0.6);
  const water = useP(0, 0.6);
  const pump = useP(0, 0.6);
  const lift = useP(0.8, 2.2, false);
  const rise = useP(1.2, 3.0, false);
  const atmo = useP(1.8, 2.8);
  const lAir = useP(2.6, 3.2);
  const lVac = useP(3.4, 4.0);
  return (
    <AbsoluteFill style={{ background: SKY }}>
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        <Sky p={sky} />
        <Soil p={soil} shaftP={shaft} waterP={water} />
        <Pump p={pump} lever={lift} pistonY={BD.y + 96 - lift * 74} pipeFill={0.22 + rise * 0.5} />
        <Atmo p={atmo} />
        <Leader x1={560} y1={700} x2={SH.x + 40} y2={760} p={lAir} />
        <Label text="الهوا بيدفع" x={390} y={694} p={lAir} size={64} />
        <Leader x1={1430} y1={492} x2={PP.x + PP.w + 8} y2={530} p={lVac} />
        <Label text="جوّه فراغ" x={1520} y={478} p={lVac} size={62} />
        <Leader x1={1400} y1={706} x2={PP.x + PP.w + 8} y2={688} p={lVac} />
        <Label text="المية بتطلع" x={1490} y={694} p={lVac} size={62} />
      </svg>
    </AbsoluteFill>
  );
};
