import * as THREE from "three";
import { inkMesh, surf } from "./materials";

export type Rig = {
  group: THREE.Group;
  parts: Record<string, THREE.Object3D>;
  anchors: Record<string, THREE.Vector3>;
};

/** A warm recording room: desk, microphone on a boom, a recorder, and the sound paths. */
export const buildVoice = (): Rig => {
  const group = new THREE.Group();
  const parts: Record<string, THREE.Object3D> = {};
  const anchors: Record<string, THREE.Vector3> = {};
  const add = (name: string, obj: THREE.Object3D, anchor?: THREE.Vector3) => {
    obj.name = name;
    parts[name] = obj;
    if (anchor) anchors[name] = anchor;
    group.add(obj);
    return obj;
  };

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshPhongMaterial({ color: new THREE.Color("#9b6a3f"), shininess: 8, specular: new THREE.Color(0x2a1d10) }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  add("floor", floor);

  // floorboards
  for (let i = 0; i < 9; i++) {
    const b = surf(new THREE.BoxGeometry(6, 0.04, 0.42), "wood", i % 2 ? "#8a5a2f" : "#7a4d26", "board", 1.02);
    b.position.set(0, 0.02, -1.6 + i * 0.46);
    add("board", b);
  }

  const wall = inkMesh(new THREE.BoxGeometry(10, 4.6, 0.16), "#3f5f74", "wall", 1.02);
  wall.position.set(0, 2.3, -2.4);
  add("wall", wall);

  // sunset window
  const win = new THREE.Group();
  const frame = inkMesh(new THREE.BoxGeometry(1.8, 1.5, 0.12), "#f3e6cf", "window", 1.05);
  const sky = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 0.06), new THREE.MeshBasicMaterial({ color: 0xf0a05a }));
  sky.position.z = 0.06;
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  sun.position.set(0.2, -0.1, 0.12);
  win.add(frame, sky, sun);
  win.position.set(1.6, 2.1, -2.3);
  add("window", win, new THREE.Vector3(1.6, 2.1, -2.3));

  // desk
  const desk = new THREE.Group();
  const top = surf(new THREE.BoxGeometry(2.0, 0.1, 0.9), "wood", "#8b5a2b", "desk", 1.05);
  top.position.y = 0.9;
  for (const dx of [-0.85, 0.85]) {
    const leg = surf(new THREE.BoxGeometry(0.12, 0.9, 0.12), "wood", "#6b4423", "desk", 1.06);
    leg.position.set(dx, 0.45, 0);
    desk.add(leg);
  }
  desk.add(top);
  desk.position.set(-0.5, 0, -0.6);
  add("desk", desk, new THREE.Vector3(-0.5, 1.0, -0.6));

  // microphone on a boom
  const mic = new THREE.Group();
  const base = surf(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 18), "steel", "#9aa4af", "mic", 1.06);
  base.position.y = 0.03;
  const pole = surf(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 12), "steel", "#b9c2cc", "mic", 1.08);
  pole.position.y = 0.6;
  const boom = surf(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 12), "steel", "#b9c2cc", "mic", 1.08);
  boom.rotation.z = Math.PI / 2.3;
  boom.position.set(0.26, 1.18, 0);
  const capsule = inkMesh(new THREE.CapsuleGeometry(0.1, 0.16, 8, 18), "#4b5563", "mic", 1.08);
  capsule.rotation.z = Math.PI / 2.3;
  capsule.position.set(0.55, 1.3, 0);
  const grille = surf(new THREE.TorusGeometry(0.1, 0.02, 8, 18), "steel", "#cfd6dd", "mic", 1.1);
  grille.rotation.y = Math.PI / 2;
  grille.rotation.z = Math.PI / 2.3;
  grille.position.set(0.66, 1.35, 0);
  grille.scale.setScalar(0.9);
  mic.add(base, pole, boom, capsule, grille);
  mic.position.set(-0.75, 1.0, -0.35);
  add("mic", mic, new THREE.Vector3(-0.75, 1.35, -0.35));

  // recorder / phone on the desk
  const rec = new THREE.Group();
  const bodyR = inkMesh(new THREE.BoxGeometry(0.34, 0.06, 0.5), "#111827", "recorder", 1.06);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.2), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  screen.position.set(0, 0.035, -0.08);
  rec.add(bodyR, screen);
  rec.position.set(-0.15, 1.0, -0.5);
  add("recorder", rec, new THREE.Vector3(-0.15, 1.0, -0.5));

  // the two sound paths: air (out of the mouth) and body (through the skull)
  const waves = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const arc = inkMesh(new THREE.TorusGeometry(0.16 + i * 0.1, 0.02, 8, 20, Math.PI * 0.8), "#ffc93c", "waves", 1.09);
    arc.rotation.y = Math.PI / 2;
    arc.rotation.z = -0.6;
    arc.position.set(-0.15 - i * 0.09, 1.55 + i * 0.02, 0.42);
    waves.add(arc);
  }
  add("waves", waves, new THREE.Vector3(-0.15, 1.55, 0.45));

  const bodyPath = inkMesh(new THREE.TorusGeometry(0.42, 0.03, 8, 26, Math.PI * 0.55), "#7dd3fc", "bodypath", 1.08);
  bodyPath.rotation.y = Math.PI / 2;
  bodyPath.rotation.z = 0.9;
  bodyPath.position.set(0.05, 1.5, 0);
  add("bodypath", bodyPath, new THREE.Vector3(0.05, 1.5, 0));

  return { group, parts, anchors };
};
