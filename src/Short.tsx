import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ShortProps, Scene } from "./types";
import { World } from "./components/World";
import { MrStick } from "./components/MrStick";
import { Captions, BigWord } from "./components/Captions";
import { PopBurst, Flash, SpeedLines, IconField } from "./components/Effects";
import { Crowd } from "./components/Crowd";
import { ensureFonts } from "./fonts";
import { INK, YELLOW, RED } from "./theme";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const FALLBACK_SCENES: Scene[] = [
  { i: 0, text: "تجربة", start: 0, end: 3, emotion: "shocked", bg: "city", camera: "zoom_in", sfx: "boom" },
];

export const Short: React.FC<ShortProps> = (props) => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const scenes = props.scenes && props.scenes.length ? props.scenes : FALLBACK_SCENES;
  let idx = scenes.findIndex((s) => t >= s.start && t < s.end);
  if (idx < 0) idx = t < scenes[0].start ? 0 : scenes.length - 1;
  const scene = scenes[idx];
  const dur = Math.max(0.35, scene.end - scene.start);
  const p = clamp((t - scene.start) / dur);
  const accent = props.accent || YELLOW;

  // ---- camera ----
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let shake = 0;
  switch (scene.camera) {
    case "zoom_in":
      scale = interpolate(p, [0, 1], [1.0, 1.2]);
      break;
    case "zoom_out":
      scale = interpolate(p, [0, 1], [1.22, 1.02]);
      break;
    case "push":
      scale = interpolate(p, [0, 1], [1.06, 1.34]);
      ty = interpolate(p, [0, 1], [0, -40]);
      break;
    case "pan_left":
      scale = 1.14;
      tx = interpolate(p, [0, 1], [70, -70]);
      break;
    case "pan_right":
      scale = 1.14;
      tx = interpolate(p, [0, 1], [-70, 70]);
      break;
    case "shake":
      scale = 1.12;
      shake = 26;
      break;
    case "whip":
      scale = interpolate(p, [0, 0.6], [1.0, 1.45]);
      break;
    default:
      scale = 1.04;
  }
  // punch on scene entry
  const entry = clamp((t - scene.start) / 0.22);
  scale += (1 - entry) * 0.16;
  if (shake > 0) {
    tx += Math.sin(t * 47.3) * shake;
    ty += Math.cos(t * 53.1) * shake * 0.7;
  }

  const energy = scene.emotion === "shocked" ? 0.45 : scene.emotion === "angry" ? 1.15 : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: INK, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
          transformOrigin: "50% 52%",
        }}
      >
        <World theme={scene.bg} t={t} imageSrc={scene.imageSrc} />

        <Crowd t={t} seed={idx + 1} count={4} />
        {/* spotlight behind the character for depth */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 420,
            width: 1100,
            height: 1100,
            marginLeft: -550,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(255,255,255,0.20) 0%, ${accent}33 38%, transparent 68%)`,
            filter: "blur(18px)",
          }}
        />
        {/* character */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 290,
            width: 820,
            height: 1230,
            marginLeft: -410,
            transform: `scale(${0.72 + 0.28 * entry}) rotate(${(1 - entry) * -6}deg)`,
            filter: "drop-shadow(0 26px 26px rgba(0,0,0,0.55)) drop-shadow(0 0 30px rgba(255,255,255,0.42))",
          }}
        >
          <MrStick emotion={scene.emotion} t={t} energy={energy} talking />
        </div>
        {/* out-of-focus foreground, reads as depth */}
        <div
          style={{
            position: "absolute",
            left: -140,
            bottom: -160,
            width: 620,
            height: 420,
            borderRadius: "50%",
            background: "rgba(0,0,0,0.55)",
            filter: "blur(46px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -160,
            bottom: -190,
            width: 700,
            height: 440,
            borderRadius: "50%",
            background: "rgba(0,0,0,0.5)",
            filter: "blur(50px)",
          }}
        />

        <SpeedLines t={t} intensity={scene.camera === "shake" || scene.camera === "whip" ? 0.9 : 0.15} />
        <IconField t={t} seed={idx + 1} energy={scene.emotion === "shocked" ? 0.6 : 1} />
        <PopBurst t={t} from={scene.start} color={scene.emotion === "angry" ? RED : YELLOW} />
        <Flash t={t} from={scene.start} />
      </AbsoluteFill>

      {/* caption band */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 760,
          background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.30) 40%, rgba(0,0,0,0.72) 100%)",
        }}
      />

      {scene.big && t < scene.start + 2.2 ? <BigWord text={scene.big} t={t} from={scene.start + 0.08} accent={accent} /> : null}
      <Captions words={props.words || []} scenes={scenes} t={t} accent={accent} />

      {/* brand badge */}
      <div
        style={{
          position: "absolute",
          top: 64,
          right: 52,
          display: "flex",
          alignItems: "center",
          gap: 14,
          background: RED,
          border: `6px solid ${INK}`,
          borderRadius: 999,
          padding: "10px 26px 12px",
          boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
        }}
      >
        <span style={{ fontFamily: "Bangers, Cairo, sans-serif", fontSize: 46, color: "#fff", letterSpacing: 1 }}>Mr.Stick</span>
      </div>

      {props.audioSrc ? <Audio src={staticFile(props.audioSrc)} /> : null}
    </AbsoluteFill>
  );
};
