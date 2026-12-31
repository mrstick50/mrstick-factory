import * as THREE from "three";
import { inkMesh, surf, boltRing } from "./materials";

export type PumpRig = {
  group: THREE.Group;
  parts: Record<string, THREE.Object3D>;
  anchors: Record<string, THREE.Vector3>;
};

const pipeBetween = (a: THREE.Vector3, b: THREE.Vector3, r: number, name: string) => {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = surf(new THREE.CylinderGeometry(r, r, len, 16), "painted", "#2f9bd6", name, 1.06);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return m;
};

/** A collar where two pipe sections meet. */
const collar = (at: THREE.Vector3, r: number) => {
  const c = surf(new THREE.CylinderGeometry(r, r, 0.07, 16), "steel", "#b9c2cc", "collar", 1.08);
  c.position.copy(at);
  return c;
};

/**
 * A hand water pump: tall barrel with bands and bolts, a lever on a hinge,
 * a piston seen through a window, a spout with a flange, a suction line with
 * collars down into a stone well, and a bucket on the rim.
 */
export const buildPump = (): PumpRig => {
  const group = new THREE.Group();
  const parts: Record<string, THREE.Object3D> = {};
  const add = (name: string, obj: THREE.Object3D) => {
    obj.name = name;
    parts[name] = obj;
    group.add(obj);
    return obj;
  };

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshPhongMaterial({ color: new THREE.Color("#b98a5a"), shininess: 6, specular: new THREE.Color(0x2a1d10) }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  add("ground", ground);

  // horizon: distant hills so the ground is not a flat wedge
  for (let i = 0; i < 7; i++) {
    const h = surf(new THREE.SphereGeometry(1.6 + (i % 3) * 0.5, 16, 10), "stone", i % 2 ? "#8f8a6f" : "#7d7a5f", "hill", 1.02);
    h.scale.set(1.8, 0.42, 1.0);
    h.position.set(-11 + i * 3.6, -0.2, -11 - (i % 3) * 2.5);
    add("hill", h);
  }
  // a strip of scrub between the pump and the hills
  for (let i = 0; i < 14; i++) {
    const b = surf(new THREE.ConeGeometry(0.16 + (i % 3) * 0.05, 0.5 + (i % 4) * 0.12, 7), "stone", i % 2 ? "#6b7d4a" : "#5c6d3f", "bush", 1.05);
    b.position.set(-7 + i * 1.05, 0.22, -3.2 - (i % 4) * 0.55);
    add("bush", b);
  }
  // foreground: a second crate corner and tall grass, close to camera
  for (let i = 0; i < 6; i++) {
    const g = surf(new THREE.ConeGeometry(0.05, 0.55 + (i % 3) * 0.15, 5), "stone", "#6f8449", "grass", 1.06);
    g.position.set(-1.9 + i * 0.12, 0.28, 1.85 - (i % 2) * 0.1);
    g.rotation.z = (i % 3 - 1) * 0.12;
    add("grass", g);
  }

  // stone slabs under the pump
  for (let i = 0; i < 5; i++) {
    const s = surf(new THREE.BoxGeometry(0.5, 0.05, 0.42), "stone", i % 2 ? "#9a9186" : "#8b8277", "slab", 1.04);
    s.position.set(-0.7 + i * 0.52, 0.02, 0.75 + (i % 2) * 0.08);
    s.rotation.y = (i % 3) * 0.2;
    add("slab", s);
  }

  // ---- well: individual stones, wooden rim, bucket ----
  const well = new THREE.Group();
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + ring * 0.3;
      const st = surf(new THREE.BoxGeometry(0.24, 0.2, 0.17), "stone", i % 2 ? "#a29a8c" : "#7c7365", "well", 1.1);
      st.position.set(Math.cos(a) * 0.42, 0.11 + ring * 0.2, Math.sin(a) * 0.42);
      st.rotation.y = -a;
      st.rotation.z = (i % 3 - 1) * 0.05;
      well.add(st);
    }
  }
  const rimW = inkMesh(new THREE.TorusGeometry(0.42, 0.05, 10, 26), "#7a5230", "well", 1.06);
  rimW.rotation.x = Math.PI / 2;
  rimW.position.y = 0.42;
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 20), new THREE.MeshBasicMaterial({ color: 0x060606 }));
  hole.position.y = 0.36;
  well.add(rimW, hole);
  const bucket = new THREE.Group();
  const bk = surf(new THREE.CylinderGeometry(0.13, 0.11, 0.22, 14), "wood", "#9c6b3f", "bucket", 1.07);
  const band1 = surf(new THREE.TorusGeometry(0.13, 0.014, 8, 16), "steel", "#b9c2cc", "bucket", 1.1);
  band1.rotation.x = Math.PI / 2;
  band1.position.y = 0.06;
  const handle = surf(new THREE.TorusGeometry(0.13, 0.012, 8, 16, Math.PI), "steel", "#b9c2cc", "bucket", 1.1);
  handle.position.y = 0.11;
  bucket.add(bk, band1, handle);
  bucket.position.set(0.3, 0.45, -0.3);
  well.add(bucket);
  well.position.set(0.98, 0, -0.78);
  add("well", well);

  // ---- wooden platform ----
  const base = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const plank = surf(new THREE.BoxGeometry(0.38, 0.1, 1.15), "wood", i % 2 ? "#8b5a2b" : "#7d4f26", "base", 1.05);
    plank.position.set(-0.57 + i * 0.39, 0.05, 0);
    base.add(plank);
  }
  const brace1 = surf(new THREE.BoxGeometry(1.5, 0.06, 0.1), "wood", "#6b4423", "base", 1.06);
  brace1.position.set(0, 0.11, 0.48);
  const brace2 = brace1.clone();
  brace2.position.z = -0.48;
  base.add(brace1, brace2);
  add("base", base);

  // ---- barrel: tall, banded, bolted ----
  const body = new THREE.Group();
  const barrel = surf(new THREE.CylinderGeometry(0.27, 0.3, 1.45, 26), "painted", "#e8392b", "body", 1.06);
  barrel.position.y = 0.85;
  const capFlange = surf(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 26), "painted", "#b91c1c", "body", 1.07);
  capFlange.position.y = 1.6;
  const cap = surf(new THREE.CylinderGeometry(0.28, 0.3, 0.1, 26), "painted", "#7f1d1d", "body", 1.07);
  cap.position.y = 1.68;
  const footFlange = surf(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 26), "painted", "#b91c1c", "body", 1.07);
  footFlange.position.y = 0.16;
  body.add(barrel, capFlange, cap, footFlange);
  for (const y of [0.55, 1.0, 1.45]) {
    const band = surf(new THREE.TorusGeometry(0.29, 0.018, 8, 28), "steel", "#9aa4af", "body", 1.1);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    body.add(band);
  }
  body.add(boltRing(0.29, 8, 1.64));
  // window onto the piston
  const winFrame = surf(new THREE.BoxGeometry(0.26, 0.6, 0.05), "steel", "#9aa4af", "body", 1.04);
  winFrame.position.set(0, 0.92, 0.28);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.02), new THREE.MeshBasicMaterial({ color: 0x1a0505 }));
  winGlass.position.set(0, 0.92, 0.31);
  body.add(winFrame, winGlass);
  add("body", body);

  // ---- piston ----
  const piston = new THREE.Group();
  const plunger = surf(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 18), "steel", "#d7dde4", "piston", 1.08);
  plunger.position.set(0, 0, 0.26);
  const rod = surf(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 12), "steel", "#c8ced6", "piston", 1.08);
  rod.position.set(0, 0.4, 0.13);
  rod.rotation.x = 0.2;
  piston.add(plunger, rod);
  piston.position.set(0, 0.92, 0);
  add("piston", piston);

  // ---- lever on a hinge ----
  const hinge = new THREE.Group();
  const plate1 = surf(new THREE.BoxGeometry(0.05, 0.26, 0.16), "steel", "#9aa4af", "hinge", 1.08);
  plate1.position.set(-0.09, 1.72, 0);
  const plate2 = plate1.clone();
  plate2.position.x = 0.09;
  const pin = surf(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 12), "steel", "#e2e8ee", "hinge", 1.1);
  pin.rotation.z = Math.PI / 2;
  pin.position.set(0, 1.78, 0);
  hinge.add(plate1, plate2, pin);
  add("hinge", hinge);

  const lever = new THREE.Group();
  const arm = surf(new THREE.BoxGeometry(1.25, 0.075, 0.09), "painted", "#f59e0b", "lever", 1.08);
  arm.position.set(0.6, 0, 0);
  const armTip = surf(new THREE.BoxGeometry(0.2, 0.09, 0.1), "painted", "#e08c07", "lever", 1.08);
  armTip.position.set(1.12, 0, 0);
  const grip = surf(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 14), "rubber", "#1a1a1a", "lever", 1.1);
  grip.rotation.x = Math.PI / 2;
  grip.position.set(1.24, 0, 0);
  const link = surf(new THREE.CylinderGeometry(0.028, 0.028, 0.44, 10), "steel", "#c8ced6", "lever", 1.06);
  link.position.set(0.28, -0.23, 0);
  lever.add(arm, armTip, grip, link);
  lever.position.set(0, 1.78, 0);
  add("lever", lever);

  // ---- spout with flange ----
  const spout = new THREE.Group();
  const pipe = surf(new THREE.CylinderGeometry(0.085, 0.095, 0.42, 16), "painted", "#2f9bd6", "spout", 1.07);
  pipe.rotation.z = -1.0;
  pipe.position.set(0.16, -0.12, 0);
  const flange = surf(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), "steel", "#b9c2cc", "spout", 1.09);
  flange.rotation.z = -1.0;
  flange.position.set(0.02, 0.03, 0);
  const lip = surf(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 16), "steel", "#b9c2cc", "spout", 1.09);
  lip.rotation.z = -1.0;
  lip.position.set(0.34, -0.29, 0);
  spout.add(pipe, flange, lip);
  spout.position.set(0.28, 1.2, 0);
  add("spout", spout);

  // ---- suction line with collars and a foot valve ----
  const suction = new THREE.Group();
  const p1 = pipeBetween(new THREE.Vector3(0.96, 0.4, -0.76), new THREE.Vector3(0.58, 0.86, -0.42), 0.075, "suction");
  const p2 = pipeBetween(new THREE.Vector3(0.58, 0.86, -0.42), new THREE.Vector3(0.58, 0.42, -0.42), 0.075, "suction");
  const p3 = pipeBetween(new THREE.Vector3(0.58, 0.42, -0.42), new THREE.Vector3(0.06, 0.55, -0.1), 0.075, "suction");
  suction.add(p1, p2, p3, collar(new THREE.Vector3(0.58, 0.86, -0.42), 0.095), collar(new THREE.Vector3(0.58, 0.42, -0.42), 0.095));
  const foot = surf(new THREE.ConeGeometry(0.11, 0.16, 12), "steel", "#9aa4af", "suction", 1.08);
  foot.position.set(0.96, 0.34, -0.76);
  suction.add(foot);
  add("suction", suction);

  // ---- water: stream + puddle ----
  const water = new THREE.Group();
  const stream = surf(new THREE.CylinderGeometry(0.045, 0.06, 0.76, 14), "painted", "#5cc9f5", "water", 1.05);
  stream.position.set(0.62, 0.45, 0);
  const puddle = surf(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 20), "painted", "#5cc9f5", "water", 1.04);
  puddle.position.set(0.62, 0.03, 0.05);
  const splash = surf(new THREE.SphereGeometry(0.09, 10, 8), "painted", "#8ad8f8", "water", 1.06);
  splash.position.set(0.62, 0.1, 0.05);
  water.add(stream, puddle, splash);
  water.visible = false;
  add("water", water);

  // ---- foreground prop, close to camera for depth ----
  const crate = new THREE.Group();
  const crateBody = surf(new THREE.BoxGeometry(0.6, 0.5, 0.5), "wood", "#8a5a2f", "crate", 1.05);
  for (const z of [-0.26, 0.26]) {
    const rail = surf(new THREE.BoxGeometry(0.62, 0.07, 0.05), "wood", "#6b4423", "crate", 1.06);
    rail.position.set(0, 0.1, z);
    crate.add(rail);
  }
  crate.add(crateBody);
  crate.position.set(-1.35, 0.25, 1.5);
  crate.rotation.y = 0.4;
  add("crate", crate);

  const anchors: Record<string, THREE.Vector3> = {
    base: new THREE.Vector3(0, 0.2, 0),
    body: new THREE.Vector3(0, 0.85, 0.2),
    piston: new THREE.Vector3(0, 0.95, 0.33),
    lever: new THREE.Vector3(0.95, 1.78, 0),
    handle: new THREE.Vector3(0.95, 1.78, 0),
    spout: new THREE.Vector3(0.66, 0.95, 0),
    water: new THREE.Vector3(0.62, 0.45, 0),
    suction: new THREE.Vector3(0.58, 0.7, -0.42),
    valve: new THREE.Vector3(0.4, 1.1, 0),
    well: new THREE.Vector3(0.98, 0.5, -0.78),
    bucket: new THREE.Vector3(1.28, 0.55, -1.08),
    ground: new THREE.Vector3(0, 0, 0),
  };

  return { group, parts, anchors };
};
