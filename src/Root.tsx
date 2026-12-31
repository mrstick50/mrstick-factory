import React from "react";
import { Composition } from "remotion";
import { Short, FALLBACK_SCENES } from "./Short";
import { Thumbnail } from "./Thumbnail";
import { CaptionsOnly } from "./CaptionsOnly";
import { Explainer3D } from "./three/Explainer3D";
import { FlatPump } from "./flat/FlatPump";
import { Pump1, Pump4 } from "./flat/PumpDiagram";
import { PumpFull } from "./flat/PumpScenes";
import { StickSheet } from "./flat/MrStickFlat";
import { VoiceFull, VOICE_TOTAL } from "./flat/VoiceScenes";
import { SleepFull, SLEEP_TOTAL } from "./flat/SleepScenes";
import { WaterFull, WATER_TOTAL } from "./flat/WaterScenes";
import { EarthFull, EARTH_TOTAL } from "./flat/EarthScenes";
import { MemFull, MEM_TOTAL } from "./flat/MemoryScenes";
import { SunFull, SUN_TOTAL } from "./flat/SunScenes";
import { ShortProps, ThumbProps } from "./types";

const demoProps: ShortProps = {
  title: "تجربة",
  idea: "تجربة",
  scenes: [
    { i: 0, text: "ماذا لو فهمت كل لغات العالم فجأة؟", start: 0, end: 4, emotion: "shocked", bg: "city", camera: "zoom_in", sfx: "boom", big: "لحظة!" },
    { i: 1, text: "هتفهم كل الناس في أي مكان", start: 4, end: 8, emotion: "happy", bg: "space", camera: "pan_left", sfx: "pop" },
    { i: 2, text: "لكن فيه مشكلة كبيرة", start: 8, end: 12, emotion: "angry", bg: "storm", camera: "shake", sfx: "whoosh" },
  ],
  words: [],
  audioSrc: "",
  totalSeconds: 12,
  fps: 30,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SunFull"
        component={SunFull as any}
        durationInFrames={Math.round(SUN_TOTAL * 30)}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="MemFull"
        component={MemFull as any}
        durationInFrames={Math.round(MEM_TOTAL * 30)}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="EarthFull"
        component={EarthFull as any}
        durationInFrames={Math.round(EARTH_TOTAL * 30)}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="WaterFull"
        component={WaterFull as any}
        durationInFrames={Math.round(WATER_TOTAL * 30)}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="SleepFull"
        component={SleepFull as any}
        durationInFrames={Math.round(SLEEP_TOTAL * 30)}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="VoiceFull"
        component={VoiceFull as any}
        durationInFrames={Math.round(VOICE_TOTAL * 30)}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Short"
        component={Short as any}
        durationInFrames={360}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={demoProps}
        calculateMetadata={({ props }: any) => ({
          durationInFrames: Math.max(30, Math.ceil((props.totalSeconds || 12) * (props.fps || 30))),
          fps: props.fps || 30,
        })}
      />
      <Composition
        id="CaptionsOnly"
        component={CaptionsOnly as any}
        durationInFrames={360}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={demoProps}
        calculateMetadata={({ props }: any) => ({
          durationInFrames: Math.max(30, Math.ceil((props.totalSeconds || 12) * (props.fps || 30))),
          fps: props.fps || 30,
        })}
      />
      <Composition
        id="Explainer3D"
        component={Explainer3D as any}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ title: "Pump", scenes: [], words: [], totalSeconds: 30, fps: 30 }}
        calculateMetadata={({ props }: any) => ({
          durationInFrames: Math.max(30, Math.ceil((props.totalSeconds || 30) * (props.fps || 30))),
          fps: props.fps || 30,
        })}
      />
      <Composition
        id="ExplainerThumb"
        component={Explainer3D as any}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ title: "Pump", scenes: [], words: [], totalSeconds: 3, fps: 30 }}
        calculateMetadata={({ props }: any) => ({
          durationInFrames: Math.max(30, Math.ceil((props.totalSeconds || 3) * (props.fps || 30))),
          fps: props.fps || 30,
        })}
      />
      <Composition
        id="FlatPump"
        component={FlatPump as any}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ title: "الطلمبة" }}
      />
      <Composition id="Pump1" component={Pump1 as any} durationInFrames={300} fps={30} width={1920} height={1080} />
      <Composition id="Pump4" component={Pump4 as any} durationInFrames={240} fps={30} width={1920} height={1080} />
      <Composition id="StickSheet" component={StickSheet as any} durationInFrames={90} fps={30} width={1920} height={1080} />
      <Composition id="PumpFull" component={PumpFull as any} durationInFrames={4941} fps={30} width={1920} height={1080} />
      <Composition
        id="Thumbnail"
        component={Thumbnail as any}
        durationInFrames={1}
        fps={30}
        width={1280}
        height={720}
        defaultProps={{ line1: "لحظة!", line2: "ماذا لو؟", badge: "Mr.Stick" } as ThumbProps}
      />
    </>
  );
};
