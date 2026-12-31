import React from "react";
import { AbsoluteFill } from "remotion";
import { MrStick } from "./components/MrStick";
import { ensureFonts } from "./fonts";
import { ThumbProps } from "./types";
import { INK, YELLOW, RED } from "./theme";

const wrapFit = (text: string, maxWidth: number, sizes: number[], maxLines = 3) => {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  for (const size of sizes) {
    const perLine = Math.max(1, Math.floor(maxWidth / (0.52 * size)));
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const next = cur ? cur + " " + w : w;
      if ([...next].length <= perLine) cur = next;
      else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    if (lines.length <= maxLines) return { size, lines };
  }
  return { size: sizes[sizes.length - 1], lines: words.slice(0, maxLines) };
};

export const Thumbnail: React.FC<ThumbProps> = ({ line1, line2, badge }) => {
  ensureFonts();
  const fitted = wrapFit(line1, 620, [92, 84, 76, 68, 60, 54, 48], 3);
  const f2 = Math.min(84, Math.max(44, Math.floor(560 / (0.52 * Math.max(1, [...(line2 || "")].length)))));
  return (
    <AbsoluteFill style={{ background: "linear-gradient(140deg, #2A0F4A 0%, #7A1F5C 55%, #FF7A29 100%)", overflow: "hidden" }}>
      {/* rays */}
      <svg viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 18 }).map((_, i) => {
          const a = (i / 18) * Math.PI * 2;
          return (
            <polygon
              key={i}
              points={`640,360 ${640 + Math.cos(a) * 1600},${360 + Math.sin(a) * 1600} ${640 + Math.cos(a + 0.09) * 1600},${360 + Math.sin(a + 0.09) * 1600}`}
              fill="#FFFFFF"
              opacity={0.06}
            />
          );
        })}
      </svg>

      <div style={{ position: "absolute", left: 40, top: 132, width: 660, direction: "ltr", textAlign: "center" }}>
        <div
          style={{
            fontFamily: "Bangers, Cairo, sans-serif",
            fontWeight: 900,
            fontSize: fitted.size,
            lineHeight: 1.12,
            color: "#fff",
            WebkitTextStroke: `16px ${INK}`,
            paintOrder: "stroke fill",
            textShadow: "0 14px 0 rgba(0,0,0,0.4)",
          }}
        >
          {fitted.lines.map((ln, i) => (
            <div key={i} style={{ whiteSpace: "nowrap", marginBottom: 4 }}>{ln}</div>
          ))}
        </div>
        <div
          style={{
            marginTop: 22,
            display: "inline-block",
            fontFamily: "Bangers, Cairo, sans-serif",
            fontWeight: 900,
            fontSize: f2,
            color: INK,
            background: YELLOW,
            border: `12px solid ${INK}`,
            borderRadius: 28,
            padding: "6px 30px 16px",
            transform: "rotate(-2.5deg)",
          }}
        >
          {line2}
        </div>
      </div>

      <div style={{ position: "absolute", right: 14, bottom: -8, width: 392, height: 706, overflow: "visible" }}>
        <MrStick emotion="shocked" t={0.42} energy={1} />
      </div>

      <div
        style={{
          position: "absolute",
          top: 22,
          left: 40,
          right: "auto",
          background: RED,
          border: `8px solid ${INK}`,
          borderRadius: 20,
          padding: "8px 26px 12px",
          fontFamily: "Bangers, Cairo, sans-serif",
          fontWeight: 900,
          fontSize: 40,
          color: "#fff",
          transform: "rotate(3deg)",
        }}
      >
        {badge || "Mr.Stick"}
      </div>
    </AbsoluteFill>
  );
};
