import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ensureFonts } from "../fonts";
import { INK, SKY, WATER, WATER_D, METAL, METAL_D, PALE, RED, GREEN, SUN, GY, WATERY, SH, BD, PIPE, PAIL,
  Label, Leader, Sky, Soil, Pump, Pail, Arrow, Bolt, Cross, Tick, useScene } from "./kit";

type SegProps = { t0: number; dur: number };
const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: SKY }}>
    <svg width="100%" height="100%" viewBox="0 0 1920 1080">{children}</svg>
  </AbsoluteFill>
);

/* S1 - the well, then the pump and its four parts */
export const S1: React.FC<SegProps> = ({ t0, dur }) => {
  const { P } = useScene(t0, dur);
  return (
    <Stage>
      <Sky p={P(0, 0.06)} />
      <Soil p={P(0.03, 0.1)} shaftP={P(0.06, 0.14)} waterP={P(0.1, 0.18)} />
      <Pump p={P(0.16, 0.24)} pistonY={BD.y + 110} pipeFill={0.2} />
      <Leader x1={620} y1={268} x2={BD.x + 120} y2={BD.y - 112} p={P(0.26, 0.3)} />
      <Label text="الذراع" x={500} y={262} p={P(0.26, 0.3)} />
      <Leader x1={1440} y1={296} x2={BD.x + BD.w + 4} y2={BD.y + 80} p={P(0.34, 0.38)} />
      <Label text="الجسم" x={1545} y={300} p={P(0.34, 0.38)} size={58} />
      <Leader x1={520} y1={700} x2={PIPE.x - 6} y2={720} p={P(0.42, 0.46)} />
      <Label text="الأنبوب النازل" x={380} y={694} p={P(0.42, 0.46)} size={56} />
      <Leader x1={1640} y1={430} x2={BD.x + BD.w + 150} y2={BD.y + 172} p={P(0.5, 0.54)} />
      <Label text="الفوهة" x={1660} y={412} p={P(0.5, 0.54)} />
      <Pail p={P(0.56, 0.6)} fill={0} />
      <Bolt p={P(0.62, 0.66)} x={168} y={846} />
      <Label text="من غير كهربا" x={520} y={850} p={P(0.64, 0.68)} size={70} />
    </Stage>
  );
};

/* S2 - the handle goes down and the piston travels down with it */
export const S2: React.FC<SegProps> = ({ t0, dur }) => {
  const { P } = useScene(t0, dur);
  const down = P(0.14, 0.4);
  const pistonY = BD.y + 96 + down * 120;
  return (
    <Stage>
      <Sky p={1} />
      <Soil p={1} waterP={1} />
      <Pump p={1} lever={down} pistonY={pistonY} pipeFill={0.2} valveTop={P(0.4, 0.5)} valveBottom={P(0.4, 0.5)} />
      <Label text="الذراع بينزل" x={430} y={330} p={P(0.16, 0.22)} />
      <Leader x1={560} y1={320} x2={BD.x + 140} y2={BD.y - 96} p={P(0.16, 0.22)} />
      <Label text="والمكبس بينزل معاه" x={400} y={720} p={P(0.42, 0.5)} size={56} />
      <Leader x1={640} y1={700} x2={BD.x + BD.w / 2} y2={pistonY + 16} p={P(0.42, 0.5)} />
      <Tick p={P(0.6, 0.66)} x={1490} y={600} />
      <Label text="قافل على الجسم من جوه" x={1650} y={614} p={P(0.6, 0.66)} size={36} />
    </Stage>
  );
};

