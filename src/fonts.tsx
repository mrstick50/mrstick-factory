import { continueRender, delayRender, staticFile } from "remotion";

let started = false;

export const ensureFonts = () => {
  if (started || typeof document === "undefined") return;
  started = true;
  const handle = delayRender("loading-fonts");
  const defs = [
    { family: "Cairo", file: "fonts/Cairo.ttf" },
    { family: "NotoKufi", file: "fonts/NotoKufiArabic.ttf" },
    { family: "Bangers", file: "fonts/Bangers.ttf" },
  ];
  Promise.all(
    defs.map(async (d) => {
      try {
        const face = new FontFace(d.family, `url(${staticFile(d.file)})`, { weight: "200 1000" });
        await face.load();
        (document as any).fonts.add(face);
      } catch (e) {
        // keep rendering even if a font fails
      }
    })
  )
    .then(() => continueRender(handle))
    .catch(() => continueRender(handle));
};
