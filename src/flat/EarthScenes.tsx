import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, O, RED, GREEN, PALE, WATER_D } from "./kit";
import { Char } from "./Char";
import { ensureFonts } from "../fonts";
import { EARTH_DURS, EARTH_AUDIO } from "./earth-timing";

/* Episode 4: ماذا لو الأرض وقفت عن الدوران؟
   Eight scenes to the eight paragraphs. Same flat infographic language as
   episode 1: one colour per object, one black outline, the character beside the
   diagram pointing at the thing the label is about. Every number on screen is a
   number the narration says. */

const BG = "#DCEFF7";
const SAND = "#F3E2C7";
const FLOOR = 902;
const AIR = 40;
const GOLD = "#F2C14E";
const BLUE = "#4FA3D1";

const useSceneLocal = (t0: number, dur: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps - t0;
  const P = (a: number, b: number) =>
    interpolate(lt, [a * dur, b * dur], [0, 1], {
      extrapolateLeft: "clamp", extrapolateRight: "clamp",
      easing: (x: number) => 1 - Math.pow(1 - x, 3),
    });
  return { lt, P };
};

/* the same gate as episode 1: ink box, 60 px off every edge, clear air above
   the floor line. A label that is merely low still fails. */
const checkLabel = (text: string, x: number, y: number, size: number) => {
  const w = text.length * size * 0.52;
  const left = x - w / 2 - 8, right = x + w / 2 + 8;
  const top = y - size * 1.0, bottom = y + size * 1.62;
  const box = `[${Math.round(left)},${Math.round(top)} - ${Math.round(right)},${Math.round(bottom)}]`;
  if (left < 60 || right > 1860 || top < 60 || bottom > 1020) {
    throw new Error(`LABEL GATE "${text}" is within 60px of a frame edge ${box}`);
  }
  if (bottom > FLOOR - AIR) {
    throw new Error(`LABEL GATE "${text}" needs ${AIR}px of air above the floor line: ink bottom ${Math.round(bottom)}, floor ${FLOOR} ${box}`);
  }
};

const VLabel: React.FC<{ text: string; x: number; y: number; p: number; size?: number; fill?: string }> = ({
  text, x, y, p, size = 60, fill = "#FFFFFF",
}) => {
  if (p <= 0) return null;
  checkLabel(text, x, y, size);
  return (
    <g opacity={Math.min(1, p * 1.5)} transform={`translate(${x} ${y}) scale(${0.9 + 0.1 * p})`}>
      <text textAnchor="middle" x={6} y={8} fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={size}
        fill="#000000" opacity={0.28} stroke="#000000" strokeWidth={13} strokeLinejoin="round" paintOrder="stroke">{text}</text>
      <text textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={size} fill={fill}
        stroke={INK} strokeWidth={13} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  );
};

const Ground: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1920} height={1080} fill={BG} />
    <rect x={0} y={FLOOR} width={1920} height={1080 - FLOOR} fill={SAND} />
    <line x1={0} y1={FLOOR} x2={1920} y2={FLOOR} stroke={INK} strokeWidth={O} />
  </g>
);

const Panel: React.FC<{ x: number; y: number; w: number; h: number; p: number }> = ({ x, y, w, h, p }) => (
  <rect x={x} y={y} width={w} height={h} rx={26} fill="#EAF4FA" stroke={INK} strokeWidth={O} opacity={p} />
);


/* the planet, flat: blue disc, a few green shapes, optional spin and tilt */
const Earth: React.FC<{ cx: number; cy: number; r: number; spin?: number; p?: number }> = ({ cx, cy, r, spin = 0, p = 1 }) => (
  <g opacity={p}>
    <circle cx={cx} cy={cy} r={r} fill={WATER_D} stroke={INK} strokeWidth={O} />
    <g transform={`rotate(${spin} ${cx} ${cy})`}>
      <path d={`M ${cx - r * 0.62} ${cy - r * 0.30} q ${r * 0.30} ${-r * 0.34} ${r * 0.62} ${-r * 0.02} q ${r * 0.10} ${r * 0.26} ${-r * 0.20} ${r * 0.34} q ${-r * 0.42} ${r * 0.10} ${-r * 0.42} ${-r * 0.32} Z`} fill={GREEN} stroke={INK} strokeWidth={7} />
      <path d={`M ${cx + r * 0.10} ${cy + r * 0.16} q ${r * 0.30} ${-r * 0.16} ${r * 0.46} ${r * 0.10} q ${r * 0.04} ${r * 0.30} ${-r * 0.24} ${r * 0.36} q ${-r * 0.34} ${-r * 0.04} ${-r * 0.22} ${-r * 0.46} Z`} fill={GREEN} stroke={INK} strokeWidth={7} />
    </g>
  </g>
);

