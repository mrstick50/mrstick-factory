import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, O, RED, GREEN, PALE, WATER_D } from "./kit";
import { Char } from "./Char";
import { ensureFonts } from "../fonts";
import { WATER_DURS, WATER_AUDIO } from "./water-timing";

/* Episode 3: 7 أيام مية بس - إيه اللي بيحصل لجسمك؟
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

/* a flat clock face showing four o'clock */
const Clock: React.FC<{ cx: number; cy: number; r: number; p: number }> = ({ cx, cy, r, p }) => {
  const hand = (ang: number, len: number, w: number) => {
    const a = (ang - 90) * (Math.PI / 180);
    return <line x1={cx} y1={cy} x2={cx + Math.cos(a) * len} y2={cy + Math.sin(a) * len}
      stroke={INK} strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <g opacity={p}>
      <circle cx={cx} cy={cy} r={r} fill={PALE} stroke={INK} strokeWidth={O} />
      {[12, 3, 6, 9].map((n, i) => {
        const a = (i * 90 - 90) * (Math.PI / 180);
        return <text key={n} x={cx + Math.cos(a) * (r - 44)} y={cy + Math.sin(a) * (r - 44) + 12}
          textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={44} fill={INK}>{n}</text>;
      })}
      {hand(120, r * 0.52, 20)}
      {hand(0, r * 0.74, 14)}
      <circle cx={cx} cy={cy} r={16} fill={INK} />
    </g>
  );
};


/* 1: seven days, water only */
export const W1: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      {Array.from({ length: 7 }).map((_, i) => {
        const pp = P(0.05 + i * 0.06, 0.12 + i * 0.06);
        const x = 830 + i * 100;
        return (
          <g key={i} opacity={pp}>
            <rect x={x} y={560} width={78} height={112} rx={14} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
            <text x={x + 39} y={636} textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={44} fill={INK}>{i + 1}</text>
          </g>
        );
      })}
      <g opacity={P(0.35, 0.55)}>
        <rect x={1580} y={520} width={120} height={200} rx={16} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <rect x={1596} y={600} width={88} height={104} rx={10} fill={WATER_D} />
      </g>
      <VLabel text="7 أيام" x={1180} y={190} p={P(0.18, 0.34)} size={76} />
      <VLabel text="مية بس" x={1180} y={320} p={P(0.42, 0.6)} size={58} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 2: the switch from sugar to fat and ketones */
