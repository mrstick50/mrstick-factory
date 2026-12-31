import React from "react";
import { staticFile } from "remotion";

/* His character, exactly as he drew him: the four reference images, background
   cut away, placed at the size and footing the rig had. Nothing is redrawn,
   recoloured or flattened. */

export type CharPose = "up" | "right" | "left" | "down";

type M = { file: string; x0: number; y0: number; w: number; h: number; feetX: number };

/* x0,y0,w,h: the character's own box inside the 1600 square. feetX: the middle
   of the shoes, so the feet can be put on the floor line. */
const CANVAS = 1600;
const CHAR: Record<CharPose, M> = {
  up:    { file: "char/point-up.png",    x0: 145, y0: 84,  w: 1187, h: 1361, feetX: 574.3 },
  right: { file: "char/point-right.png", x0: 145, y0: 120, w: 1257, h: 1325, feetX: 574.2 },
  left:  { file: "char/point-left.png",  x0: 120, y0: 118, w: 1211, h: 1327, feetX: 574.4 },
  down:  { file: "char/point-down.png",  x0: 201, y0: 131, w: 1087, h: 1309, feetX: 558.2 },
};

export const CHAR_H = 432;   // about 40 percent of the 1080 frame height

export const Char: React.FC<{ pose: CharPose; cx?: number; bottom?: number }> = ({
  pose, cx = 310, bottom = 902,
}) => {
  const c = CHAR[pose];
  const k = CHAR_H / c.h;                 // pixels per source pixel
  const side = CANVAS * k;                // the whole square, scaled
  const left = cx - c.feetX * k;
  const top = bottom - (c.y0 + c.h) * k;
  return <image href={staticFile(c.file)} x={left} y={top} width={side} height={side} />;
};
