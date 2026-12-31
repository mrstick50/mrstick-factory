export type Emotion = "happy" | "shocked" | "smug" | "angry" | "sad" | "excited";
export type BgTheme = "city" | "space" | "desert" | "room" | "lab" | "school" | "storm";
export type Camera = "zoom_in" | "zoom_out" | "shake" | "pan_left" | "pan_right" | "push" | "whip";

export type Word = { w: string; s: number; e: number };

export type Scene = {
  i: number;
  text: string;
  start: number;
  end: number;
  emotion: Emotion;
  bg: BgTheme;
  camera: Camera;
  sfx: string;
  big?: string;
  imageSrc?: string;
};

export type ShortProps = {
  title: string;
  idea: string;
  scenes: Scene[];
  words: Word[];
  audioSrc: string;
  totalSeconds: number;
  fps: number;
  accent?: string;
};

export type ThumbProps = {
  line1: string;
  line2: string;
  badge?: string;
};
