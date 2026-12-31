import React from "react";
import { Img, staticFile } from "remotion";

/**
 * Cut-out puppet built from the character art in his own thumbnails.
 * Each pose is a separate transparent PNG; the renderer swaps poses on word
 * boundaries (mouth flap, arm gesture) and bobs the figure, which is how
 * cut-out animation actually moves. No code-built body.
 */

export type PuppetPose = "neutral" | "talk" | "talk2" | "think" | "hold" | "run" | "point";

export const POSE_FILE: Record<PuppetPose, string> = {
  neutral: "gen/poses/07-sea.png",
  talk: "gen/poses/01-voice.png",
  talk2: "gen/poses/06-sun.png",
  think: "gen/poses/05-memory.png",
  hold: "gen/poses/09-time.png",
  run: "gen/poses/09-time.png",
  point: "gen/poses/09-time.png",
};

export const Puppet: React.FC<{
  pose: PuppetPose;
  altPose?: PuppetPose;
  talking?: boolean;
  x: number;
  y: number;
  height: number;
  bob?: number;
  lean?: number;
  flip?: boolean;
  shadow?: boolean;
  warm?: number;
}> = ({ pose, altPose = "talk", talking = false, x, y, height, bob = 0, lean = 0, flip = false, shadow = true, warm = 0 }) => {
  const src = POSE_FILE[talking ? altPose : pose] || POSE_FILE[pose];
  const width = height * 0.75;
  const colour = warm ? `saturate(${1 + warm * 0.1}) sepia(${warm * 0.14}) brightness(${1 + warm * 0.02})` : undefined;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        transform: `translateY(${bob}px) rotate(${lean}deg) scaleX(${flip ? -1 : 1})`,
        transformOrigin: "50% 100%",
      }}
    >
      {shadow ? (
        <div
          style={{
            position: "absolute",
            left: "10%",
            right: "10%",
            bottom: -height * 0.012,
            height: height * 0.06,
            borderRadius: "50%",
            background: "radial-gradient(50% 50% at 50% 50%, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.4) 52%, rgba(0,0,0,0) 100%)",
            filter: "blur(3px)",
          }}
        />
      ) : null}
      <Img
        src={staticFile(src)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", filter: colour }}
      />
    </div>
  );
};