/* S3 - two one-way valves drawn large, one down stroke then one up stroke */
const BX = 640, BY = 130, BW = 520, BH = 760;
export const S3: React.FC<SegProps> = ({ t0, dur }) => {
  const { P, at } = useScene(t0, dur);
  const down = P(0.1, 0.38, false);
  const up = P(0.52, 0.8, false);
  const py = BY + 170 + down * 320 - up * 320;
  const upStroke = at(0.46);
  const bottomOpen = upStroke ? 1 : 0;
  const topOpen = upStroke ? 0 : 1;
  const flap = (open: number) => (open ? 38 : 0);
  return (
    <Stage>
      <Sky p={1} />
      <Soil p={1} waterP={1} soilOnly />
      {/* the pump body, magnified */}
      <rect x={BX} y={BY} width={BW} height={BH} rx={20} fill={METAL} stroke={INK} strokeWidth={10} />
      <rect x={BX + 30} y={BY + 30} width={BW - 60} height={BH - 60} fill={PALE} stroke={INK} strokeWidth={7} />
      {/* water below the piston */}
      <rect x={BX + 36} y={py + 34} width={BW - 72} height={BY + BH - 36 - (py + 34)} fill={WATER} />
      {/* water above the piston */}
      <rect x={BX + 36} y={BY + 36} width={BW - 72} height={Math.max(0, py - BY - 36)} fill={WATER} opacity={upStroke ? 0.85 : 0.6} />
      {/* piston with its own valve port */}
      <rect x={BX + 34} y={py} width={BW - 68} height={34} rx={8} fill={METAL_D} stroke={INK} strokeWidth={7} />
      <rect x={BX + BW / 2 - 62} y={py + 8} width={124} height={18} fill={PALE} stroke={INK} strokeWidth={5} />
      <g transform={`rotate(${flap(topOpen)} ${BX + BW / 2 - 62} ${py + 17})`}>
        <rect x={BX + BW / 2 - 62} y={py - 8} width={124} height={16} rx={7} fill={METAL_D} stroke={INK} strokeWidth={6} />
      </g>
      {/* bottom valve port */}
      <rect x={BX + BW / 2 - 70} y={BY + BH - 66} width={140} height={20} fill={PALE} stroke={INK} strokeWidth={5} />
      <g transform={`rotate(${flap(bottomOpen)} ${BX + BW / 2 - 70} ${BY + BH - 56})`}>
        <rect x={BX + BW / 2 - 70} y={BY + BH - 88} width={140} height={16} rx={7} fill={METAL_D} stroke={INK} strokeWidth={6} />
      </g>
      {/* what the water does */}
      {upStroke ? (
        <g>
          <Arrow x={BX + BW / 2} y1={BY + BH - 20} y2={py + 70} p={P(0.52, 0.66)} w={12} color={WATER_D} />
          <Arrow x={BX + BW / 2} y1={py - 40} y2={BY + 70} p={P(0.58, 0.72)} w={12} color={WATER_D} />
        </g>
      ) : (
        <Arrow x={BX + BW / 2} y1={py + 120} y2={py - 30} p={P(0.16, 0.3)} w={12} color={WATER_D} />
      )}
      <Label text={upStroke ? "بتطلع لفوق" : "بتنزل تحت"} x={330} y={320} p={0.9} size={58} />
      <Leader x1={450} y1={330} x2={BX + 60} y2={BY + 140} p={0.9} />
      <Label text="صمام تحت" x={330} y={700} p={0.9} size={52} />
      <Label text={upStroke ? "مفتوح" : "مقفول"} x={330} y={768} p={0.9} size={48} />
      <Leader x1={450} y1={720} x2={BX + BW / 2 - 60} y2={BY + BH - 60} p={0.9} />
      <Label text="صمام في المكبس" x={1645} y={420} p={0.9} size={44} />
      <Label text={upStroke ? "مقفول" : "مفتوح"} x={1645} y={486} p={0.9} size={44} />
      <Leader x1={1540} y1={430} x2={BX + BW / 2 + 64} y2={py + 17} p={0.9} />
      <Label text={upStroke ? "المية طالعة من البئر" : "المية بتعدي من المكبس"} x={1560} y={760} p={0.9} size={48} />
    </Stage>
  );
};

