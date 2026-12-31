import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { INK, O, RED, GREEN, WATER, WATER_D } from "./kit";
import { Head, Waves, Waveform, Mic, Phone, AirRoute, BONE, SKIN } from "./VoiceKit";
import { Char, CharPose } from "./Char";
import { ensureFonts } from "../fonts";
import { VOICE_DURS, VOICE_AUDIO } from "./voice1-timing";

/* Episode 1: ليه صوتك في التسجيل مش زي صوتك.
   Eight scenes to the eight paragraphs of the voice script. Mr Stick stands
   beside each diagram and points at the part being explained; his gesture
   angles are placeholders until the reference lands. */

const BG = "#DCEFF7";
const GOLD = "#F2C14E";
/* he always points AT the diagram: standing on the left he points right */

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

/* label gate: 60 px clear of every frame edge */
/* label gate: 60 px clear of every frame edge, plus clear air above the floor
   line. The box is measured on the ink, not the text box: the stroke is 13 wide
   and the shadow sits 8 px under the baseline, so the ink reaches well past the
   font size in both directions. A label that merely sits low still fails. */
const FLOOR = 902;
const AIR = 40;
const checkVLabel = (text: string, x: number, y: number, size: number) => {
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
  checkVLabel(text, x, y, size);
  return (
    <g opacity={Math.min(1, p * 1.5)} transform={`translate(${x} ${y}) scale(${0.9 + 0.1 * p})`}>
      <text textAnchor="middle" x={6} y={8} fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={size}
        fill="#000000" opacity={0.28} stroke="#000000" strokeWidth={13} strokeLinejoin="round" paintOrder="stroke">{text}</text>
      <text textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={size} fill={fill}
        stroke={INK} strokeWidth={13} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    </g>
  );
};

const Stick: React.FC<{ pose: CharPose; cx?: number }> = ({ pose, cx = 310 }) => (
  <Char pose={pose} cx={cx} />
);

const Ground: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1920} height={1080} fill={BG} />
    <rect x={0} y={902} width={1920} height={178} fill="#F3E2C7" />
    <line x1={0} y1={902} x2={1920} y2={902} stroke={INK} strokeWidth={O} />
  </g>
);

/* 1: a recording does not sound like you */
export const V1: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bars = 0.4 + 0.5 * Math.abs(Math.sin((frame / fps) * 2.2));
  return (
    <g>
      <Ground />
      <Phone x={1060} y={722} s={0.95} p={P(0, 0.18)} bars={bars} />
      <VLabel text="ده مش صوتي!" x={1420} y={250} p={P(0.18, 0.34)} size={70} />
      <VLabel text="أنا صوتي مش كده" x={1420} y={380} p={P(0.42, 0.58)} size={56} fill="#FFF3B0" />
      <Stick pose="right" cx={310} />
    </g>
  );
};

/* 2: two routes, through the air and through the body */
export const V2: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Head x={700} y={180} s={1.2} showBone={0.9 * P(0.5, 0.66)} />
      <AirRoute pts={[[1285, 650], [1430, 520], [1430, 300], [1240, 150], [1000, 140], [810, 280], [760, 470], [858, 566]]} p={P(0.08, 0.3)} n={9} />
      <VLabel text="طريق الهوا" x={1560} y={250} p={P(0.2, 0.34)} size={50} />
      <Waves ax={990} ay={800} bx={870} by={600} p={P(0.55, 0.72)} n={4} bend={-26} color={RED} />
      <VLabel text="من جوه الجسم" x={1500} y={780} p={P(0.62, 0.78)} size={50} fill="#FFD9D4" />
      <Stick pose="down" cx={310} />
    </g>
  );
};

/* 3: the recording is missing the low end */
export const V3: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <VLabel text="اللي إنت بتسمعه" x={1640} y={400} p={P(0.05, 0.2)} size={42} />
      <Waveform x={600} y={300} w={780} h={200} p={P(0.05, 0.22)} lowFreq={1} color={WATER_D} />
      <VLabel text="اللي في التسجيل" x={1640} y={694} p={P(0.5, 0.66)} size={42} />
      <Waveform x={600} y={610} w={780} h={168} p={P(0.5, 0.68)} lowFreq={0.12} color={RED} />
      <VLabel text="الطبقات الغليانة ناقصة" x={990} y={150} p={P(0.72, 0.9)} size={50} fill="#FFF3B0" />
      <Stick pose="right" cx={310} />
    </g>
  );
};

