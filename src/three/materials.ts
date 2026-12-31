import * as THREE from "three";

/** 4-step toon ramp: hard bands, like hand-painted cel shading. */
const makeRamp = () => {
  const bytes = new Uint8Array([70, 70, 70, 255, 145, 145, 145, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(bytes, 4, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
};

const RAMP = makeRamp();

export const toon = (color: string, emissive = "#000000") =>
  new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: RAMP, emissive: new THREE.Color(emissive) });

/** Inverted hull outline: the classic toon ink line. */
export const addOutline = (mesh: THREE.Mesh, thickness = 1.045) => {
  const outline = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.BackSide }));
  outline.scale.multiplyScalar(thickness);
  outline.name = `${mesh.name}-outline`;
  outline.userData.isOutline = true;
  mesh.add(outline);
  return mesh;
};

export const inkMesh = (geometry: THREE.BufferGeometry, color: string, name: string, thickness = 1.045) => {
  const m = new THREE.Mesh(geometry, toon(color));
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  addOutline(m, thickness);
  return m;
};

/** Surface kinds so light reads differently on paint, steel, rubber, stone and wood. */
export type Surface = "painted" | "steel" | "rubber" | "stone" | "wood";
const SURF: Record<Surface, { shininess: number; specular: number; flat: boolean }> = {
  painted: { shininess: 34, specular: 0x5a5a5a, flat: false },
  steel: { shininess: 110, specular: 0xc8ced6, flat: false },
  rubber: { shininess: 3, specular: 0x0e0e0e, flat: false },
  stone: { shininess: 12, specular: 0x3a3a3a, flat: true },
  wood: { shininess: 9, specular: 0x2a1d10, flat: true },
};

export const surf = (
  geometry: THREE.BufferGeometry,
  kind: Surface,
  color: string,
  name: string,
  thickness = 1.05
) => {
  const c = SURF[kind];
  const m = new THREE.Mesh(
    geometry,
    new THREE.MeshPhongMaterial({
      color: new THREE.Color(color),
      shininess: c.shininess,
      specular: new THREE.Color(c.specular),
      flatShading: c.flat,
    })
  );
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  addOutline(m, thickness);
  return m;
};

/** A ring of bolts around a flange: the small stuff that makes metal read as machined. */
export const boltRing = (radius: number, count: number, y: number, color = "#c8ced6") => {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = surf(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 8), "steel", color, "bolt", 1.15);
    b.rotation.z = Math.PI / 2;
    b.rotation.y = -a;
    b.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    g.add(b);
  }
  return g;
};
