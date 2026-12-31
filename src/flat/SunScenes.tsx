import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, O, RED, GREEN, PALE, WATER_D } from "./kit";
import { Char } from "./Char";
import { ensureFonts } from "../fonts";
import { SUN_DURS, SUN_AUDIO } from "./sun-timing";

/* Episode 6: ماذا لو الشمس اختفت؟
   Seven blocks, and a different balance again: he is in three scenes only, the
   other four are full-frame diagrams with no character at all. */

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


const NIGHT = "#0E1A2B";

const Sun: React.FC<{ cx: number; cy: number; r: number; p: number }> = ({ cx, cy, r, p }) => {
  const frame = useCurrentFrame();
  const k = 1 + 0.02 * Math.sin(frame / 6);
  return (
    <g opacity={p} transform={`translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`}>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30) * (Math.PI / 180);
        return <line key={i} x1={cx + Math.cos(a) * (r + 18)} y1={cy + Math.sin(a) * (r + 18)}
          x2={cx + Math.cos(a) * (r + 54)} y2={cy + Math.sin(a) * (r + 54)} stroke={GOLD} strokeWidth={12} strokeLinecap="round" />;
      })}
      <circle cx={cx} cy={cy} r={r} fill={GOLD} stroke={INK} strokeWidth={O} />
    </g>
  );
};

/* 1: the countdown nobody can see */
export const N1: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Sun cx={1150} cy={520} r={190} p={P(0, 0.2)} />
      <VLabel text="8:20" x={1560} y={330} p={P(0.25, 0.5)} size={76} fill="#FFFFFF" />
      <VLabel text="الشمس اختفت" x={1150} y={200} p={P(0.15, 0.35)} size={66} />
      <VLabel text="وإحنا مش عارفين" x={1150} y={330} p={P(0.45, 0.64)} size={54} fill="#FFF3B0" />
      <Char pose="left" cx={1700} />
    </g>
  );
};

/* 2: the dark sky, full frame, no character */
export const N2: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <rect x={0} y={0} width={1920} height={1080} fill={NIGHT} />
      <g opacity={P(0.05, 0.35)}>
        {Array.from({ length: 26 }).map((_, i) => {
          const x = 120 + ((i * 137) % 1680), y = 90 + ((i * 211) % 760);
          return <circle key={i} cx={x} cy={y} r={i % 4 === 0 ? 5 : 3} fill="#FFFFFF" opacity={0.85} />;
        })}
      </g>
      <circle cx={960} cy={540} r={170} fill="#1B2638" stroke="#4A5A70" strokeWidth={8} opacity={P(0.25, 0.55)} />
      <VLabel text="القمر كمان" x={960} y={772} p={P(0.4, 0.62)} size={50} fill="#D8ECF7" />
    </g>
  );
};

/* 3: the orbit lets go */
export const N3: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const t = P(0.2, 0.85);
  return (
    <g>
      <Ground />
      <ellipse cx={820} cy={560} rx={430} ry={250} fill="none" stroke={INK} strokeWidth={8} strokeDasharray="16 14" opacity={P(0, 0.2)} />
      <circle cx={820} cy={560} r={56} fill={GOLD} stroke={INK} strokeWidth={O} opacity={P(0, 0.2)} />
      <g opacity={P(0.25, 0.45)}>
        <circle cx={820 + 430 * (1 - t * 0.85)} cy={560 - 250 * t * 1.6} r={52} fill={WATER_D} stroke={INK} strokeWidth={9} />
        <line x1={820 + 430} y1={560} x2={820 + 430 * (1 - t * 0.85) + 120} y2={560 - 250 * t * 1.6 - 120}
          stroke={RED} strokeWidth={9} strokeDasharray="14 12" />
      </g>
      <VLabel text="الأرض تسيب المدار" x={1270} y={200} p={P(0.15, 0.34)} size={62} />
      <VLabel text="وتطير في خط مستقيم" x={1270} y={330} p={P(0.5, 0.7)} size={54} fill="#FFD9D4" />
      <Char pose="left" cx={1700} />
    </g>
  );
};

