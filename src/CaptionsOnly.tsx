import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ShortProps } from "./types";
import { Captions, BigWord } from "./components/Captions";
import { ensureFonts } from "./fonts";
import { YELLOW } from "./theme";

/** Captions on plain black, so an automated check can measure them without scene art. */
export const CaptionsOnly: React.FC<ShortProps> = (props) => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const scenes = props.scenes || [];
  let scene = scenes[0];
  for (const s of scenes) if (t >= s.start && t < s.end) scene = s;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {scene?.big && t < scene.start + 2.2 ? <BigWord text={scene.big} t={t} from={scene.start + 0.08} accent={YELLOW} /> : null}
      <Captions words={props.words || []} scenes={props.scenes || []} t={t} accent={YELLOW} />
    </AbsoluteFill>
  );
};