/* 4: finger in the ear */
export const V4: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pulse = 1 + 0.08 * Math.sin((frame / fps) * 6);
  return (
    <g>
      <Ground />
      <Head x={660} y={180} s={1.2} />
      <g opacity={P(0.15, 0.35)}>
        {/* a finger coming in at the ear opening: knuckle, two joints, fingertip.
            It belongs to the diagram, not to him - his arms are down. */}
        <path d="M 690 706 L 742 664 L 786 616 L 818 576" fill="none" stroke={INK} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 690 706 L 742 664 L 786 616 L 818 576" fill="none" stroke="#2A2A31" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={690} cy={706} r={15} fill="#2A2A31" stroke={INK} strokeWidth={6} />
        <circle cx={742} cy={664} r={12} fill="#2A2A31" stroke={INK} strokeWidth={5} />
        <circle cx={786} cy={616} r={11} fill="#2A2A31" stroke={INK} strokeWidth={5} />
        <circle cx={820} cy={574} r={9} fill="#2A2A31" stroke={INK} strokeWidth={5} />
      </g>
      <g transform={`translate(818 574) scale(${pulse})`} opacity={P(0.4, 0.6)}>
        <circle r={54} fill="none" stroke={RED} strokeWidth={10} />
        <circle r={86} fill="none" stroke={RED} strokeWidth={8} opacity={0.6} />
      </g>
      <VLabel text="تأثير الانسداد" x={1520} y={250} p={P(0.35, 0.52)} size={56} />
      <VLabel text="صوتك يبقى أجوف وعالي" x={1500} y={380} p={P(0.58, 0.74)} size={46} fill="#FFF3B0" />
      <Stick pose="down" cx={310} />
    </g>
  );
};