/* S4 - the air pushes, the pump does not suck */
export const S4: React.FC<SegProps> = ({ t0, dur }) => {
  const { P } = useScene(t0, dur);
  const lift = P(0.1, 0.28, false);
  const fill = 0.2 + P(0.24, 0.55) * 0.5;
  return (
    <Stage>
      <Sky p={1} />
      <Soil p={1} waterP={1} />
      <Pump p={1} lever={lift} pistonY={BD.y + 96 - lift * 74} pipeFill={fill} />
      {[SH.x + 56, SH.x + 118, SH.x + SH.w - 56].map((x, i) => (
        <Arrow key={i} x={x} y1={210} y2={WATERY - 14} p={P(0.18 + i * 0.03, 0.34 + i * 0.03)} />
      ))}
      <Label text="الهوا بينزل من السما" x={430} y={300} p={P(0.36, 0.44)} size={54} />
      <Leader x1={600} y1={320} x2={SH.x + 60} y2={430} p={P(0.36, 0.44)} />
      <Label text="وبيدفع على سطح المية" x={430} y={960} p={P(0.46, 0.54)} size={54} />
      <Leader x1={620} y1={930} x2={SH.x + 100} y2={WATERY - 6} p={P(0.46, 0.54)} />
      <Label text="جوّه فراغ" x={1580} y={330} p={P(0.6, 0.68)} size={54} />
      <Leader x1={1450} y1={350} x2={PIPE.x + PIPE.w + 8} y2={PIPE.top + 70} p={P(0.6, 0.68)} />
      <Label text="والمية بتطلع" x={1580} y={640} p={P(0.68, 0.76)} size={54} />
      <Leader x1={1450} y1={630} x2={PIPE.x + PIPE.w + 8} y2={PIPE.top + 210} p={P(0.68, 0.76)} />
    </Stage>
  );
};

/* S5 - a worn seal lets air in, and the pump stops drawing */
export const S5: React.FC<SegProps> = ({ t0, dur }) => {
  const { P } = useScene(t0, dur);
  const leak = P(0.25, 0.45);
  const fill = 0.55 - P(0.45, 0.7) * 0.5;
  const CX = 1470, CY = 690, R = 150;
  return (
    <Stage>
      <Sky p={1} />
      <Soil p={1} waterP={1} />
      <Pump p={1} lever={P(0.15, 0.3, false)} pistonY={BD.y + 96 - P(0.15, 0.3, false) * 60} pipeFill={fill} valveTop={0.6} valveBottom={0.6} />
      {/* magnified cut of the piston and its seal, tied to the body */}
      <line x1={BD.x + BD.w / 2} y1={BD.y + 160} x2={CX - R * 0.6} y2={CY - R * 0.7} stroke={INK} strokeWidth={6} />
      <line x1={BD.x + BD.w / 2} y1={BD.y + 210} x2={CX - R * 0.8} y2={CY + R * 0.5} stroke={INK} strokeWidth={6} />
      <circle cx={CX} cy={CY} r={R} fill="#FFFFFF" stroke={INK} strokeWidth={9} />
      <g clipPath="url(#sealclip)">
        <defs><clipPath id="sealclip"><circle cx={CX} cy={CY} r={R - 6} /></clipPath></defs>
        <rect x={CX - R + 20} y={CY - R + 20} width={34} height={2 * R - 40} fill={METAL} stroke={INK} strokeWidth={6} />
        <rect x={CX + R - 54} y={CY - R + 20} width={34} height={2 * R - 40} fill={METAL} stroke={INK} strokeWidth={6} />
        <rect x={CX - 70} y={CY - 18} width={150} height={36} rx={8} fill={METAL_D} stroke={INK} strokeWidth={7} />
        <path d={`M ${CX + 80} ${CY - 20} l 18 -14 l 10 20 l 16 -12 l 8 22 l -20 12 Z`} fill={RED} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <line x1={CX + 62 + i * 26} y1={CY - 96 - i * 10} x2={CX + 92 + i * 26} y2={CY - 40} stroke={RED} strokeWidth={10} strokeLinecap="round" />
            <path d={`M ${CX + 78 + i * 26} ${CY - 52} L ${CX + 92 + i * 26} ${CY - 40} L ${CX + 100 + i * 26} ${CY - 58}`} fill="none" stroke={RED} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
      </g>
      <Label text="الجلدة باظت" x={1210} y={690} p={P(0.3, 0.38)} size={52} />
      <Label text="والهوا بيدخل من الفتحة" x={1520} y={520} p={P(0.4, 0.48)} size={44} />
      <Label text="المية وقفت" x={380} y={640} p={P(0.74, 0.82)} size={60} />
      <Arrow x={CX - 40} y1={CY + 40} y2={CY - 60} p={leak} w={10} />
    </Stage>
  );
};

