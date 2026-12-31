import * as THREE from "three";
import { inkMesh } from "./materials";

export type Rig = {
  group: THREE.Group;
  parts: Record<string, THREE.Object3D>;
  anchors: Record<string, THREE.Vector3>;
};

/**
 * A night bedroom with a bed, a ticking clock, a window onto the moon and a
 * waste meter that drains as the nights add up. Same primitives and toon look as the pump.
 */
export const buildBedroom = (): Rig => {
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

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshToonMaterial({ color: "#b98a5a" }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  add("floor", floor);

  const wall = inkMesh(new THREE.BoxGeometry(9, 4.4, 0.16), "#3a5a70", "wall", 1.02);
  wall.position.set(0, 2.2, -2.3);
  add("wall", wall);

  // window onto the night
  const win = new THREE.Group();
  const frame = inkMesh(new THREE.BoxGeometry(1.7, 1.5, 0.12), "#f3e6cf", "window", 1.05);
  const sky = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 0.06), new THREE.MeshBasicMaterial({ color: 0x0d1f3c }));
  sky.position.z = 0.06;
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
  moon.position.set(0.34, 0.32, 0.12);
  const star = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  star.position.set(-0.4, 0.34, 0.12);
  const star2 = star.clone();
  star2.position.set(-0.15, -0.28, 0.12);
  win.add(frame, sky, moon, star, star2);
  win.position.set(-1.55, 2.0, -2.2);
  add("window", win, new THREE.Vector3(-1.55, 2.0, -2.2));

  // bed
  const bed = new THREE.Group();
  const frameB = inkMesh(new THREE.BoxGeometry(1.9, 0.34, 1.2), "#6b4423", "bed", 1.05);
  frameB.position.y = 0.17;
  const mattress = inkMesh(new THREE.BoxGeometry(1.82, 0.2, 1.12), "#f5efe2", "bed", 1.06);
  mattress.position.y = 0.44;
  const pillow = inkMesh(new THREE.BoxGeometry(0.5, 0.16, 0.62), "#ffffff", "bed", 1.08);
  pillow.position.set(-0.6, 0.6, 0);
  const blanket = inkMesh(new THREE.BoxGeometry(1.1, 0.12, 1.16), "#e8392b", "bed", 1.06);
  blanket.position.set(0.34, 0.58, 0);
  const headboard = inkMesh(new THREE.BoxGeometry(0.14, 0.8, 1.2), "#7f1d1d", "bed", 1.06);
  headboard.position.set(-0.95, 0.6, 0);
  bed.add(frameB, mattress, pillow, blanket, headboard);
  bed.position.set(-0.75, 0, 0.45);
  add("bed", bed, new THREE.Vector3(-0.75, 0.7, 0.45));

  // nightstand + clock
  const stand = inkMesh(new THREE.BoxGeometry(0.46, 0.52, 0.44), "#8b5a2b", "stand", 1.05);
  stand.position.set(0.62, 0.26, 0.5);
  add("stand", stand);
  const clock = new THREE.Group();
  const bodyC = inkMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 22), "#111827", "clock", 1.06);
  bodyC.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 22), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  face.rotation.x = Math.PI / 2;
  face.position.z = 0.06;
  const handH = inkMesh(new THREE.BoxGeometry(0.035, 0.1, 0.02), "#111827", "clock", 1.0);
  handH.position.set(0, 0.05, 0.08);
  const handM = inkMesh(new THREE.BoxGeometry(0.03, 0.13, 0.02), "#e8392b", "clock", 1.0);
  handM.position.set(0, 0.06, 0.09);
  clock.add(bodyC, face, handH, handM);
  clock.position.set(0.62, 0.62, 0.5);
  add("clock", clock, new THREE.Vector3(0.62, 0.62, 0.5));
  parts["clockHandH"] = handH;
  parts["clockHandM"] = handM;

  // waste meter
  const meter = new THREE.Group();
  const shell = inkMesh(new THREE.BoxGeometry(0.3, 1.15, 0.12), "#1f2937", "meter", 1.06);
  const fill = inkMesh(new THREE.BoxGeometry(0.2, 1.0, 0.06), "#22c55e", "meterFill", 1.04);
  fill.position.z = 0.06;
  meter.add(shell, fill);
  meter.position.set(1.32, 1.35, -0.35);
  add("meter", meter, new THREE.Vector3(1.32, 1.35, -0.35));
  parts["meterFill"] = fill;

  return { group, parts, anchors };
};