/* 4: the thermometer, full frame */
export const N4: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const level = 1 - 0.82 * P(0.1, 0.8);
  return (
    <g>
      <Ground />
      <g opacity={P(0, 0.22)}>
        <rect x={880} y={200} width={80} height={560} rx={40} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <circle cx={920} cy={790} r={70} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <rect x={896} y={200 + 560 * (1 - level)} width={48} height={560 * level} rx={24} fill={BLUE} />
        <circle cx={920} cy={790} r={52} fill={BLUE} />
        <line x1={990} y1={470} x2={1120} y2={470} stroke={INK} strokeWidth={8} />
        <text x={1140} y={492} fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={56} fill={INK}>0</text>
      </g>
      <VLabel text="يومين تلاتة" x={1400} y={330} p={P(0.2, 0.4)} size={62} />
      <VLabel text="وتحت الصفر" x={1400} y={460} p={P(0.5, 0.7)} size={58} fill="#D8ECF7" />
    </g>
  );
};

/* 5: the food chain stops, full frame */
export const N5: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const droop = P(0.2, 0.8);
  return (
    <g>
      <Ground />
      <g opacity={P(0, 0.2)}>
        <rect x={760} y={690} width={200} height={120} rx={14} fill="#C08A52" stroke={INK} strokeWidth={O} />
        <line x1={860} y1={690} x2={860} y2={500} stroke={GREEN} strokeWidth={16} strokeLinecap="round" />
        <ellipse cx={810} cy={560 + 40 * droop} rx={56} ry={26} fill={GREEN} stroke={INK} strokeWidth={8} transform={`rotate(${-22 + 40 * droop} 810 ${560 + 40 * droop})`} />
        <ellipse cx={912} cy={560 + 40 * droop} rx={56} ry={26} fill={GREEN} stroke={INK} strokeWidth={8} transform={`rotate(${22 - 40 * droop} 912 ${560 + 40 * droop})`} />
        <ellipse cx={812} cy={628 + 30 * droop} rx={50} ry={24} fill={GREEN} stroke={INK} strokeWidth={8} transform={`rotate(${-14 + 30 * droop} 812 ${628 + 30 * droop})`} />
        <ellipse cx={910} cy={628 + 30 * droop} rx={50} ry={24} fill={GREEN} stroke={INK} strokeWidth={8} transform={`rotate(${14 - 30 * droop} 910 ${628 + 30 * droop})`} />
      </g>
      <g opacity={P(0.45, 0.65)}>
        <rect x={1240} y={520} width={220} height={290} rx={20} fill={PALE} stroke={INK} strokeWidth={O} />
        <rect x={1268} y={548} width={164} height={200} rx={10} fill="#FFFFFF" />
        <text x={1350} y={690} textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={60} fill="#9FB4C4">✕</text>
      </g>
      <VLabel text="التمثيل الضوئي بيقف" x={1000} y={240} p={P(0.15, 0.34)} size={56} />
      <VLabel text="والأكل يبقى مشكلة" x={1000} y={370} p={P(0.55, 0.74)} size={52} fill="#FFF3B0" />
    </g>
  );
};

/* 6: the real life of a star, full frame, three stages */
export const N6: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Sun cx={520} cy={600} r={110} p={P(0, 0.2)} />
      <g opacity={P(0.25, 0.45)}>
        <circle cx={1000} cy={600} r={190} fill="#E8894A" stroke={INK} strokeWidth={O} />
      </g>
      <g opacity={P(0.5, 0.7)}>
        <circle cx={1470} cy={600} r={70} fill="#FFFFFF" stroke={INK} strokeWidth={O} />
        <circle cx={1470} cy={600} r={26} fill="#DCEFF7" />
      </g>
      <VLabel text="بعد 5 مليار سنة" x={960} y={200} p={P(0.2, 0.4)} size={62} />
      <VLabel text="وبعدين قزم أبيض" x={960} y={330} p={P(0.6, 0.8)} size={54} fill="#FFF3B0" />
    </g>
  );
};

/* 7: the warm close */
export const N7: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Sun cx={1200} cy={520} r={150} p={P(0, 0.24)} />
      <VLabel text="نجم واحد" x={1200} y={200} p={P(0.15, 0.35)} size={68} />
      <VLabel text="وإحنا محظوظين إنه شغال" x={1200} y={330} p={P(0.45, 0.68)} size={50} fill="#FFF3B0" />
      <Char pose="down" cx={310} />
    </g>
  );
};

const DURS = SUN_DURS;
export const SEG: [number, number][] = [];
{
  let acc = 0;
  for (const d of DURS) { SEG.push([acc, d]); acc += d; }
}
export const SUN_TOTAL = DURS.reduce((a, b) => a + b, 0);

const Scenes = [N1, N2, N3, N4, N5, N6, N7];

export const SunFull: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {SUN_AUDIO ? <Audio src={staticFile(SUN_AUDIO)} /> : null}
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
