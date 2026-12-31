import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

/* Flat 2D vector infographic kit: flat fills, one colour per object, one black
   outline weight, no gradients, no shading. Everything is a diagram. */

export const INK = "#111111";
export const SKY = "#BFE6F7";
export const SUN = "#FFD34E";
export const SOIL1 = "#C08A52";
export const SOIL2 = "#A9743F";
export const SOIL3 = "#8A5C31";
export const WATER = "#3FA9DC";
export const WATER_D = "#2E8FBE";
export const METAL = "#B7C2CA";
export const METAL_D = "#8C979F";
export const RED = "#E8392B";
export const GREEN = "#5FA84B";
export const PALE = "#EAF0F4";
export const O = 10;

export const GY = 470;        // ground line
export const WATERY = 860;    // water table, same level in every scene
export const SH = { x: 680, w: 300, bottom: 970 };
export const BD = { x: 1030, y: 170, w: 230, h: 300 };
export const PIPE = { x: 830, w: 56, top: 380 };
export const PAIL = { x: 1350, y: 400, w: 120, h: 70 };

/* seconds inside the scene, from its own start; beats are fractions of its length */
export const useScene = (t0: number, dur: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps - t0;
  const P = (a: number, b: number, ease = true) =>
    interpolate(lt, [a * dur, b * dur], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: ease ? (x: number) => 1 - Math.pow(1 - x, 3) : undefined,
    });
  const at = (a: number) => lt >= a * dur;
  return { lt, P, at };
};

/* Hard gate: a label may never sit within 60 px of a frame edge, nor over the
   sun, the cloud or the pump body. It throws, so the render refuses to finish. */
export const checkLabel = (text: string, x: number, y: number, size: number) => {
  const w = text.length * size * 0.52;
  const left = x - w / 2, right = x + w / 2, top = y - size * 0.8, bottom = y + size * 0.3;
  const fail = (why: string) => {
    throw new Error(`LABEL GATE "${text}" ${why} [${Math.round(left)},${Math.round(top)} - ${Math.round(right)},${Math.round(bottom)}]`);
  };
  if (left < 60 || right > 1860 || top < 60 || bottom > 1020) fail("is within 60px of a frame edge");
  const hit = (r: number[]) => !(right < r[0] || left > r[2] || bottom < r[1] || top > r[3]);
  if (hit([1640, 0, 1920, 220])) fail("covers the sun");
  if (hit([150, 60, 430, 200])) fail("covers the cloud");
  if (hit([BD.x - 40, BD.y - 130, BD.x + BD.w + 170, GY + 10])) fail("covers the pump body");
};

export const Label: React.FC<{ text: string; x: number; y: number; p: number; size?: number; fill?: string }> = ({
  text, x, y, p, size = 62, fill = "#FFFFFF",
}) => {
  if (p <= 0) return null;
  checkLabel(text, x, y, size);
  return (
    <g opacity={Math.min(1, p * 1.5)} transform={`translate(${x} ${y}) scale(${0.9 + 0.1 * p})`}>
      <text textAnchor="middle" x={6} y={8} fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={size}
        fill="#000000" opacity={0.3} stroke="#000000" strokeWidth={13} strokeLinejoin="round" paintOrder="stroke">{text}</text>
      <text textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={size} fill={fill}
        stroke={INK} strokeWidth={13} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  );
};

export const Leader: React.FC<{ x1: number; y1: number; x2: number; y2: number; p: number }> = ({ x1, y1, x2, y2, p }) => {
  if (p <= 0) return null;
  return <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke={INK} strokeWidth={7} strokeLinecap="round" opacity={0.9} />;
};

export const Sky: React.FC<{ p: number }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const spin = (frame / fps) * 6;
  return (
    <g opacity={p}>
      <rect x={0} y={0} width={1920} height={GY} fill={SKY} />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = ((i * 45 + spin) * Math.PI) / 180;
        return <line key={i} x1={1780 + Math.cos(a) * 96} y1={132 + Math.sin(a) * 96}
          x2={1780 + Math.cos(a) * 128} y2={132 + Math.sin(a) * 128} stroke={SUN} strokeWidth={14} strokeLinecap="round" />;
      })}
      <circle cx={1780} cy={132} r={72} fill={SUN} stroke={INK} strokeWidth={O} />
      <g transform="translate(200 110)">
        <path d="M 0 34 A 32 32 0 0 1 36 8 A 40 40 0 0 1 110 0 A 36 36 0 0 1 158 24 A 28 28 0 0 1 158 66 L 18 66 A 24 24 0 0 1 0 34 Z"
          fill="#FFFFFF" stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      </g>
    </g>
  );
};