/* 5: a third route, through the cartilage */
/* 5: the air, the bone and the cartilage, in section */
const CART = "#F3B9C4";
const Throat: React.FC<{ p: number; foldP: number }> = ({ p, foldP }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (p <= 0) return null;
  const k = 0.55 + 0.45 * Math.sin(t * 5.2);
  const packets = Array.from({ length: 5 }).map((_, i) => {
    const u = (t * 0.34 + i / 5) % 1;
    return { y: 220 + u * 640, o: u < 0.06 || u > 0.94 ? 0 : 1 };
  });
  return (
    <g opacity={p}>
      {/* the neck in section, facing right */}
      <path d="M 880 200 C 880 156 916 128 964 128 L 1190 128 C 1244 128 1284 168 1284 214 L 1284 880 L 880 880 Z"
        fill={SKIN} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      {/* cartilage: a band round the airway, its two lobes showing either side */}
      <rect x={1000} y={536} width={208} height={188} rx={40} fill={CART} stroke={INK} strokeWidth={O} />
      {/* the bone above the cartilage: it sits behind the airway, the tube runs over it */}
      <rect x={1004} y={456} width={200} height={58} rx={28} fill={BONE} stroke={INK} strokeWidth={O} />
      {/* the airway: wide at the top, pinched at the folds, wide again below */}
      <path d="M 1024 200 L 1184 200 L 1140 520 L 1128 596 L 1128 664 L 1152 744 L 1208 880 L 1000 880 L 1056 744 L 1080 664 L 1080 596 L 1068 520 Z"
        fill={WATER} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      {/* rings of the windpipe below the folds */}
      <line x1={1052} y1={762} x2={1160} y2={762} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <line x1={1038} y1={802} x2={1176} y2={802} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <line x1={1022} y1={842} x2={1192} y2={842} stroke={INK} strokeWidth={7} strokeLinecap="round" />
      {/* the folds, opening and closing in the pinch */}
      <path d={`M 1080 604 L ${1080 + 34 * k} 632 L 1080 660 Z`} fill={RED} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M 1128 604 L ${1128 - 34 * k} 632 L 1128 660 Z`} fill={RED} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      {/* air going down the tube */}
      {packets.map((q, i) => (
        <circle key={i} cx={1104} cy={q.y} r={11} fill="#FFFFFF" stroke={INK} strokeWidth={6} opacity={q.o} />
      ))}
    </g>
  );
};

export const V5: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const lead = (x1: number, y1: number, x2: number, y2: number, p: number) => {
    if (p <= 0) return null;
    return <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke={INK} strokeWidth={7} strokeLinecap="round" />;
  };
  return (
    <g>
      <Ground />
      <Throat p={P(0.02, 0.2)} foldP={P(0.3, 0.5)} />
      {lead(1400, 352, 1152, 356, P(0.22, 0.36))}
      {lead(1400, 496, 1160, 492, P(0.44, 0.58))}
      {lead(1400, 648, 1192, 634, P(0.64, 0.78))}
      <VLabel text="الهوا" x={1520} y={352} p={P(0.22, 0.36)} size={52} />
      <VLabel text="العضم" x={1520} y={496} p={P(0.44, 0.58)} size={52} fill="#FBE3BE" />
      <VLabel text="الغضروف" x={1520} y={648} p={P(0.64, 0.78)} size={52} fill="#F9CBD6" />
      <Stick pose="down" cx={310} />
    </g>
  );
};

/* 6: it differs from one person to the next */
export const V6: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const heads: [number, number, number][] = [[560, 0.5, 0.35], [860, 0.62, 1], [1170, 0.5, 0.6]];
  return (
    <g>
      <Ground />
      {heads.map(([x, s, amp], i) => (
        <g key={i}>
          <Head x={x} y={520 - 470 * s} s={s} showBone={0.9} />
          <g opacity={P(0.2 + i * 0.12, 0.4 + i * 0.12)}>
            <circle cx={x + 300 * s} cy={520 - 470 * s + 330 * s} r={20 + 26 * amp} fill={RED} stroke={INK} strokeWidth={7} />
            <circle cx={x + 300 * s} cy={520 - 470 * s + 330 * s} r={44 + 40 * amp} fill="none" stroke={RED} strokeWidth={7} opacity={0.5} />
          </g>
        </g>
      ))}
      <VLabel text="بيختلف من واحد لواحد" x={860} y={130} p={P(0.45, 0.62)} size={58} />
      <VLabel text="مفيش فلتر واحد يرجّع صوتك" x={880} y={780} p={P(0.7, 0.88)} size={50} fill="#FFF3B0" />
      <Stick pose="left" cx={1615} />
    </g>
  );
};

/* 7: you recognise your own voice last */
export const V7: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  const faces = [720, 1030, 1340];
  return (
    <g>
      <Ground />
      {faces.map((x, i) => (
        <g key={i} opacity={P(0.08 + i * 0.14, 0.26 + i * 0.14)}>
          <circle cx={x} cy={470} r={92} fill={i === 2 ? "#FFE1A8" : "#FFFFFF"} stroke={INK} strokeWidth={O} />
          <circle cx={x - 30} cy={456} r={9} fill={INK} />
          <circle cx={x + 30} cy={456} r={9} fill={INK} />
          <path d={`M ${x - 26} 500 Q ${x} 520 ${x + 26} 500`} fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
          <line x1={x} y1={562} x2={x} y2={700} stroke={INK} strokeWidth={26} strokeLinecap="round" />
          <line x1={x - 90} y1={630} x2={x + 90} y2={630} stroke={INK} strokeWidth={20} strokeLinecap="round" />
          <line x1={x} y1={700} x2={x - 60} y2={800} stroke={INK} strokeWidth={20} strokeLinecap="round" />
          <line x1={x} y1={700} x2={x + 60} y2={800} stroke={INK} strokeWidth={20} strokeLinecap="round" />
          <text x={x} y={370} textAnchor="middle" fontFamily="Cairo, sans-serif" fontWeight={900} fontSize={64}
            fill={i === 2 ? RED : INK} stroke="#FFFFFF" strokeWidth={8} paintOrder="stroke">{i + 1}</text>
        </g>
      ))}
      <VLabel text="بتعرف صوتك آخر واحد" x={1030} y={140} p={P(0.5, 0.66)} size={60} />
      <VLabel text="أصحابك عارفينك بالنسخة اللي في التسجيل" x={1030} y={252} p={P(0.7, 0.88)} size={48} fill="#FFF3B0" />
      <Stick pose="left" cx={1615} />
    </g>
  );
};

/* 8: the recording is not lying */
export const V8: React.FC<{ t0: number; dur: number }> = ({ t0, dur }) => {
  const { P } = useSceneLocal(t0, dur);
  return (
    <g>
      <Ground />
      <Mic x={780} y={640} s={1.1} p={P(0.05, 0.25)} />
      <g opacity={P(0.45, 0.62)} transform="translate(960 380)">
        <circle r={70} fill={GREEN} stroke={INK} strokeWidth={O} />
        <path d="M -30 0 L -8 26 L 34 -26" fill="none" stroke="#FFFFFF" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <VLabel text="التسجيل مش كداب" x={1370} y={620} p={P(0.4, 0.58)} size={62} />
      <VLabel text="بيديك الصوت اللي الناس بتسمعه" x={1340} y={780} p={P(0.6, 0.8)} size={46} fill="#FFF3B0" />
      <Stick pose="right" cx={310} />
    </g>
  );
};

/* The cut comes from ./voice1-timing.ts, which scripts/voice1_prep.py writes
   off the recording's silence map. These numbers are the placeholder cut used
   until the recording lands: eight paragraphs, 117 s. */
const DURS = VOICE_DURS;
export const SEG: [number, number][] = [];
{
  let acc = 0;
  for (const d of DURS) { SEG.push([acc, d]); acc += d; }
}
export const VOICE_TOTAL = DURS.reduce((a, b) => a + b, 0);
export const SEG_START = (i: number) => SEG[i][0];

const Scenes = [V1, V2, V3, V4, V5, V6, V7, V8];

export const VoiceFull: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {VOICE_AUDIO ? <Audio src={staticFile(VOICE_AUDIO)} /> : null}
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