/* S6 - water out of the spout, the pail comes back full */
export const S6: React.FC<SegProps> = ({ t0, dur }) => {
  const { P } = useScene(t0, dur);
  const flow = P(0.12, 0.3);
  const fill = P(0.3, 0.7);
  return (
    <Stage>
      <Sky p={1} />
      <Soil p={1} waterP={1} />
      <Pump p={1} lever={P(0.05, 0.12, false)} pistonY={BD.y + 80} pipeFill={0.8} spoutWater={flow} />
      <Pail p={1} fill={fill} />
      <Label text="الفوهة بيصبّ" x={1500} y={560} p={P(0.14, 0.22)} size={52} />
      <Leader x1={1290} y1={545} x2={BD.x + BD.w + 150} y2={BD.y + 176} p={P(0.14, 0.22)} />
      <Label text="الجردل رجع مليان" x={1580} y={620} p={P(0.62, 0.7)} size={54} />
      <Tick p={P(0.66, 0.74)} x={1300} y={610} />
      <Label text="ولا موتور ولا كهربا" x={380} y={640} p={P(0.74, 0.82)} size={54} />
      <Label text="إيد وبس" x={380} y={740} p={P(0.82, 0.9)} size={54} />
    </Stage>
  );
};

/* S7 - water too far down for the air to push up */
export const S7: React.FC<SegProps> = ({ t0, dur }) => {
  const { P } = useScene(t0, dur);
  const waterY = 1000;
  const climb = P(0.15, 0.5) * 0.34;
  return (
    <Stage>
      <Sky p={1} />
      <Soil p={1} waterP={1} waterY={waterY} shaftBottom={1050} />
      <Pump p={1} lever={P(0.1, 0.35, false)} pistonY={BD.y + 60} pipeFill={climb} pipeBottom={1020} />
      <Label text="المية بعيدة تحت" x={360} y={620} p={P(0.2, 0.28)} size={54} />
      <Leader x1={560} y1={640} x2={SH.x + 60} y2={waterY - 10} p={P(0.2, 0.28)} />
      <Label text="والهوا مش قادر يدفعها" x={1540} y={560} p={P(0.45, 0.53)} size={50} />
      <Leader x1={1420} y1={545} x2={PIPE.x + PIPE.w + 8} y2={600} p={P(0.45, 0.53)} />
      <Label text="المية بتقف هنا" x={1520} y={760} p={P(0.6, 0.68)} size={52} />
      <Leader x1={1400} y1={750} x2={PIPE.x + PIPE.w + 8} y2={730} p={P(0.6, 0.68)} />
      <Label text="مش عشان الإيد ضعيفة" x={420} y={960} p={P(0.74, 0.82)} size={54} />
    </Stage>
  );
};

