import { BgTheme } from "./types";

export const INK = "#0E0E14";
export const RED = "#E8392B";
export const RED_DARK = "#A81E17";
export const YELLOW = "#FFC93C";
export const CREAM = "#FFF4DF";

export const SKY: Record<BgTheme, { top: string; mid: string; bottom: string; accent: string; grid: string; ground: string }> = {
  city:   { top: "#120A28", mid: "#3A1B5E", bottom: "#8E2E63", accent: "#FF4D8D", grid: "#FF4D8D", ground: "#1A0E2E" },
  space:  { top: "#03040C", mid: "#0B1436", bottom: "#1B2A6B", accent: "#5CE1E6", grid: "#5CE1E6", ground: "#070A1C" },
  desert: { top: "#FF7A29", mid: "#FFA84D", bottom: "#FFD98A", accent: "#E2571E", grid: "#7A2B12", ground: "#8C3A16" },
  room:   { top: "#2B1A12", mid: "#4A2B1B", bottom: "#7A4A2A", accent: "#FFB347", grid: "#3A2013", ground: "#241209" },
  lab:    { top: "#04201F", mid: "#0B3B36", bottom: "#12655B", accent: "#3BE8B0", grid: "#3BE8B0", ground: "#04201F" },
  school: { top: "#0F3050", mid: "#1B5E86", bottom: "#3E9BB8", accent: "#FFD166", grid: "#FFD166", ground: "#0B2338" },
  storm:  { top: "#101820", mid: "#25333F", bottom: "#41535F", accent: "#9FE3FF", grid: "#9FE3FF", ground: "#0A1116" },
};
