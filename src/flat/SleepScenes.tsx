import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, O, RED, GREEN, PALE, WATER_D } from "./kit";
import { Char } from "./Char";
import { ensureFonts } from "../fonts";
import { SLEEP_DURS, SLEEP_AUDIO } from "./sleep-timing";

/* Episode 2: ماذا لو نام البشر 4 ساعات بس؟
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

/* 1: four hours, and he says he is fine */
export const S1: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Clock cx={1270} cy={580} r={170} p={P(0, 0.16)} />
      <VLabel text="4 ساعات نوم" x={1270} y={180} p={P(0.18, 0.34)} size={68} />
      <VLabel text="وعايش عادي؟" x={1270} y={300} p={P(0.42, 0.6)} size={54} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 2: fourteen nights, the lapses climb */
export const S2: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const n = 14, w = 36, gap = 15, x0 = 830, base = 860;
  return (
    <g>
      <Ground />
      <line x1={x0 - 24} y1={base} x2={x0 + n * (w + gap) + 10} y2={base} stroke={INK} strokeWidth={8} />
      {Array.from({ length: n }).map((_, i) => {
        const h = 46 + i * 34;
        const pp = P(0.08 + i * 0.045, 0.16 + i * 0.045);
        const hh = h * pp;
        return <rect key={i} x={x0 + i * (w + gap)} y={base - hh} width={w} height={hh} rx={6}
          fill={i < 4 ? BLUE : RED} stroke={INK} strokeWidth={7} opacity={pp > 0 ? 1 : 0} />;
      })}
      <VLabel text="14 ليلة" x={1270} y={210} p={P(0.1, 0.24)} size={64} />
      <VLabel text="الغلطات بتزيد" x={1270} y={320} p={P(0.6, 0.78)} size={54} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 3: the feeling levels off while the performance keeps falling */
export const S3: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const draw = (d: string, color: string, p: number, w = 14) => (
    <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round"
      pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
  );
  return (
    <g>
      <Ground />
      <Panel x={790} y={200} w={860} h={620} p={P(0, 0.12)} />
      {draw("M 840 700 L 1600 730", GREEN, P(0.15, 0.5))}
      {draw("M 840 320 L 1080 560 L 1330 690 L 1600 780", RED, P(0.2, 0.7))}
      <VLabel text="أداءك" x={1420} y={300} p={P(0.55, 0.7)} size={46} fill="#FFD9D4" />
      <VLabel text="إحساسك" x={960} y={650} p={P(0.45, 0.6)} size={46} fill="#D8F0C8" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 4: the two hormones, one down and one up */
export const S4: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const arrow = (x: number, y1: number, y2: number, color: string, p: number) => (
    <g opacity={p}>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={INK} strokeWidth={30} strokeLinecap="round" />
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={16} strokeLinecap="round" />
      <path d={`M ${x - 40} ${y2 + (y2 > y1 ? -46 : 46)} L ${x} ${y2} L ${x + 40} ${y2 + (y2 > y1 ? -46 : 46)}`}
        fill="none" stroke={INK} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M ${x - 40} ${y2 + (y2 > y1 ? -46 : 46)} L ${x} ${y2} L ${x + 40} ${y2 + (y2 > y1 ? -46 : 46)}`}
        fill="none" stroke={color} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  return (
    <g>
      <Ground />
      {arrow(1030, 330, 780, GREEN, P(0.08, 0.3))}
      {arrow(1450, 780, 330, RED, P(0.3, 0.52))}
      <VLabel text="الشبع -18%" x={1030} y={240} p={P(0.32, 0.5)} size={54} />
      <VLabel text="الجوع +28%" x={1450} y={240} p={P(0.55, 0.72)} size={54} fill="#FFD9D4" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 5: blood sugar, cortisol, and a body on alert */
export const S5: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Panel x={790} y={420} w={860} h={380} p={P(0, 0.12)} />
      <path d="M 840 760 C 940 760 980 480 1120 480 C 1260 480 1300 760 1400 760 L 1600 760"
        fill="none" stroke={RED} strokeWidth={16} strokeLinecap="round" opacity={P(0.1, 0.45)} />
      <line x1={840} y1={760} x2={1600} y2={760} stroke={INK} strokeWidth={8} opacity={P(0.1, 0.3)} />
      <VLabel text="السكر بيعلى" x={1270} y={160} p={P(0.35, 0.52)} size={58} />
      <VLabel text="والكورتيزول بالليل" x={1270} y={300} p={P(0.6, 0.78)} size={50} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 6: seven hours, or more, every night */
export const S6: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      {Array.from({ length: 7 }).map((_, i) => {
        const pp = P(0.06 + i * 0.05, 0.14 + i * 0.05);
        const x = 860 + i * 118;
        return (
          <g key={i} opacity={pp}>
            <rect x={x} y={560} width={92} height={180} rx={18}
              fill={i < 4 ? RED : "#FFFFFF"} stroke={INK} strokeWidth={O} />
            {i >= 4 ? <rect x={x + 16} y={576} width={60} height={148} rx={12} fill={GOLD} opacity={0.35} /> : null}
          </g>
        );
      })}
      <VLabel text="7 ساعات" x={1250} y={330} p={P(0.1, 0.26)} size={84} />
      <VLabel text="أو أكتر، كل ليلة" x={1250} y={450} p={P(0.62, 0.8)} size={52} fill="#FFF3B0" />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 7: what to do about it */
export const S7: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const cross = (cx: number, cy: number, r: number, p: number) => (
    <g opacity={p}>
      <line x1={cx - r} y1={cy - r} x2={cx + r} y2={cy + r} stroke={RED} strokeWidth={18} strokeLinecap="round" />
      <line x1={cx + r} y1={cy - r} x2={cx - r} y2={cy + r} stroke={RED} strokeWidth={18} strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      <Ground />
      {/* phone at night, crossed */}
      <g opacity={P(0.05, 0.2)}>
        <rect x={880} y={520} width={150} height={260} rx={22} fill={PALE} stroke={INK} strokeWidth={O} />
        <rect x={902} y={548} width={106} height={186} rx={8} fill={WATER_D} />
      </g>
      {cross(1010, 700, 52, P(0.3, 0.42))}
      {/* morning sun */}
      <g opacity={P(0.2, 0.34)}>
        <circle cx={1300} cy={610} r={86} fill={GOLD} stroke={INK} strokeWidth={O} />
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * 45) * (Math.PI / 180);
          return <line key={i} x1={1300 + Math.cos(a) * 104} y1={610 + Math.sin(a) * 104}
            x2={1300 + Math.cos(a) * 140} y2={610 + Math.sin(a) * 140} stroke={INK} strokeWidth={12} strokeLinecap="round" />;
        })}
      </g>
      {/* coffee, crossed */}
      <g opacity={P(0.4, 0.54)}>
        <rect x={1530} y={610} width={140} height={130} rx={16} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <path d="M 1670 640 q 60 20 0 70" fill="none" stroke={INK} strokeWidth={O} />
      </g>
      {cross(1600, 700, 46, P(0.62, 0.74))}
      <VLabel text="بلاش شاشة" x={900} y={420} p={P(0.28, 0.44)} size={46} />
      <VLabel text="نور الصبح" x={1300} y={420} p={P(0.34, 0.5)} size={46} fill="#FFF3B0" />
      <VLabel text="بلاش كافيين" x={1680} y={420} p={P(0.56, 0.72)} size={46} />
      <Char pose="right" cx={310} />
    </g>
  );
};

/* 8: the close */
export const S8: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <g opacity={P(0.05, 0.25)}>
        <circle cx={1270} cy={480} r={170} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <path d="M 1190 480 L 1250 546 L 1360 420" fill="none" stroke={GREEN} strokeWidth={34}
          strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <VLabel text="4 ساعات مش قوة" x={1270} y={200} p={P(0.3, 0.48)} size={62} />
      <VLabel text="ده جسم بيقترض" x={1270} y={310} p={P(0.55, 0.72)} size={58} fill="#FFF3B0" />
      <Char pose="down" cx={310} />
    </g>
  );
};

const DURS = SLEEP_DURS;
export const SEG: [number, number][] = [];
{
  let acc = 0;
  for (const d of DURS) { SEG.push([acc, d]); acc += d; }
}
export const SLEEP_TOTAL = DURS.reduce((a, b) => a + b, 0);

const Scenes = [S1, S2, S3, S4, S5, S6, S7, S8];

export const SleepFull: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {SLEEP_AUDIO ? <Audio src={staticFile(SLEEP_AUDIO)} /> : null}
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