export const Soil: React.FC<{ p: number; shaftP?: number; waterP?: number; waterY?: number; shaftBottom?: number; soilOnly?: boolean }> = ({
  p, shaftP = 1, waterP = 1, waterY = WATERY, shaftBottom = SH.bottom, soilOnly = false,
}) => {
  const bands = [
    { y: GY, h: 120, f: SOIL1 },
    { y: GY + 120, h: 150, f: SOIL2 },
    { y: GY + 270, h: 120, f: SOIL1 },
    { y: GY + 390, h: 220, f: SOIL3 },
  ];
  const shH = (shaftBottom - GY) * shaftP;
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
        {Array.from({ length: 20 }).map((_, i) => (
          <rect key={i} x={40 + ((i * 89) % 1840)} y={GY + 40 + ((i * 113) % 420)} width={30} height={18} rx={5} fill={SOIL3} opacity={0.55 * p} />
        ))}
        <rect x={0} y={waterY} width={1920} height={(1080 - waterY) * waterP} fill={WATER} />
        <line x1={0} y1={waterY} x2={1920} y2={waterY} stroke={INK} strokeWidth={8} opacity={waterP} />
        {soilOnly ? null : (
          <g>
            <rect x={SH.x} y={GY} width={SH.w} height={shH} fill="#5C3D22" stroke={INK} strokeWidth={O} />
            <rect x={SH.x + 20} y={GY} width={SH.w - 40} height={Math.max(0, shH)} fill="#3F2A15" />
            <rect x={SH.x + 20} y={waterY} width={SH.w - 40} height={Math.max(0, (shaftBottom - waterY) * waterP)} fill={WATER_D} />
          </g>
        )}
      </g>
      <line x1={0} y1={GY} x2={1920} y2={GY} stroke={INK} strokeWidth={O} />
    </g>
  );
};

export const Pump: React.FC<{
  p: number; lever?: number; pistonY?: number; pipeFill?: number; pipeBottom?: number;
  bodyFill?: string; spoutWater?: number; valveTop?: number; valveBottom?: number; bodyO?: number;
}> = ({ p, lever = 0, pistonY = BD.y + 110, pipeFill = 0.25, pipeBottom = 930, bodyFill = PALE, spoutWater = 0, valveTop = 0, valveBottom = 0, bodyO = 1 }) => {
  if (p <= 0) return null;
  const fillTop = pipeBottom - 12 - (pipeBottom - PIPE.top - 40) * pipeFill;
  const rodTop = BD.y - 26;
  return (
    <g opacity={p}>
      {/* horizontal pipe from the pump into the well mouth, then down the shaft */}
      <rect x={PIPE.x} y={PIPE.top} width={BD.x - PIPE.x + 6} height={PIPE.w} fill={METAL_D} stroke={INK} strokeWidth={8} />
      <rect x={PIPE.x} y={PIPE.top} width={PIPE.w} height={pipeBottom - PIPE.top} fill={METAL_D} stroke={INK} strokeWidth={8} />
      <rect x={PIPE.x + 9} y={fillTop} width={PIPE.w - 18} height={Math.max(0, pipeBottom - 8 - fillTop)} fill={WATER} />
      {/* pad */}
      <rect x={BD.x - 30} y={GY - 26} width={BD.w + 60} height={30} rx={6} fill={METAL_D} stroke={INK} strokeWidth={8} />
      {/* body */}
      <rect x={BD.x} y={BD.y} width={BD.w} height={BD.h} rx={26} fill={METAL} stroke={INK} strokeWidth={O} />
      <rect x={BD.x + 26} y={BD.y + 26} width={BD.w - 52} height={BD.h - 52} rx={12} fill={bodyFill} stroke={INK} strokeWidth={6} opacity={bodyO} />
      {/* bottom one-way valve */}
      <rect x={BD.x + 70} y={BD.y + BD.h - 54} width={90} height={16} rx={6} fill={METAL_D} stroke={INK} strokeWidth={6} opacity={valveBottom} />
      {/* piston plate with its own valve */}
      <rect x={BD.x + 30} y={pistonY} width={BD.w - 60} height={32} rx={8} fill={METAL_D} stroke={INK} strokeWidth={7} />
      <rect x={BD.x + 88} y={pistonY - 4} width={54} height={12} rx={5} fill={PALE} stroke={INK} strokeWidth={5} opacity={valveTop} />
      <rect x={BD.x + BD.w / 2 - 13} y={rodTop} width={26} height={Math.max(0, pistonY - rodTop)} fill={METAL_D} stroke={INK} strokeWidth={6} />
      {/* fulcrum + lever */}
      <path d={`M ${BD.x + 26} ${BD.y} L ${BD.x + 66} ${BD.y - 92} L ${BD.x + 106} ${BD.y} Z`} fill={METAL_D} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <g transform={`rotate(${-13 + lever * 21} ${BD.x + 66} ${BD.y - 92})`}>
        <rect x={BD.x + 52} y={BD.y - 108} width={320} height={30} rx={15} fill={METAL} stroke={INK} strokeWidth={7} />
      </g>
      {/* spout */}
      <path d={`M ${BD.x + BD.w - 4} ${BD.y + 150} L ${BD.x + BD.w + 150} ${BD.y + 150} L ${BD.x + BD.w + 150} ${BD.y + 196} L ${BD.x + BD.w - 4} ${BD.y + 196} Z`}
        fill={METAL} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      {spoutWater > 0 ? (
        <path d={`M ${BD.x + BD.w + 142} ${BD.y + 200} q 8 ${20 + 24 * spoutWater} 0 ${56 + 20 * spoutWater}`}
          stroke={WATER} strokeWidth={20} fill="none" strokeLinecap="round" opacity={Math.min(1, spoutWater)} />
      ) : null}
    </g>
  );
};