/* 1: it is spinning, at 1600 km/h at the equator */
export const E1: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const frame = useCurrentFrame();
  return (
    <g>
      <Ground />
      <Earth cx={1270} cy={560} r={230} spin={(frame / 30) * 24} p={P(0, 0.16)} />
      <g opacity={P(0.2, 0.4)}>
        <path d="M 1520 470 q 90 -60 150 -10" fill="none" stroke={INK} strokeWidth={14} strokeLinecap="round" />
        <path d="M 1660 452 l 20 8 l -18 14" fill="none" stroke={INK} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <VLabel text="1600 كم/س" x={1270} y={200} p={P(0.18, 0.34)} size={70} />
      <VLabel text="وإحنا مش حاسين" x={1270} y={320} p={P(0.45, 0.62)} size={54} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 2: a sudden stop throws everything off */
export const E2: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const frame = useCurrentFrame();
  return (
    <g>
      <Ground />
      <Earth cx={1170} cy={600} r={200} spin={0} p={P(0, 0.14)} />
      {Array.from({ length: 7 }).map((_, i) => {
        const a = (-70 + i * 24) * (Math.PI / 180);
        const t = P(0.2 + i * 0.05, 0.7 + i * 0.04);
        const x0 = 1170 + Math.cos(a) * 210, y0 = 600 + Math.sin(a) * 210;
        const x1 = 1170 + Math.cos(a) * (210 + 230 * t), y1 = 600 + Math.sin(a) * (210 + 230 * t);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={RED} strokeWidth={12} strokeLinecap="round" opacity={t > 0 ? 1 : 0} />;
      })}
      <VLabel text="وقفة فجأة" x={1400} y={200} p={P(0.12, 0.3)} size={66} />
      <VLabel text="كل حاجة تطير" x={1400} y={320} p={P(0.45, 0.64)} size={56} fill="#FFD9D4" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 3: a day that lasts a year */
export const E3: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <g opacity={P(0, 0.16)}>
        <circle cx={980} cy={430} r={90} fill={GOLD} stroke={INK} strokeWidth={O} />
        <ellipse cx={1270} cy={560} rx={330} ry={150} fill="none" stroke={INK} strokeWidth={8} strokeDasharray="18 16" />
      </g>
      <Earth cx={1500} cy={560} r={120} spin={0} p={P(0.2, 0.4)} />
      <g opacity={P(0.3, 0.5)}>
        <path d="M 1500 440 A 120 120 0 0 0 1500 680" fill="#1B3A5C" opacity={0.55} />
        <line x1={1500} y1={440} x2={1500} y2={680} stroke={INK} strokeWidth={8} />
      </g>
      <VLabel text="يوم = سنة" x={1270} y={200} p={P(0.1, 0.28)} size={70} />
      <VLabel text="6 شهور نهار و6 ليل" x={1270} y={320} p={P(0.5, 0.68)} size={52} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 4: the oceans go to the poles */
export const E4: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Earth cx={1270} cy={560} r={220} spin={0} p={P(0, 0.16)} />
      <g opacity={P(0.25, 0.55)}>
        <path d="M 1080 430 A 220 220 0 0 1 1460 430 q -190 40 -380 0 Z" fill={WATER_D} stroke={INK} strokeWidth={8} opacity={0.95} />
        <path d="M 1080 690 A 220 220 0 0 0 1460 690 q -190 -40 -380 0 Z" fill={WATER_D} stroke={INK} strokeWidth={8} opacity={0.95} />
      </g>
      <VLabel text="مية عند القطبين" x={1270} y={190} p={P(0.15, 0.34)} size={60} />
      <VLabel text="والبحر ينزل 8 كم" x={1270} y={310} p={P(0.55, 0.74)} size={54} fill="#D8ECF7" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 5: weather without the spin */
export const E5: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const frame = useCurrentFrame();
  const wob = Math.sin(frame / 7) * 10;
  return (
    <g>
      <Ground />
      <g opacity={P(0.05, 0.22)}>
        <circle cx={1520} cy={420} r={92} fill={GOLD} stroke={INK} strokeWidth={O} />
      </g>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M ${900 + i * 60} ${520 + i * 90 + wob} q 120 -40 240 0 q 120 40 240 0`} fill="none"
          stroke={i === 0 ? RED : INK} strokeWidth={12} strokeLinecap="round" opacity={P(0.15 + i * 0.12, 0.4 + i * 0.12)} />
      ))}
      <VLabel text="الطقس بيتلخبط" x={1270} y={200} p={P(0.1, 0.28)} size={62} />
      <VLabel text="سخونة فوق 100" x={1270} y={320} p={P(0.55, 0.74)} size={54} fill="#FFD9D4" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 6: the magnetic shield */
export const E6: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Earth cx={1270} cy={560} r={170} spin={0} p={P(0, 0.16)} />
      <g opacity={P(0.2, 0.5)}>
        {[0, 1, 2, 3].map((i) => (
          <ellipse key={i} cx={1270} cy={560} rx={250 + i * 46} ry={330 + i * 40} fill="none"
            stroke={i % 2 ? BLUE : GREEN} strokeWidth={9} opacity={0.75 - i * 0.12} />
        ))}
      </g>
      <VLabel text="المجال المغناطيسي" x={1270} y={190} p={P(0.15, 0.34)} size={58} />
      <VLabel text="بيحمينا من الإشعاع" x={1270} y={310} p={P(0.55, 0.74)} size={52} fill="#D8ECF7" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 7: and it is not going to happen */
export const E7: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const frame = useCurrentFrame();
  return (
    <g>
      <Ground />
      <Earth cx={1270} cy={560} r={200} spin={(frame / 30) * 30} p={P(0, 0.18)} />
      <g opacity={P(0.3, 0.5)}>
        <circle cx={1560} cy={380} r={66} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <path d="M 1530 380 L 1552 404 L 1594 350" fill="none" stroke={GREEN} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <VLabel text="مفيش قوة توقّفها" x={1270} y={200} p={P(0.15, 0.34)} size={62} />
      <VLabel text="بتلف من يوم ما اتكوّنت" x={1270} y={320} p={P(0.5, 0.7)} size={50} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 8: the machine we live on */
export const E8: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const frame = useCurrentFrame();
  const rot = (frame / 30) * 40;
  return (
    <g>
      <Ground />
      <g opacity={P(0.05, 0.25)}>
        <circle cx={1270} cy={560} r={150} fill={PALE} stroke={INK} strokeWidth={O} />
        <g transform={`rotate(${rot} 1270 560)`}>
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * 45) * (Math.PI / 180);
            return <rect key={i} x={1262} y={560 - 150} width={16} height={44} rx={6} fill={INK}
              transform={`rotate(${i * 45} 1270 560)`} />;
          })}
        </g>
        <circle cx={1270} cy={560} r={46} fill={GOLD} stroke={INK} strokeWidth={10} />
      </g>
      <VLabel text="إحنا عايشين على مكينة" x={1270} y={200} p={P(0.12, 0.32)} size={58} />
      <VLabel text="وبناخدها كده وخلاص" x={1270} y={320} p={P(0.55, 0.74)} size={54} fill="#FFF3B0" />
      <Char pose="down" cx={310} />
    </g>
  );
};

const DURS = EARTH_DURS;
export const SEG: [number, number][] = [];
{
  let acc = 0;
  for (const d of DURS) { SEG.push([acc, d]); acc += d; }
}
export const EARTH_TOTAL = DURS.reduce((a, b) => a + b, 0);

const Scenes = [E1, E2, E3, E4, E5, E6, E7, E8];

export const EarthFull: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {EARTH_AUDIO ? <Audio src={staticFile(EARTH_AUDIO)} /> : null}
      <svg width="100%" height="100%" viewBox="0 0 1920 1080">
        {Scenes.map((S, i) => {
          const [t0, dur] = SEG[i];
          if (lt < t0 || lt >= t0 + dur) return null;
          return <S key={i} t0={t0} dur={dur} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
