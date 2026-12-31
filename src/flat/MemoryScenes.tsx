import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, O, RED, GREEN, PALE, WATER_D } from "./kit";
import { Char } from "./Char";
import { ensureFonts } from "../fonts";
import { MEM_DURS, MEM_AUDIO } from "./mem-timing";

/* Episode 5: فاكر ده؟ ليه بنفتكر الطفولة ومش فاكرين إمبارح؟
   Different shape from ep1-4 on purpose: six scenes, he stands on the right and
   points left, one scene has no character at all, and the payoff is quiet.
   Same flat infographic language as the rest of the channel: one colour per
   object, one black outline. */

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


const GOLD2 = "#F2C14E";

/* 1: what did you eat yesterday - a plate on the floor line */
export const M1: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <g opacity={P(0, 0.2)}>
        <ellipse cx={780} cy={720} rx={210} ry={70} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <ellipse cx={780} cy={700} rx={150} ry={46} fill="#F7E2B8" stroke={INK} strokeWidth={8} />
        <circle cx={730} cy={690} r={34} fill={RED} stroke={INK} strokeWidth={8} />
        <circle cx={810} cy={700} r={30} fill={GREEN} stroke={INK} strokeWidth={8} />
        <path d="M 860 660 q 30 -40 10 -70" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      </g>
      <VLabel text="إمبارح؟" x={780} y={300} p={P(0.15, 0.34)} size={74} />
      <VLabel text="هتفتكر عادي" x={780} y={430} p={P(0.45, 0.64)} size={54} fill="#FFF3B0" />
      <Char pose="left" cx={1615} />
    </g>
  );
};

/* 2: and your first memory? an empty frame */
export const M2: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <g opacity={P(0, 0.2)}>
        <rect x={560} y={380} width={440} height={320} rx={16} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <rect x={590} y={410} width={380} height={260} rx={10} fill="#EAF4FA" stroke={INK} strokeWidth={8} strokeDasharray="16 14" />
        <text x={780} y={560} textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={90} fill="#9FB4C4">؟</text>
      </g>
      <VLabel text="وأول ذكرى؟" x={780} y={250} p={P(0.2, 0.4)} size={66} />
      <VLabel text="غالباً فراغ" x={780} y={770} p={P(0.5, 0.7)} size={54} fill="#FFD9D4" />
      <Char pose="left" cx={1615} />
    </g>
  );
};

/* 3: the hippocampus is still learning how to learn - no character in this one */
export const M3: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <g opacity={P(0, 0.22)} transform="translate(0 90)">
        <path d="M 700 620 C 700 440 860 340 1010 360 C 1160 380 1230 500 1210 620 C 1190 740 1040 780 920 750 C 800 720 700 700 700 620 Z"
          fill="#F7D9D9" stroke={INK} strokeWidth={O} />
        {/* folds */}
        <path d="M 780 520 q 70 -60 150 -30 M 1030 400 q 80 20 90 100 M 1150 620 q -70 60 -150 40 M 860 700 q 70 40 150 10"
          fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" opacity={0.5} />
        {/* the hippocampus itself: a curled band low and inner */}
        <path d="M 900 700 q -50 -50 -10 -100 q 40 -50 100 -20 q 46 24 24 74 q -18 42 -70 34 q -30 -6 -26 -34"
          fill="none" stroke={RED} strokeWidth={15} strokeLinecap="round" />
      </g>
      <VLabel text="الحصين لسه بيتعلم" x={960} y={220} p={P(0.15, 0.36)} size={62} />
      <VLabel text="إزاي يفتكر" x={960} y={340} p={P(0.55, 0.74)} size={56} fill="#FFF3B0" />
    </g>
  );
};

/* 4: what you cannot remember still shaped you */
export const M4: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const frame = useCurrentFrame();
  return (
    <g>
      <Ground />
      <g opacity={P(0.05, 0.25)} transform="translate(0 90)">
        <circle cx={900} cy={430} r={70} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <line x1={900} y1={500} x2={900} y2={700} stroke={INK} strokeWidth={O} strokeLinecap="round" />
        <line x1={900} y1={560} x2={830} y2={640} stroke={INK} strokeWidth={O} strokeLinecap="round" />
        <line x1={900} y1={560} x2={970} y2={640} stroke={INK} strokeWidth={O} strokeLinecap="round" />
        <line x1={900} y1={700} x2={850} y2={780} stroke={INK} strokeWidth={O} strokeLinecap="round" />
        <line x1={900} y1={700} x2={950} y2={780} stroke={INK} strokeWidth={O} strokeLinecap="round" />
      </g>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M ${1180 + i * 40} ${610 + i * 70} q -120 0 -180 -30`} fill="none" stroke={RED}
          strokeWidth={12} strokeLinecap="round" opacity={P(0.3 + i * 0.12, 0.5 + i * 0.12)} />
      ))}
      <VLabel text="مش فاكرها" x={960} y={160} p={P(0.15, 0.34)} size={66} />
      <VLabel text="بس بتأثر فيك" x={960} y={300} p={P(0.5, 0.7)} size={54} fill="#FFD9D4" />
      <Char pose="left" cx={1615} />
    </g>
  );
};

/* 5: the bump - the one full-frame chart */
export const M5: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const pts = "M 320 800 C 520 790 640 780 760 720 C 880 660 940 420 1080 400 C 1220 380 1300 700 1460 780 L 1600 800";
  return (
    <g>
      <Ground />
      <line x1={280} y1={820} x2={1640} y2={820} stroke={INK} strokeWidth={10} strokeLinecap="round" opacity={P(0.05, 0.2)} />
      <path d={pts} fill="none" stroke={RED} strokeWidth={18} strokeLinecap="round" pathLength={1}
        strokeDasharray={1} strokeDashoffset={1 - P(0.15, 0.7)} />
      <g opacity={P(0.6, 0.8)}>
        <circle cx={1080} cy={400} r={22} fill={GOLD2} stroke={INK} strokeWidth={8} />
        <line x1={1080} y1={430} x2={1080} y2={800} stroke={INK} strokeWidth={6} strokeDasharray="12 12" />
      </g>
      <VLabel text="نتوء الذاكرة" x={1080} y={150} p={P(0.55, 0.75)} size={64} />
      <VLabel text="سن المراهقة وأول العشرينات" x={1000} y={320} p={P(0.65, 0.85)} size={42} fill="#FFF3B0" />
      <Char pose="left" cx={1700} />
    </g>
  );
};

/* 6: the quiet close, him alone */
export const M6: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <VLabel text="إنت فاكر" x={900} y={300} p={P(0.1, 0.3)} size={72} />
      <VLabel text="اللي شكّلك" x={900} y={440} p={P(0.45, 0.65)} size={72} fill="#FFF3B0" />
      <Char pose="down" cx={960} />
    </g>
  );
};

const DURS = MEM_DURS;
export const SEG: [number, number][] = [];
{
  let acc = 0;
  for (const d of DURS) { SEG.push([acc, d]); acc += d; }
}
export const MEM_TOTAL = DURS.reduce((a, b) => a + b, 0);

const Scenes = [M1, M2, M3, M4, M5, M6];

export const MemFull: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {MEM_AUDIO ? <Audio src={staticFile(MEM_AUDIO)} /> : null}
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
