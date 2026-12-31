import React, { useEffect, useMemo, useRef } from "react";
import { cancelRender, continueRender, delayRender, useVideoConfig } from "remotion";
import { Scene, Word } from "../types";
import { INK, YELLOW } from "../theme";

const SAFE_BASE = 800; // caption block must stay inside this width (scaled to the frame)
const EDGE = 40;       // and this far from every frame edge
const PAD_X = 20;
const BORDER = 6;
const GAP = 22;
const BASE_FONT = 88;
const MIN_FONT = 40;
const MAX_ROWS = 2;

type Chunk = { id: number; words: Word[]; start: number; end: number; showTo?: number; sceneIndex: number };

const glyphWidth = (s: string, F: number) => [...s].length * 0.6 * F + PAD_X * 2 + BORDER * 2;

const buildChunks = (words: Word[], scenes: Scene[]): Chunk[] => {
  const chunks: Chunk[] = [];
  let cur: Word[] = [];
  const sceneOf = (w: Word) => scenes.findIndex((s) => w.s >= s.start - 0.3 && w.s <= s.end + 0.3);
  const flush = () => {
    if (!cur.length) return;
    chunks.push({ id: chunks.length, words: cur, start: cur[0].s, end: cur[cur.length - 1].e, sceneIndex: sceneOf(cur[0]) });
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (cur.length && sceneOf(w) !== sceneOf(cur[0])) flush();
    cur.push(w);
    const next = words[i + 1];
    const gap = next ? next.s - w.e : 99;
    const endsSentence = /[.!?؟،,]$/.test(w.w);
    if (cur.length >= 3 || gap > 0.42 || endsSentence) flush();
  }
  flush();
  for (let i = 0; i < chunks.length - 1; i++) {
    chunks[i].showTo = Math.min(chunks[i].end + 0.3, chunks[i + 1].start - 0.21);
  }
  if (chunks.length) chunks[chunks.length - 1].showTo = chunks[chunks.length - 1].end + 0.4;
  return chunks;
};

/** Wrap by whole words, and shrink only when a single word is wider than the safe area. */
const layout = (ws: Word[], SAFE: number) => {
  const longest = Math.max(...ws.map((w) => [...w.w].length));
  let F = BASE_FONT;
  while (F > MIN_FONT && glyphWidth("x".repeat(longest), F) > SAFE) F -= 2;
  const rows: Word[][] = [];
  let row: Word[] = [];
  let used = 0;
  for (const w of ws) {
    const gw = glyphWidth(w.w, F);
    const next = row.length ? used + GAP + gw : gw;
    if (row.length && next > SAFE) {
      rows.push(row);
      row = [w];
      used = gw;
    } else {
      row.push(w);
      used = next;
    }
  }
  if (row.length) rows.push(row);
  return { font: F, rows };
};

