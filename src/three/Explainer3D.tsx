import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Audio, Img, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { buildPump } from "./pump";
import { buildBedroom } from "./bedroom";
import { buildVoice } from "./voice";
import { buildMrStick } from "./mrstick3d";
import { Captions, BigWord } from "../components/Captions";
import { Puppet, PuppetPose, POSE_FILE } from "../components/Puppet";
import { POSE_BBOX } from "../poseBBox";
import { ensureFonts } from "../fonts";
import { YELLOW, INK } from "../theme";

export type CamMove = {
  part?: string;
  target?: number[];
  radius: number;
  height: number;
  from: number;
  to: number;
  fov: number;
  shake?: number;
};

export type Label = { part: string; text: string; dx?: number; dy?: number; at?: number; until?: number };
export type Arrow = { from: string; to: string; label?: string };

export type ExplainerScene = {
  text: string;
  emotion?: string;
  start: number;
  end: number;
  cam: CamMove;
  labels?: Label[];
  arrows?: Arrow[];
  exploded?: number;
  highlight?: string;
  water?: number;
  pumpSpeed?: number;
  big?: string;
  pose?: string;
  shot?: { from: { h: number; x: number; y: number }; to: { h: number; x: number; y: number } };
};

export type ExplainerProps = {
  title: string;
  scenes: ExplainerScene[];
  words: { w: string; s: number; e: number }[];
  audioSrc?: string;
  totalSeconds: number;
  fps: number;
  palette?: { sky: string; ground: string; accent: string };
  stage?: string;
  backdrop?: string;
  puppet?: { pose?: PuppetPose; altPose?: PuppetPose; height?: number; x?: number; y?: number; flip?: boolean; still?: boolean };
  thumbTitle?: string;
  thumbKicker?: string;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const PALETTE = { sky: "#2a5b86", ground: "#c98b4b", accent: "#ffc93c" };

export const Explainer3D: React.FC<ExplainerProps> = (props) => {
  ensureFonts();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  const scenes = props.scenes?.length ? props.scenes : [];
  let idx = scenes.findIndex((s) => t >= s.start && t < s.end);
  if (idx < 0) idx = t < (scenes[0]?.start ?? 0) ? 0 : scenes.length - 1;
  const scene = scenes[idx] || { text: "", start: 0, end: 1, cam: { radius: 5, height: 2.2, from: 0.5, to: 1.2, fov: 40 } };
  const p = Math.min(1, Math.max(0, (t - scene.start) / Math.max(0.4, scene.end - scene.start)));

  const rig = useMemo(() => {
    if (props.stage === "bedroom") return buildBedroom() as any;
    if (props.stage === "voice") return buildVoice() as any;
    return buildPump();
  }, [props.stage]);
  const stick = useMemo(() => buildMrStick(), []);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [handle] = React.useState(() => delayRender("explainer3d-init"));
  const fitCache = useRef<Map<number, number>>(new Map());

  // ---- camera pose (pure, so the overlay can use it too) ----
  const baseTarget = scene.cam.part && rig.anchors[scene.cam.part] ? rig.anchors[scene.cam.part] : new THREE.Vector3(0, 1.0, 0);
  // one stable frame for every shot: the machine and Mr Stick stay put, only the camera moves
  const tgt = scene.cam.target;
  const target = tgt ? new THREE.Vector3(tgt[0], tgt[1], tgt[2]) : new THREE.Vector3(0.12, 1.0, 0);
  const orbit = lerp(scene.cam.from, scene.cam.to, easeInOut(p));
  const radius = scene.cam.radius * lerp(1.06, 0.94, p);
  const shake = scene.cam.shake ? Math.sin(t * 41) * scene.cam.shake : 0;
  const camPos = new THREE.Vector3(
    target.x + Math.cos(orbit) * radius + shake,
    target.y + scene.cam.height + Math.sin(t * 1.3) * 0.02,
    target.z + Math.sin(orbit) * radius
  );

  const camera = useMemo(() => {
    const c = new THREE.PerspectiveCamera(scene.cam.fov, width / height, 0.1, 100);
    c.position.copy(camPos);
    c.lookAt(target);
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.start, frame]);

  const project = (v: THREE.Vector3) => {
    const p2 = v.clone().project(camera);
    return { x: (p2.x * 0.5 + 0.5) * width, y: (-p2.y * 0.5 + 0.5) * height, z: p2.z };
  };

  // ---- renderer ----
  useLayoutEffect(() => {
    if (!mountRef.current) return;
    if (!rendererRef.current) {
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x000000, 0);
      rendererRef.current = renderer;
      mountRef.current.appendChild(renderer.domElement);

      const sc = new THREE.Scene();
      sc.fog = new THREE.Fog(new THREE.Color("#2a5b86"), 14, 30);
      const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5b3f28, 0.85);
      const key = new THREE.DirectionalLight(0xfff0d0, 2.3);
      key.position.set(3.6, 6.4, 3.4);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -5;
      key.shadow.camera.right = 5;
      key.shadow.camera.top = 5;
      key.shadow.camera.bottom = -5;
      key.shadow.bias = -0.0006;
      const rim = new THREE.DirectionalLight(0x8fd8ff, 1.7);
      rim.position.set(-4.2, 3.4, -4.2);
      const fill = new THREE.DirectionalLight(0xffe6c0, 0.5);
      fill.position.set(-2.5, 1.4, 4.0);
      stick.group.position.set(-0.42, props.backdrop ? 0.12 : 0, 0.6);
      stick.group.rotation.y = 0.45;
      stick.group.scale.setScalar(props.backdrop ? 0.74 : 0.66);
      sc.add(hemi, key, rim, fill, rig.group, stick.group);
      sceneRef.current = sc;
      cameraRef.current = camera;
      continueRender(handle);
    }
    // ---- per-frame animation ----
    const sc = sceneRef.current!;
    // painted-set mode: the code world is off every frame, only the character stands on it
    rig.group.visible = !props.backdrop;
    stick.group.visible = !props.puppet;
    sc.background = null;
    const cam = cameraRef.current!;
    const pumpSpeed = scene.pumpSpeed ?? 0;
    const swing = Math.sin(t * (pumpSpeed > 0 ? 6.0 : 0.8)) * (pumpSpeed > 0 ? 0.42 : 0.03);
    const h = rig.parts["handle"];
    const ps = rig.parts["piston"];
    if (h) h.rotation.z = swing;
    if (ps) ps.position.y = 0.82 + Math.sin(t * (pumpSpeed > 0 ? 6.0 : 0.8)) * 0.14;

    const ex = scene.exploded ?? 0;
    const body = rig.parts["body"];
    const valve = rig.parts["valve"];
    const spout = rig.parts["spout"];
    const water = rig.parts["water"];
    if (body) body.position.y = ex * 0.4;
    if (valve) valve.position.x = 0.4 + ex * 0.35;
    if (spout) spout.position.x = 0.3 + ex * 0.75;
    if (water) {
      const level = Math.max(0.001, scene.water ?? 0);
      water.scale.y = level;
      water.visible = level > 0.01;
    }

    if (props.stage === "bedroom") {
      const hh = rig.parts["clockHandH"];
      const hm = rig.parts["clockHandM"];
      if (hh) hh.rotation.z = -t * 0.35;
      if (hm) hm.rotation.z = -t * (scene.pumpSpeed ? 3.2 : 0.5);
      const fill = rig.parts["meterFill"] as THREE.Mesh;
      if (fill) {
        const level = Math.max(0.04, Math.min(1, scene.water ?? 1));
        fill.scale.y = level;
        fill.position.y = -0.5 + (1.0 * level) / 2;
        const mat = fill.material as THREE.MeshToonMaterial;
        if (mat && mat.color) mat.color.set(level > 0.75 ? "#22c55e" : level > 0.45 ? "#f59e0b" : "#ef4444");
      }
    }

    // Mr Stick: breath, blink, mouth on the words, brows per emotion
    const beat = t * 2 * Math.PI * 1.5;
    const activeWord = (props.words || []).find((w) => t >= w.s && t <= w.e);
    const mouth = stick.parts["mouth"] as THREE.Mesh;
    if (mouth) {
      const open = activeWord ? 0.5 + 0.9 * Math.abs(Math.sin(t * 17)) : 0.35;
      mouth.scale.y = 0.7 * open;
      mouth.scale.x = 1.1;
    }
    const blinkPhase = t % 3.4;
    const blink = blinkPhase < 0.12 ? 0.08 : 1;
    const eyeL = stick.parts["eyeL"] as THREE.Mesh;
    const eyeR = stick.parts["eyeR"] as THREE.Mesh;
    if (eyeL) eyeL.scale.y = blink;
    if (eyeR) eyeR.scale.y = blink;
    const browL = stick.parts["browL"] as THREE.Mesh;
    const browR = stick.parts["browR"] as THREE.Mesh;
    const emo = scene.emotion || "happy";
    const browUp = emo === "shocked" ? 0.05 : emo === "happy" || emo === "excited" ? 0.02 : -0.02;
    const browTilt = emo === "thinking" || emo === "curious" ? 0.22 : emo === "shocked" ? -0.1 : 0;
    if (browL) {
      browL.position.y = 0.13 + browUp + Math.sin(beat * 0.5) * 0.004;
      browL.rotation.z = browTilt;
    }
    if (browR) {
      browR.position.y = 0.13 + browUp;
      browR.rotation.z = -browTilt;
    }
    if (mouth && emo === "shocked" && !activeWord) mouth.scale.y = 1.1;
    stick.group.position.y = Math.sin(beat) * 0.035;
    const armL = stick.parts["armL"] as THREE.Object3D;
    const armR = stick.parts["armR"] as THREE.Object3D;
    const head = stick.parts["head"] as THREE.Object3D;
    if (armL) armL.rotation.z = 0.25 + Math.sin(beat * 0.8) * 0.35 + (scene.highlight ? 0.5 : 0);
    if (armR) armR.rotation.z = -0.25 - Math.sin(beat * 0.8 + 0.6) * 0.35 - (scene.highlight ? 0.5 : 0);
    if (head) {
      head.rotation.y = Math.sin(t * 0.9) * 0.22 + 0.3;
      head.rotation.z = Math.sin(beat * 0.5) * 0.06;
      head.position.y = 1.78 + Math.sin(beat) * 0.012;
    }
    // he looks at what he is explaining: shift the pupils toward the target in his own space
    if (eyeL && eyeR) {
      const local = stick.group.worldToLocal(target.clone());
      const lookX = Math.max(-0.05, Math.min(0.05, (local.x - stick.group.position.x) * 0.03));
      eyeL.position.x = -0.11 + lookX;
      eyeR.position.x = 0.11 + lookX;
      const lookY = Math.max(-0.03, Math.min(0.03, (local.y - 1.75) * 0.03));
      eyeL.position.y = 0.03 + lookY;
      eyeR.position.y = 0.03 + lookY;
    }
    const stickBody = stick.parts["body"] as THREE.Object3D;
    if (stickBody) {
      stickBody.rotation.z = Math.sin(beat * 0.5) * 0.05;
      stickBody.position.y = Math.sin(beat) * 0.012;
    }
    const stickLegs = stick.parts["legs"] as THREE.Object3D;
    if (stickLegs) stickLegs.rotation.z = Math.sin(beat * 0.5) * -0.03;

    // highlight: pulse emissive on the named part
    Object.entries(rig.parts).forEach(([name, obj]) => {
      (obj as THREE.Object3D).traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.isMesh && !mesh.userData.isOutline) {
          const mat = mesh.material as THREE.MeshToonMaterial;
          if (mat && mat.emissive) {
            const on = scene.highlight === name;
            mat.emissive.set(on ? new THREE.Color(PALETTE.accent) : new THREE.Color(0x000000));
            mat.emissiveIntensity = on ? 0.35 + Math.sin(t * 6) * 0.1 : 0;
          }
        }
      });
    });

    // ---- auto-fit: pull the camera back until the whole subject sits inside 90% of the frame ----
    cam.fov = scene.cam.fov;
    cam.aspect = width / height;
    const fitBox = new THREE.Box3();
    ["body", "lever", "piston", "spout", "suction"].forEach((n) => {
      const o = rig.parts[n];
      if (o) fitBox.expandByObject(o);
    });
    fitBox.expandByObject(stick.group);
    const dir = camPos.clone().sub(target);
    const unit = dir.clone().normalize();
    const cached = fitCache.current.get(idx);
    const minD = scene.cam.radius * 0.18;
    const maxD = scene.cam.radius * 1.6;
    let dist = cached ?? dir.length();
    let worst = 0;
    for (let attempt = 0; attempt < (cached ? 0 : 6); attempt++) {
      cam.position.copy(target).addScaledVector(unit, dist);
      cam.lookAt(target);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      worst = 0;
      for (const x of [fitBox.min.x, fitBox.max.x])
        for (const y of [fitBox.min.y, fitBox.max.y])
          for (const z of [fitBox.min.z, fitBox.max.z]) {
            const c = new THREE.Vector3(x, y, z).project(cam);
            worst = Math.max(worst, Math.abs(c.x), Math.abs(c.y));
          }
      if (Math.abs(worst - 0.88) < 0.02) break;
      // move closer or further until the subject fills about 88% of the frame
      // worst is the subject half-extent in NDC: divide to fill, i.e. move in when it is small
      dist = Math.min(maxD, Math.max(minD, dist * (Math.max(0.05, worst) / 0.88)));
    }
    if (!cached) fitCache.current.set(idx, dist);
    // ---- gate: the subject must stay inside the frame, every tenth frame ----
    if (frame % 10 === 0) {
      sc.updateMatrixWorld(true);
      const box = new THREE.Box3();
      // the subject: the machine core and the character. Scenery may bleed, they may not.
      ["body", "lever", "piston", "spout", "suction"].forEach((n) => {
        const o = rig.parts[n];
        if (o) box.expandByObject(o);
      });
      box.expandByObject(stick.group);
      const corners: THREE.Vector3[] = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        corners.push(new THREE.Vector3(x, y, z).project(cam));
      }
      const out = corners.find((c) => Math.abs(c.x) > 0.985 || Math.abs(c.y) > 0.985);
      if (out) {
        cancelRender(new Error(`FRAMING FAIL: scene ${idx} subject outside frame at t=${t.toFixed(2)} (ndc ${out.x.toFixed(2)},${out.y.toFixed(2)})`));
      }
    }

    rendererRef.current!.render(sc, cam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  // ---- shot: every scene pushes or pulls, so the frame is never static ----
  const shotSpan = Math.max(0.001, scene.end - scene.start);
  const shotP = easeInOut(Math.min(1, Math.max(0, (t - scene.start) / shotSpan)));
  const baseH = props.puppet?.height ?? height * 0.62;
  const pupH = scene.shot ? lerp(scene.shot.from.h, scene.shot.to.h, shotP) * (height / 1080) : baseH;
  const pupX = scene.shot ? lerp(scene.shot.from.x, scene.shot.to.x, shotP) * (width / 1920) : (props.puppet?.x ?? width * 0.3);
  const pupY = scene.shot ? lerp(scene.shot.from.y, scene.shot.to.y, shotP) * (height / 1080) : (props.puppet?.y ?? height - baseH - height * 0.05);
  const chest = { x: pupX + pupH * 0.75 * 0.46, y: pupY + pupH * 0.55 };
  // the set pushes in a little more slowly than the character, which reads as depth
  const setScale = 1 + (pupH / Math.max(1, baseH) - 1) * 0.22;

  // ---- hard gate: the character's ink must stay inside the frame, with margin ----
  if (props.puppet) {
    const poseName = ((scene as any).pose as PuppetPose) || props.puppet.pose || "neutral";
    const file = POSE_FILE[poseName] || POSE_FILE.neutral;
    const key = file.split("/").pop()!.replace(".png", "");
    const bb = POSE_BBOX[key];
    if (!bb) {
      cancelRender(new Error(`CROP GATE: no ink box for pose "${key}" (run scripts/pose_bbox.py)`));
    } else {
      const boxW = pupH * 0.75;
      const inkL = pupX + bb[0] * boxW;
      const inkT = pupY + bb[1] * pupH;
      const inkR = pupX + bb[2] * boxW;
      const inkB = pupY + bb[3] * pupH;
      const M = 18;
      if (inkL < M || inkT < M || inkR > width - M || inkB > height - M) {
        cancelRender(
          new Error(
            `CROP GATE t=${t.toFixed(2)} scene=${scene.start.toFixed(1)}: character ink ` +
              `[${inkL.toFixed(0)},${inkT.toFixed(0)} - ${inkR.toFixed(0)},${inkB.toFixed(0)}] ` +
              `outside the ${width}x${height} frame`,
          ),
        );
      }
    }
  }

  const labels = scene.labels || [];
  const arrows = scene.arrows || [];

  return (
    <AbsoluteFill style={{ background: props.backdrop ? "#0b1420" : `radial-gradient(120% 90% at 50% 8%, #4d86b8 0%, #2a5b86 45%, #14283a 100%)` }}>
      {props.backdrop ? (
        <Img
          src={staticFile(props.backdrop)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: "saturate(1.05) blur(0.6px)",
            transform: `scale(${setScale})`,
            transformOrigin: `${((chest.x / width) * 100).toFixed(2)}% ${((chest.y / height) * 100).toFixed(2)}%`,
          }}
        />
      ) : null}
      <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />
      {props.puppet ? (() => {
        const talking = (props.words || []).some((w) => t >= w.s && t <= w.e);
        // pose swaps: the scene's own pose while listening, a talking pose on the words
        const flap = talking ? (Math.floor(t * 3.2) % 2 === 0 ? props.puppet.pose : props.puppet.altPose || "talk") : props.puppet.pose;
        return (
          <Puppet
            pose={((scene as any).pose as PuppetPose) || props.puppet.pose || "neutral"}
            altPose={(props.puppet.altPose as PuppetPose) || "talk"}
            talking={talking && Math.floor(t * 3.2) % 2 === 0}
            x={pupX}
            y={pupY}
            height={pupH}
            bob={props.puppet.still ? 0 : Math.sin(t * 2 * Math.PI * 1.4) * height * 0.004}
            lean={props.puppet.still ? 0 : Math.sin(t * 1.1) * 0.6}
            warm={1}
            flip={props.puppet.flip}
          />
        );
      })() : null}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(120% 75% at 50% 42%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.45) 100%)" }} />

      {/* annotation layer, projected from the same camera */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {arrows.map((a, i) => {
          const from = rig.anchors[a.from];
          const to = rig.anchors[a.to];
          if (!from || !to) return null;
          const p1 = project(from);
          const p2 = project(to);
          const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
          const head = 16;
          return (
            <g key={`a${i}`}>
              <line x1={p1.x} y1={p1.y} x2={p2.x - Math.cos(ang) * head} y2={p2.y - Math.sin(ang) * head} stroke="#ff2d2d" strokeWidth={9} strokeLinecap="round" />
              <polygon
                points={`${p2.x},${p2.y} ${p2.x - Math.cos(ang - 0.4) * head * 1.5},${p2.y - Math.sin(ang - 0.4) * head * 1.5} ${p2.x - Math.cos(ang + 0.4) * head * 1.5},${p2.y - Math.sin(ang + 0.4) * head * 1.5}`}
                fill="#ff2d2d"
              />
            </g>
          );
        })}
        {props.backdrop
          ? (() => {
              const s = height / 1080;
              const mic = { x: width * 0.155, y: height * 0.575 };
              const head = props.puppet ? chest : project(rig.anchors["bodypath"]);
              const sw = 11 * s;
              return (
                <g>
                  {[0, 1, 2].map((i) => {
                    const r = (96 + i * 52) * s;
                    const cx = mic.x + (96 + i * 10) * s;
                    return (
                      <path
                        key={`w${i}`}
                        d={`M ${cx} ${mic.y - r * 0.55} A ${r} ${r} 0 0 1 ${cx} ${mic.y + r * 0.55}`}
                        fill="none"
                        stroke={YELLOW}
                        strokeWidth={sw}
                        strokeLinecap="round"
                      />
                    );
                  })}
                  <path
                    d={`M ${mic.x + 150 * s} ${mic.y} Q ${(mic.x + head.x) / 2} ${Math.min(mic.y, head.y) - 120 * s} ${head.x} ${head.y}`}
                    fill="none"
                    stroke="#7dd3fc"
                    strokeWidth={sw}
                    strokeDasharray={`${30 * s} ${20 * s}`}
                    strokeLinecap="round"
                  />
                  <g transform={`translate(${mic.x} ${mic.y}) scale(${s * 0.78})`}>
                    <defs>
                      <linearGradient id="micBody" x1="0" y1="0" x2="1" y2="0.2">
                        <stop offset="0%" stopColor="#f3f7fb" />
                        <stop offset="45%" stopColor="#cfd8e2" />
                        <stop offset="100%" stopColor="#8b98a6" />
                      </linearGradient>
                      <linearGradient id="micStand" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#eef3f8" />
                        <stop offset="55%" stopColor="#b9c4d0" />
                        <stop offset="100%" stopColor="#7c8896" />
                      </linearGradient>
                      <radialGradient id="micGlow" cx="0.5" cy="0.5" r="0.5">
                        <stop offset="0%" stopColor="rgba(255,190,90,0.55)" />
                        <stop offset="100%" stopColor="rgba(255,190,90,0)" />
                      </radialGradient>
                    </defs>
                    <circle cx={0} cy={-40} r={210} fill="url(#micGlow)" />
                    <line x1={6} y1={16} x2={6} y2={196} stroke="#3b2a12" strokeWidth={30} strokeLinecap="round" opacity={0.35} />
                    <line x1={0} y1={10} x2={0} y2={196} stroke="url(#micStand)" strokeWidth={26} strokeLinecap="round" />
                    <line x1={0} y1={10} x2={0} y2={196} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.55} />
                    <line x1={-70} y1={204} x2={70} y2={204} stroke="url(#micStand)" strokeWidth={26} strokeLinecap="round" />
                    <line x1={-70} y1={204} x2={70} y2={204} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.5} />
                    <rect x={-44} y={-116} width={88} height={132} rx={40} fill="url(#micBody)" stroke={INK} strokeWidth={14} />
                    <path d={`M -44 -62 A 44 44 0 0 1 44 -62`} fill="#6b7785" stroke={INK} strokeWidth={12} />
                    <path d={`M -30 -100 Q -34 -50 -28 -8`} stroke="#ffffff" strokeWidth={10} strokeLinecap="round" opacity={0.5} fill="none" />
                    {[-40, -14, 12].map((yy) => (
                      <line key={yy} x1={-24} y1={yy} x2={24} y2={yy} stroke={INK} strokeWidth={8} strokeLinecap="round" opacity={0.85} />
                    ))}
                    <path d={`M 44 -70 Q 56 -30 44 6`} stroke="#ffb45a" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.75} />
                  </g>
                </g>
              );
            })()
          : null}
        {labels.map((l, i) => {
          const anchor = rig.anchors[l.part];
          if (!anchor) return null;
          const partObj = rig.parts[l.part];
          if (partObj) {
            const pb = new THREE.Box3().setFromObject(partObj);
            if (!pb.containsPoint(anchor)) {
              cancelRender(new Error(`LABEL FAIL: "${l.text}" anchor outside part "${l.part}"`));
            }
          }
          const shownFrom = scene.start + (l.at ?? 0.35);
          const shownTo = l.until ? scene.start + l.until : scene.end;
          if (t < shownFrom || t > shownTo) return null;
          const pt =
            props.puppet && l.part === "bodypath" ? chest : project(anchor);
          const w = Math.min(430, 40 + l.text.length * 30);
          const pptr = props.puppet ? pupX + pupH * 0.75 + 30 : -1;
          const bx = Math.min(width - w - 50, Math.max(50, Math.max(pt.x + (l.dx ?? 150) + (props.puppet ? 210 : 0), pptr)));
          const by = Math.min(height - 430, Math.max(150, pt.y + (l.dy ?? -120)));
          return (
            <g key={`l${i}`} style={{ opacity: Math.min(1, Math.max(0, (t - scene.start - 0.35) / 0.25)) }}>
              <line x1={pt.x} y1={pt.y} x2={bx} y2={by + 40} stroke="#0a0a0a" strokeWidth={7} strokeLinecap="round" />
              <circle cx={pt.x} cy={pt.y} r={11} fill={YELLOW} stroke="#0a0a0a" strokeWidth={4} />
              <rect x={bx} y={by} width={w} height={80} rx={18} fill={YELLOW} stroke="#0a0a0a" strokeWidth={7} />
              <text x={bx + 22} y={by + 57} fontFamily="Bangers, Cairo, sans-serif" fontSize={52} fill={INK} letterSpacing={0.5}>
                {l.text}
              </text>
            </g>
          );
        })}
      </svg>

      {props.thumbTitle ? (
        <div style={{ position: "absolute", top: 210, left: 60, right: 60 }}>
          {props.thumbKicker ? (
            <div style={{ display: "inline-block", background: "#e8392b", border: `7px solid ${INK}`, borderRadius: 16, padding: "4px 22px 8px", marginBottom: 18 }}>
              <span style={{ fontFamily: "Bangers, Cairo, sans-serif", fontSize: 56, color: "#fff", letterSpacing: 1 }}>{props.thumbKicker}</span>
            </div>
          ) : null}
          <div style={{ fontFamily: "Bangers, Cairo, sans-serif", fontSize: 96, lineHeight: 1.02, color: "#fff", WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke fill" } as any}>
            {props.thumbTitle}
          </div>
        </div>
      ) : null}

      {scene.big ? <BigWord text={scene.big} t={t} from={scene.start + 0.1} accent={YELLOW} /> : null}
      <Captions words={props.words || []} scenes={(props.scenes || []) as any} t={t} accent={YELLOW} />

      <div
        style={{
          position: "absolute",
          top: 64,
          right: 52,
          display: "flex",
          alignItems: "center",
          background: "#e8392b",
          border: `6px solid ${INK}`,
          borderRadius: 999,
          padding: "10px 26px 12px",
          boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
        }}
      >
        <span style={{ fontFamily: "Bangers, Cairo, sans-serif", fontSize: 44, color: "#fff", letterSpacing: 1 }}>Mr.Stick</span>
      </div>

      {props.audioSrc ? <Audio src={staticFile(props.audioSrc)} /> : null}
    </AbsoluteFill>
  );
};