/* S8 - recap: body, seal, two valves, a hand working the lever */
export const S8: React.FC<SegProps> = ({ t0, dur }) => {
  const { P } = useScene(t0, dur);
  const items = [
    { t: "جسم معدني", x: 320 },
    { t: "جلدة محكمة", x: 740 },
    { t: "صمامين اتجاه واحد", x: 1160 },
    { t: "إيد بتعمل الحركة", x: 1580 },
  ];
  return (
    <Stage>
      <Sky p={1} />
      <Soil p={1} waterP={1} soilOnly />
      {items.map((it, i) => (
        <g key={i} opacity={P(0.1 + i * 0.08, 0.18 + i * 0.08)}>
          <rect x={it.x - 150} y={290} width={300} height={310} rx={22} fill="#FFFFFF" stroke={INK} strokeWidth={9} />
          {i === 0 ? (
            <g>
              <rect x={it.x - 60} y={370} width={120} height={160} rx={16} fill={METAL} stroke={INK} strokeWidth={8} />
              <rect x={it.x - 30} y={350} width={60} height={26} rx={8} fill={METAL_D} stroke={INK} strokeWidth={6} />
              <rect x={it.x - 80} y={530} width={160} height={24} rx={6} fill={METAL_D} stroke={INK} strokeWidth={6} />
            </g>
          ) : null}
          {i === 1 ? (
            <g>
              <rect x={it.x - 80} y={360} width={22} height={180} fill={METAL} stroke={INK} strokeWidth={7} />
              <rect x={it.x + 58} y={360} width={22} height={180} fill={METAL} stroke={INK} strokeWidth={7} />
              <rect x={it.x - 56} y={430} width={112} height={30} rx={8} fill={METAL_D} stroke={INK} strokeWidth={7} />
              <path d={`M ${it.x + 40} 420 q 26 22 0 44`} stroke={GREEN} strokeWidth={10} fill="none" strokeLinecap="round" />
            </g>
          ) : null}
          {i === 2 ? (
            <g>
              <rect x={it.x - 90} y={400} width={180} height={18} fill={PALE} stroke={INK} strokeWidth={6} />
              <g transform={`rotate(-32 ${it.x - 70} ${400})`}>
                <rect x={it.x - 70} y={382} width={120} height={16} rx={7} fill={METAL_D} stroke={INK} strokeWidth={6} />
              </g>
              <rect x={it.x - 90} y={500} width={180} height={18} fill={PALE} stroke={INK} strokeWidth={6} />
              <g transform={`rotate(32 ${it.x - 70} ${500})`}>
                <rect x={it.x - 70} y={482} width={120} height={16} rx={7} fill={METAL_D} stroke={INK} strokeWidth={6} />
              </g>
            </g>
          ) : null}
          {i === 3 ? (
            <g>
              <rect x={it.x - 90} y={380} width={180} height={22} rx={10} fill={METAL} stroke={INK} strokeWidth={7} />
              <path d={`M ${it.x + 80} 392 l 30 60`} stroke={METAL_D} strokeWidth={22} strokeLinecap="round" />
              <path d={`M ${it.x - 40} 420 q 0 -46 34 -46 q 34 0 34 46 l 0 46 l -68 0 Z`} fill={SUN} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
              <Arrow x={it.x + 118} y1={540} y2={440} p={1} w={10} />
              <Arrow x={it.x + 118} y1={440} y2={540} p={1} w={10} />
            </g>
          ) : null}
          <Label text={it.t} x={it.x} y={672} p={P(0.14 + i * 0.08, 0.22 + i * 0.08)} size={42} />
        </g>
      ))}
      <Label text="والباقي كله شغل الهوا" x={960} y={790} p={P(0.55, 0.65)} size={66} />
      <Label text="من غير كهربا" x={1160} y={900} p={P(0.7, 0.8)} size={54} />
      <Bolt p={P(0.72, 0.8)} x={960} y={890} />
    </Stage>
  );
};

export const SEGMENTS = [
  { C: S1, t0: 0.0, dur: 27.35 },
  { C: S2, t0: 27.35, dur: 16.13 },
  { C: S3, t0: 43.48, dur: 30.17 },
  { C: S4, t0: 73.65, dur: 24.69 },
  { C: S5, t0: 98.34, dur: 16.01 },
  { C: S6, t0: 114.35, dur: 15.78 },
  { C: S7, t0: 130.13, dur: 20.51 },
  { C: S8, t0: 150.64, dur: 14.06 },
];

export const PumpFull: React.FC = () => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const seg = SEGMENTS.find((s) => t >= s.t0 && t < s.t0 + s.dur) || SEGMENTS[SEGMENTS.length - 1];
  const C = seg.C;
  return (
    <AbsoluteFill style={{ background: SKY }}>
      <Audio src={staticFile("pump-voice.m4a")} />
      <C t0={seg.t0} dur={seg.dur} />
    </AbsoluteFill>
  );
};