export const Captions: React.FC<{ words: Word[]; scenes: Scene[]; t: number; accent: string }> = ({ words, scenes, t, accent }) => {
  const { width: frameW } = useVideoConfig();
  const SAFE = Math.round(SAFE_BASE * (frameW / 1080));
  const chunks = useMemo(() => buildChunks(words || [], scenes || []), [words, scenes]);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const checked = useRef<Set<number>>(new Set());
  const frameRef = useRef(0);
  frameRef.current += 1;

  const active = chunks.find((c) => t >= c.start - 0.2 && t <= (c.showTo ?? c.end + 0.3)) || null;

  // ---- assert on the real, rendered pixels' geometry, per chunk ----
  useEffect(() => {
    if (!active || checked.current.has(active.id)) return;
    const handle = delayRender(`caption-assert-${active.id}`);
    const id = requestAnimationFrame(() => {
      try {
        const el = boxRef.current;
        if (!el) {
          cancelRender(new Error(`caption ${active.id}: nothing rendered`));
          return;
        }
        const block = el.getBoundingClientRect();
        const spans = Array.from(el.querySelectorAll("[data-capword]")) as HTMLElement[];
        const boxes = spans.map((s) => s.getBoundingClientRect());
        const problems: string[] = [];
        if (block.left < EDGE) problems.push(`block left ${Math.round(block.left)} < ${EDGE}`);
        if (block.right > frameW - EDGE) problems.push(`block right ${Math.round(block.right)} > ${frameW - EDGE}`);
        boxes.forEach((b, i) => {
          if (b.left < EDGE) problems.push(`word "${spans[i].dataset.capword}" left ${Math.round(b.left)}`);
          if (b.right > frameW - EDGE) problems.push(`word "${spans[i].dataset.capword}" right ${Math.round(b.right)}`);
        });
        // every word of the source line must be on screen
        const rendered = spans.map((s) => s.dataset.capword);
        const expected = active.words.map((w) => w.w);
        if (rendered.join(" ") !== expected.join(" ")) {
          problems.push(`words differ: ${rendered.join(" ")} vs ${expected.join(" ")}`);
        }
        // no second caption layer on this frame
        const activeCount = chunks.filter((c) => t >= c.start - 0.2 && t <= (c.showTo ?? c.end + 0.3)).length;
        if (activeCount > 1) problems.push(`${activeCount} caption layers active`);
        if (problems.length) {
          cancelRender(new Error(`CAPTION ASSERT (chunk ${active.id}, t=${t.toFixed(2)}): ${problems.join("; ")}`));
          return;
        }
        checked.current.add(active.id);
        continueRender(handle);
      } catch (e: any) {
        cancelRender(e instanceof Error ? e : new Error(String(e)));
      }
    });
    return () => {
      cancelAnimationFrame(id);
      try { continueRender(handle); } catch { /* already continued */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  if (!active) return null;

  // a caption box may never hold a fragment: every word must be a whole token of
  // the line the script actually wrote for that scene
  const sceneText = (scenes?.[active.sceneIndex] as any)?.text as string | undefined;
  if (sceneText) {
    const tokens = new Set(sceneText.split(/\s+/).filter(Boolean));
    const bad = active.words.map((w) => w.w).filter((w) => !tokens.has(w));
    if (bad.length) {
      throw new Error(`CAPTION ASSERT: fragment(s) not in the script line: ${bad.join(" | ")}`);
    }
  }

  const { font, rows } = layout(active.words, SAFE);

  // draw-time guard: computed geometry must already be inside the safe area
  const rowWidth = (row: Word[]) => row.reduce((a, w, i) => a + glyphWidth(w.w, font) + (i ? GAP : 0), 0);
  rows.forEach((row) => {
    const w = rowWidth(row);
    if (w > SAFE) {
      throw new Error(`CAPTION ASSERT (chunk ${active.id}): row width ${Math.round(w)} > safe ${SAFE} at font ${font}: ${row.map((x) => x.w).join(" ")}`);
    }
  });
  const appear = Math.min(1, Math.max(0, (t - (active.start - 0.2)) / 0.14));

  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: frameW > 1400 ? 56 : 210, display: "flex", justifyContent: "center" }}>
      <div
        ref={boxRef}
        style={{
          direction: /[\u0600-\u06FF]/.test(active.words.map((w) => w.w).join(" ")) ? "rtl" : "ltr",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          transform: `scale(${0.9 + 0.1 * appear})`,
          opacity: appear,
          maxWidth: SAFE,
        }}
      >
        {rows.map((row, ri) => (
          <div key={ri} style={{ display: "flex", flexDirection: "row", gap: GAP, justifyContent: "center" }}>
            {row.map((w, i) => {
              const on = t >= w.s - 0.05;
              const isNow = t >= w.s - 0.05 && t <= w.e + 0.12;
              return (
                <span
                  key={`${w.s}-${i}`}
                  data-capword={w.w}
                  style={{
                    fontFamily: "Bangers, Cairo, sans-serif",
                    fontWeight: 900,
                    fontSize: font,
                    lineHeight: 1.1,
                    color: isNow ? INK : "#FFFFFF",
                    background: isNow ? YELLOW : "transparent",
                    padding: `2px ${PAD_X}px 8px`,
                    borderRadius: 22,
                    border: `${BORDER}px solid ${isNow ? INK : "transparent"}`,
                    WebkitTextStroke: isNow ? "0px" : "9px " + INK,
                    paintOrder: "stroke fill",
                    textShadow: isNow ? "none" : "0 8px 0 rgba(0,0,0,0.35)",
                    opacity: on ? 1 : 0,
                    whiteSpace: "nowrap",
                    flex: "0 0 auto",
                  }}
                >
                  {w.w}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export const BigWord: React.FC<{ text: string; t: number; from: number; accent: string }> = ({ text, t, from, accent }) => {
  const p = Math.min(1, Math.max(0, (t - from) / 0.28));
  if (!text || p <= 0) return null;
  const pop = 0.5 + 0.5 * p;
  const { width: bw } = useVideoConfig();
  const safeW = Math.round(SAFE_BASE * (bw / 1080));
  const size = Math.max(48, Math.min(100, Math.floor((safeW - 48) / (0.6 * Math.max(1, [...text].length)))));
  return (
    <div style={{ position: "absolute", top: 130, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: "Bangers, Cairo, sans-serif",
          fontWeight: 900,
          fontSize: size,
          direction: /[\u0600-\u06FF]/.test(text) ? "rtl" : "ltr",
          color: accent,
          WebkitTextStroke: `14px ${INK}`,
          paintOrder: "stroke fill",
          transform: `scale(${pop}) rotate(-3deg)`,
          textAlign: "center",
          padding: "0 30px",
          textShadow: "0 14px 0 rgba(0,0,0,0.4)",
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
    </div>
  );
};
