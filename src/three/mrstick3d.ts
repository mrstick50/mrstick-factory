import * as THREE from "three";
import { inkMesh, surf } from "./materials";

export type StickRig = { group: THREE.Group; parts: Record<string, THREE.Object3D> };

/** Mr Stick as real geometry, with named face parts so expressions can be animated. */
export const buildMrStick = (): StickRig => {
  const g = new THREE.Group();
  const parts: Record<string, THREE.Object3D> = {};
  const put = (n: string, o: THREE.Object3D) => {
    o.name = n;
    parts[n] = o;
    g.add(o);
    return o;
  };

  const legs = new THREE.Group();
  const l1 = inkMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.7, 12), "#111827", "leg", 1.12);
  l1.position.set(-0.13, 0.35, 0);
  const l2 = l1.clone();
  l2.position.x = 0.13;
  const foot1 = surf(new THREE.BoxGeometry(0.24, 0.1, 0.38), "rubber", "#0f172a", "foot", 1.1);
  foot1.position.set(-0.13, 0.05, 0.05);
  const foot2 = foot1.clone();
  foot2.position.x = 0.13;
  legs.add(l1, l2, foot1, foot2);
  put("legs", legs);

  const body = new THREE.Group();
  const robe = inkMesh(new THREE.CylinderGeometry(0.28, 0.4, 0.76, 20), "#e8392b", "body", 1.06);
  robe.position.y = 1.06;
  const collar = inkMesh(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 18), "#b91c1c", "body", 1.08);
  collar.position.y = 1.45;
  // the hooded cape from his thumbnail: a shoulder cape, a hood behind the head, a gold trim
  const cape = inkMesh(new THREE.ConeGeometry(0.52, 0.95, 22, 1, true), "#c81f18", "cape", 1.05);
  cape.position.y = 1.02;
  cape.rotation.y = Math.PI;
  const capeTrim = inkMesh(new THREE.TorusGeometry(0.3, 0.025, 8, 24), "#ffc93c", "cape", 1.08);
  capeTrim.rotation.x = Math.PI / 2;
  capeTrim.position.y = 1.44;
  // the hood sits behind and above the head so the face stays open
  const hood = inkMesh(new THREE.SphereGeometry(0.4, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), "#c81f18", "hood", 1.06);
  hood.position.set(0, 1.86, -0.16);
  hood.rotation.x = -0.9;
  const hoodBack = inkMesh(new THREE.SphereGeometry(0.34, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), "#a81812", "hood", 1.05);
  hoodBack.position.set(0, 1.7, -0.26);
  hoodBack.rotation.x = -1.5;
  body.add(cape, capeTrim, hood, hoodBack);
  const star = inkMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 5), "#ffc93c", "star", 1.09);
  star.rotation.x = Math.PI / 2;
  star.position.set(0, 1.12, 0.4);
  const button1 = surf(new THREE.SphereGeometry(0.032, 10, 8), "steel", "#f8fafc", "button", 1.2);
  button1.position.set(0, 1.3, 0.34);
  const button2 = button1.clone();
  button2.position.set(0, 1.16, 0.37);
  body.add(robe, collar, star, button1, button2);
  put("body", body);

  const head = new THREE.Group();
  const skull = inkMesh(new THREE.SphereGeometry(0.33, 26, 20), "#fff6e5", "head", 1.05);
  head.add(skull);
  const browL = inkMesh(new THREE.BoxGeometry(0.13, 0.04, 0.05), "#111827", "browL", 1.0);
  browL.position.set(-0.11, 0.13, 0.29);
  const browR = browL.clone();
  browR.name = "browR";
  browR.position.x = 0.11;
  const eyeL = inkMesh(new THREE.SphereGeometry(0.052, 12, 10), "#111827", "eyeL", 1.0);
  eyeL.position.set(-0.11, 0.03, 0.3);
  const eyeR = eyeL.clone();
  eyeR.name = "eyeR";
  eyeR.position.x = 0.11;
  const mouth = inkMesh(new THREE.SphereGeometry(0.07, 12, 10), "#111827", "mouth", 1.0);
  mouth.scale.set(1.1, 0.75, 0.5);
  mouth.position.set(0, -0.13, 0.29);
  head.add(browL, browR, eyeL, eyeR, mouth);
  head.position.set(0, 1.78, 0);
  put("head", head);
  parts["browL"] = browL;
  parts["browR"] = browR;
  parts["eyeL"] = eyeL;
  parts["eyeR"] = eyeR;
  parts["mouth"] = mouth;

  const armL = new THREE.Group();
  const a1 = inkMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.48, 10), "#111827", "arm", 1.12);
  a1.position.y = -0.24;
  const glove1 = inkMesh(new THREE.SphereGeometry(0.095, 12, 10), "#111827", "glove", 1.1);
  glove1.position.y = -0.5;
  armL.add(a1, glove1);
  armL.position.set(-0.36, 1.38, 0);
  put("armL", armL);

  const armR = armL.clone();
  armR.name = "armR";
  armR.position.set(0.36, 1.38, 0);
  put("armR", armR);

  return { group: g, parts };
};
