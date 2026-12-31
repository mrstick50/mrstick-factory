import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BgTheme } from "../types";
import { SKY, INK } from "../theme";

const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const Cube: React.FC<{ x: number; y: number; z: number; size: number; color: string; t: number; spin?: number }> = ({
  x, y, z, size, color, t, spin = 1,
}) => {
  const s = size;
  const face = (transform: string): React.CSSProperties => ({
    position: "absolute",
    width: s,
    height: s,
    background: color,
    border: `3px solid ${INK}`,
    transform,
    boxShadow: `inset 0 0 30px rgba(0,0,0,0.25)`,
  });
  const rot = t * 22 * spin;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: s,
        height: s,
        transformStyle: "preserve-3d",
        transform: `translateZ(${z}px) rotateX(${rot * 0.6}deg) rotateY(${rot}deg) translateY(${Math.sin(t * 1.4 + x) * 16}px)`,
      }}
    >
      <div style={face(`translateZ(${s / 2}px)`)} />
      <div style={face(`rotateY(180deg) translateZ(${s / 2}px)`) } />
      <div style={face(`rotateY(90deg) translateZ(${s / 2}px)`)} />
      <div style={face(`rotateY(-90deg) translateZ(${s / 2}px)`)} />
      <div style={face(`rotateX(90deg) translateZ(${s / 2}px)`)} />
      <div style={face(`rotateX(-90deg) translateZ(${s / 2}px)`)} />
    </div>
  );
};

const Skyline: React.FC<{ color: string; accent: string; z: number; y: number; scale: number; theme: BgTheme; t: number }> = ({
  color, accent, z, y, scale, theme, t,
}) => {
  const buildings = [];
  let x = -60;
  for (let i = 0; i < 14; i++) {
    const w = 60 + rnd(i * 3 + 1) * 90;
    const h = 120 + rnd(i * 7 + 2) * 320;
    buildings.push({ x, w, h, i });
    x += w + 16;
  }
  return (
    <svg
      viewBox="0 0 1200 900"
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: 1800 * scale,
        marginLeft: -900 * scale,
        marginTop: -675 * scale,
        transform: `translateY(${y}px) translateZ(${z}px)`,
        opacity: 0.95,
      }}
    >
      {buildings.map((b) => (
        <g key={b.i}>
          <rect x={b.x} y={900 - b.h} width={b.w} height={b.h} fill={color} />
          {theme === "city" || theme === "space"
            ? Array.from({ length: Math.floor(b.h / 60) }).map((_, r) =>
                Array.from({ length: Math.floor(b.w / 40) }).map((_, c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={b.x + 12 + c * 40}
                    y={900 - b.h + 20 + r * 60}
                    width={16}
                    height={22}
                    fill={accent}
                    opacity={rnd(b.i * 100 + r * 10 + c) > 0.45 ? 0.9 : 0.12}
                  />
                ))
              )
            : null}
        </g>
      ))}
    </svg>
  );
};

const Dunes: React.FC<{ a: string; b: string; t: number }> = ({ a, b, t }) => (
  <svg viewBox="0 0 1200 600" style={{ position: "absolute", left: 0, right: 0, bottom: 0, width: "100%" }}>
    <path d={`M0 ${380 + Math.sin(t) * 6} Q 300 250 620 360 T 1200 340 L 1200 600 L 0 600 Z`} fill={a} />
    <path d={`M0 ${470} Q 350 380 700 460 T 1200 430 L 1200 600 L 0 600 Z`} fill={b} />
  </svg>
);