export const W2: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const drain = 1 - 0.85 * P(0.1, 0.5);
  return (
    <g>
      <Ground />
      <Panel x={800} y={470} w={330} h={320} p={P(0, 0.12)} />
      <rect x={830} y={500} width={270} height={260} rx={14} fill="#FFFFFF" stroke={INK} strokeWidth={8} opacity={P(0.05, 0.2)} />
      <rect x={830} y={500 + 260 * (1 - drain)} width={270} height={260 * drain} rx={12} fill={GOLD} opacity={P(0.05, 0.25)} />
      <Panel x={1210} y={470} w={420} h={320} p={P(0.4, 0.55)} />
      {Array.from({ length: 6 }).map((_, i) => (
        <circle key={i} cx={1260 + (i % 3) * 110} cy={540 + Math.floor(i / 3) * 110} r={26}
          fill={RED} stroke={INK} strokeWidth={7} opacity={P(0.45 + i * 0.03, 0.55 + i * 0.03)} />
      ))}
      <path d={`M 1150 630 L 1190 630`} stroke={INK} strokeWidth={14} strokeLinecap="round" opacity={P(0.3, 0.4)} />
      <path d={`M 1190 612 L 1210 630 L 1190 648`} fill="none" stroke={INK} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={P(0.3, 0.4)} />
      <VLabel text="12 لـ 36 ساعة" x={1270} y={200} p={P(0.1, 0.26)} size={58} />
      <VLabel text="بعدها دهون وكيتونات" x={1270} y={330} p={P(0.55, 0.72)} size={52} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 3: six kilos, and what they are made of */
export const W3: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      {Array.from({ length: 6 }).map((_, i) => {
        const pp = P(0.06 + i * 0.07, 0.14 + i * 0.07);
        const x = 860 + i * 108;
        const fat = i < 2;
        return (
          <g key={i} opacity={pp}>
            <rect x={x} y={560} width={92} height={170} rx={16} fill={fat ? RED : BLUE} stroke={INK} strokeWidth={O} />
            {!fat ? <rect x={x + 14} y={576} width={64} height={138} rx={10} fill="#FFFFFF" opacity={0.25} /> : null}
          </g>
        );
      })}
      <VLabel text="6 كيلو نزلوا" x={1270} y={200} p={P(0.12, 0.3)} size={68} />
      <VLabel text="منهم 4 مش دهن" x={1270} y={330} p={P(0.62, 0.8)} size={56} fill="#FFD9D4" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 4: muscle is the engine you burn with at rest */
export const W4: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const flick = 0.9 + 0.1 * Math.sin(useCurrentFrame() / 3);
  return (
    <g>
      <Ground />
      <g opacity={P(0.05, 0.25)}>
        <circle cx={1270} cy={600} r={180} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <path d={`M 1270 ${720} C 1190 660 1230 590 1270 520 C 1310 590 1350 660 1270 720 Z`}
          fill={RED} stroke={INK} strokeWidth={8} transform={`translate(1270 600) scale(${flick}) translate(-1270 -600)`} />
      </g>
      <VLabel text="العضلة بتحرق وإنت قاعد" x={1270} y={210} p={P(0.15, 0.34)} size={54} />
      <VLabel text="لما تخسرها الحرق بيقل" x={1270} y={340} p={P(0.55, 0.74)} size={52} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 5: what the trials did report */
export const W5: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const arrow = (x: number, y1: number, y2: number, color: string, p: number) => (
    <g opacity={p}>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={INK} strokeWidth={30} strokeLinecap="round" />
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={16} strokeLinecap="round" />
      <path d={`M ${x - 38} ${y2 + (y2 > y1 ? -44 : 44)} L ${x} ${y2} L ${x + 38} ${y2 + (y2 > y1 ? -44 : 44)}`}
        fill="none" stroke={INK} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  return (
    <g>
      <Ground />
      {arrow(1030, 420, 740, GREEN, P(0.08, 0.3))}
      {arrow(1500, 740, 420, BLUE, P(0.35, 0.58))}
      <VLabel text="الضغط بينزل" x={1030} y={230} p={P(0.3, 0.48)} size={52} />
      <VLabel text="الأنسولين بيتحسن" x={1500} y={230} p={P(0.6, 0.78)} size={50} fill="#D8ECF7" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 6: and then it goes away */
export const W6: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <line x1={820} y1={660} x2={1640} y2={660} stroke={INK} strokeWidth={12} strokeLinecap="round" opacity={P(0.05, 0.2)} />
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1={860 + i * 220} y1={636} x2={860 + i * 220} y2={684} stroke={INK} strokeWidth={10} opacity={P(0.05, 0.2)} />
      ))}
      <g opacity={P(0.45, 0.62)}>
        <circle cx={1520} cy={660} r={64} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <line x1={1482} y1={622} x2={1558} y2={698} stroke={RED} strokeWidth={20} strokeLinecap="round" />
        <line x1={1558} y1={622} x2={1482} y2={698} stroke={RED} strokeWidth={20} strokeLinecap="round" />
      </g>
      <VLabel text="بعد 3 لـ 4 شهور" x={1270} y={200} p={P(0.12, 0.3)} size={64} />
      <VLabel text="الفوايد اختفت" x={1270} y={330} p={P(0.62, 0.8)} size={58} fill="#FFD9D4" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 7: a medical procedure, not a diet */
export const W7: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <g opacity={P(0.05, 0.24)}>
        <path d="M 1270 400 L 1090 740 L 1450 740 Z" fill={GOLD} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
        <rect x={1252} y={520} width={36} height={110} rx={14} fill={INK} />
        <circle cx={1270} cy={672} r={20} fill={INK} />
      </g>
      <VLabel text="إجراء طبي" x={1270} y={200} p={P(0.2, 0.38)} size={68} />
      <VLabel text="مش دايت" x={1270} y={330} p={P(0.5, 0.68)} size={60} fill="#FFD9D4" />
      <Char pose="down" cx={310} />
    </g>
  );
};

/* 8: what is left after the month */
export const W8: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      {Array.from({ length: 6 }).map((_, i) => {
        const pp = P(0.06 + i * 0.07, 0.14 + i * 0.07);
        const x = 980 + (i % 3) * 200, y = 500 + Math.floor(i / 3) * 180;
        return (
          <g key={i} opacity={pp}>
            <rect x={x} y={y} width={150} height={130} rx={16} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
            <path d={`M ${x + 34} ${y + 70} L ${x + 64} ${y + 100} L ${x + 118} ${y + 34}`} fill="none"
              stroke={GREEN} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })}
      <VLabel text="العادات هي اللي بتفضل" x={1230} y={200} p={P(0.12, 0.3)} size={62} />
      <VLabel text="مش الميزان" x={1230} y={330} p={P(0.6, 0.78)} size={56} fill="#FFF3B0" />
      <Char pose="down" cx={310} />
    </g>
  );
};

const DURS = WATER_DURS;
export const SEG: [number, number][] = [];
{
  let acc = 0;
  for (const d of DURS) { SEG.push([acc, d]); acc += d; }
}
export const WATER_TOTAL = DURS.reduce((a, b) => a + b, 0);

const Scenes = [W1, W2, W3, W4, W5, W6, W7, W8];

export const WaterFull: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {WATER_AUDIO ? <Audio src={staticFile(WATER_AUDIO)} /> : null}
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