export const Pail: React.FC<{ p: number; fill?: number }> = ({ p, fill = 0 }) => {
  if (p <= 0) return null;
  const h = PAIL.h;
  return (
    <g opacity={p}>
      <path d={`M ${PAIL.x} ${PAIL.y} L ${PAIL.x + PAIL.w} ${PAIL.y} L ${PAIL.x + PAIL.w - 14} ${PAIL.y + h} L ${PAIL.x + 14} ${PAIL.y + h} Z`}
        fill="#C9D2D8" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M ${PAIL.x + 4} ${PAIL.y + h - h * 0.12 - (h - 20) * fill} L ${PAIL.x + PAIL.w - 4} ${PAIL.y + h - h * 0.12 - (h - 20) * fill} L ${PAIL.x + PAIL.w - 12} ${PAIL.y + h - 8} L ${PAIL.x + 12} ${PAIL.y + h - 8} Z`} fill={WATER} opacity={fill > 0.02 ? 1 : 0} />
      <line x1={PAIL.x} y1={PAIL.y + 14} x2={PAIL.x + PAIL.w} y2={PAIL.y + 14} stroke={INK} strokeWidth={6} />
    </g>
  );
};

export const Arrow: React.FC<{ x: number; y1: number; y2: number; p: number; w?: number; color?: string }> = ({ x, y1, y2, p, w = 14, color = RED }) => {
  if (p <= 0) return null;
  const len = Math.abs(y2 - y1) * p;
  const dir = y2 >= y1 ? 1 : -1;
  const tip = y1 + dir * len;
  return (
    <g opacity={Math.min(1, p * 1.4)}>
      <line x1={x} y1={tip - dir * (len - 28)} x2={x} y2={tip} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M ${x - 26} ${tip - dir * 32} L ${x} ${tip} L ${x + 26} ${tip - dir * 32}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

export const Bolt: React.FC<{ p: number; x: number; y: number }> = ({ p, x, y }) => {
  if (p <= 0) return null;
  return (
    <g opacity={p} transform={`translate(${x} ${y})`}>
      <circle r={48} cx={0} cy={0} fill="#FFFFFF" stroke={INK} strokeWidth={8} />
      <path d="M 10 -34 L -16 4 L 0 4 L -8 34 L 20 -8 L 2 -8 Z" fill={SUN} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <line x1={-36} y1={-36} x2={36} y2={36} stroke={RED} strokeWidth={13} strokeLinecap="round" />
    </g>
  );
};

export const Cross: React.FC<{ p: number; x: number; y: number; r?: number }> = ({ p, x, y, r = 34 }) => {
  if (p <= 0) return null;
  return (
    <g opacity={p} transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#FFFFFF" stroke={INK} strokeWidth={7} />
      <line x1={-r * 0.5} y1={-r * 0.5} x2={r * 0.5} y2={r * 0.5} stroke={RED} strokeWidth={11} strokeLinecap="round" />
      <line x1={r * 0.5} y1={-r * 0.5} x2={-r * 0.5} y2={r * 0.5} stroke={RED} strokeWidth={11} strokeLinecap="round" />
    </g>
  );
};

export const Tick: React.FC<{ p: number; x: number; y: number; r?: number }> = ({ p, x, y, r = 30 }) => {
  if (p <= 0) return null;
  return (
    <g opacity={p} transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#FFFFFF" stroke={INK} strokeWidth={7} />
      <path d={`M ${-r * 0.42} 0 L ${-r * 0.1} ${r * 0.34} L ${r * 0.45} ${-r * 0.36}`} fill="none" stroke={GREEN} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};