export const World: React.FC<{ theme: BgTheme; t: number; imageSrc?: string }> = ({ theme, t, imageSrc }) => {
  const sky = SKY[theme] || SKY.city;
  if (imageSrc) {
    const drift = Math.sin(t * 0.55) * 18;
    const zoom = 1.06 + Math.sin(t * 0.32) * 0.045;
    return (
      <AbsoluteFill style={{ overflow: "hidden", backgroundColor: sky.top }}>
        <Img
          src={staticFile(imageSrc)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${zoom}) translate(${drift}px, ${-drift * 0.5}px)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "-50%",
            width: "200%",
            top: "68%",
            height: 1100,
            transformOrigin: "50% 0%",
            transform: "rotateX(76deg) translateZ(-40px)",
            backgroundImage: `repeating-linear-gradient(0deg, ${sky.grid} 0px, ${sky.grid} 2px, transparent 2px, transparent 110px), repeating-linear-gradient(90deg, ${sky.grid} 0px, ${sky.grid} 2px, transparent 2px, transparent 130px)`,
            backgroundPosition: `0px ${(t * 90) % 110}px, 0px 0px`,
            opacity: 0.22,
            maskImage: "linear-gradient(180deg, transparent 0%, black 45%, black 100%)",
            WebkitMaskImage: "linear-gradient(180deg, transparent 0%, black 45%, black 100%)",
          }}
        />
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, transparent 30%, rgba(0,0,0,0.62) 100%)" }} />
      </AbsoluteFill>
    );
  }
  const stars = theme === "space" || theme === "city" || theme === "storm";

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 45%, ${sky.bottom} 100%)`, overflow: "hidden" }}>
      {/* sun / moon */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 620,
          width: 900,
          height: 900,
          marginLeft: -450,
          borderRadius: "50%",
          background: `radial-gradient(circle at 50% 50%, ${sky.accent} 0%, ${sky.accent} 38%, transparent 62%)`,
          opacity: 0.55,
          filter: "blur(6px)",
        }}
      />
      {stars
        ? Array.from({ length: 70 }).map((_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${rnd(i + 5) * 100}%`,
                top: `${rnd(i + 77) * 55}%`,
                width: 3 + rnd(i) * 5,
                height: 3 + rnd(i) * 5,
                borderRadius: "50%",
                background: "#fff",
                opacity: 0.35 + 0.6 * Math.abs(Math.sin(t * 1.7 + i)),
              }}
            />
          ))
        : null}

      {/* deep layers */}
      <div style={{ position: "absolute", inset: 0, perspective: 1300, perspectiveOrigin: "50% 52%" }}>
        <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>
          {theme === "desert" ? (
            <Dunes a="#C4621F" b="#8C3A16" t={t} />
          ) : (
            <>
              <Skyline color={sky.ground} accent={sky.accent} z={-900} y={-40} scale={1.25} theme={theme} t={t} />
              <Skyline color={sky.ground} accent={sky.accent} z={-500} y={60} scale={1.0} theme={theme} t={t} />
            </>
          )}

          {/* neon grid floor */}
          <div
            style={{
              position: "absolute",
              left: "-50%",
              width: "200%",
              top: "62%",
              height: 1400,
              transformOrigin: "50% 0%",
              transform: "rotateX(76deg) translateZ(-40px)",
              backgroundImage: `repeating-linear-gradient(0deg, ${sky.grid} 0px, ${sky.grid} 3px, transparent 3px, transparent 90px), repeating-linear-gradient(90deg, ${sky.grid} 0px, ${sky.grid} 3px, transparent 3px, transparent 110px)`,
              backgroundPosition: `0px ${(t * 120) % 90}px, 0px 0px`,
              opacity: 0.55,
              maskImage: "linear-gradient(180deg, transparent 0%, black 22%, black 100%)",
              WebkitMaskImage: "linear-gradient(180deg, transparent 0%, black 22%, black 100%)",
            }}
          />

          {/* floating cubes */}
          <Cube x={110} y={760} z={-260} size={150} color={sky.accent} t={t} spin={0.7} />
          <Cube x={860} y={680} z={-140} size={190} color="#FFFFFF" t={t} spin={-0.55} />
          <Cube x={760} y={1150} z={260} size={130} color={sky.accent} t={t} spin={0.9} />
          <Cube x={60} y={1250} z={120} size={110} color="#FFFFFF" t={t} spin={-0.8} />
        </div>
      </div>

      {/* vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, transparent 40%, rgba(0,0,0,0.55) 100%)" }} />
    </AbsoluteFill>
  );
};
