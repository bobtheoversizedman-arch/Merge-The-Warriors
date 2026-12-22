// Merge the Warriors - 3D merge battle game built with three.js.

import * as THREE from 'three';
import { Game } from './game.js';
import {
  UNIT_LEVELS, ENEMY_KINDS, MAX_LEVEL, SLOT_COUNT, COLS,
  enemyCount, enemyHp, enemyAtk, enemyKind, isBossWave, waveReward,
} from './config.js';

/* ------------------------------------------------------------------ */
/* DOM                                                                 */
/* ------------------------------------------------------------------ */

const canvas = document.getElementById('scene');
const goldEl = document.getElementById('gold');
const waveEl = document.getElementById('wave');
const recruitBtn = document.getElementById('recruitBtn');
const recruitCostEl = document.getElementById('recruitCost');
const battleBtn = document.getElementById('battleBtn');
const battleSub = document.getElementById('battleSub');
const toastEl = document.getElementById('toast');
const bannerEl = document.getElementById('banner');
const resetBtn = document.getElementById('resetBtn');

let storage = null;
try { storage = window.localStorage; } catch (e) { storage = null; }
const game = new Game(storage);

/* ------------------------------------------------------------------ */
/* Renderer, camera, lights                                            */
/* ------------------------------------------------------------------ */

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fd3f4);
scene.fog = new THREE.Fog(0x9ad7ef, 30, 70);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 140);

function fitCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  if (aspect < 0.75) {
    camera.position.set(0, 20, 28);
    camera.fov = 46;
  } else if (aspect < 1.2) {
    camera.position.set(0, 15, 21.5);
    camera.fov = 44;
  } else {
    camera.position.set(0, 12.5, 17.5);
    camera.fov = 42;
  }
  camera.lookAt(0, 0.6, -2.2);
  camera.updateProjectionMatrix();
}

function onResize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  fitCamera();
}
window.addEventListener('resize', onResize);

scene.add(new THREE.HemisphereLight(0xffffff, 0x5a7a4a, 1.0));
const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
sun.position.set(8, 16, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -14;
sun.shadow.camera.right = 14;
sun.shadow.camera.top = 14;
sun.shadow.camera.bottom = -14;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 48;
sun.shadow.bias = -0.0006;
scene.add(sun);

/* ------------------------------------------------------------------ */
/* Geometry and material helpers                                       */
/* ------------------------------------------------------------------ */

const geoCache = new Map();
function gBox(w, h, d) {
  const k = `box|${w}|${h}|${d}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); geoCache.set(k, g); }
  return g;
}
function gSph(r, ws = 14, hs = 10) {
  const k = `sph|${r}|${ws}|${hs}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.SphereGeometry(r, ws, hs); geoCache.set(k, g); }
  return g;
}
function gCyl(rt, rb, h, seg = 14) {
  const k = `cyl|${rt}|${rb}|${h}|${seg}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); geoCache.set(k, g); }
  return g;
}
function gCone(r, h, seg = 12) {
  const k = `cone|${r}|${h}|${seg}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.ConeGeometry(r, h, seg); geoCache.set(k, g); }
  return g;
}
function gTor(r, t, rs = 16, ts = 8) {
  const k = `tor|${r}|${t}|${rs}|${ts}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.TorusGeometry(r, t, ts, rs); geoCache.set(k, g); }
  return g;
}

const matCache = new Map();
function M(color, opts = {}) {
  const rough = opts.rough ?? 0.6;
  const metal = opts.metal ?? 0.1;
  const emissive = opts.emissive ?? 0x000000;
  const ei = opts.ei ?? 1;
  const flat = !!opts.flat;
  const key = `${color}|${rough}|${metal}|${emissive}|${ei}|${flat ? 1 : 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei, flatShading: flat,
    });
    matCache.set(key, m);
  }
  return m;
}

function part(parent, geo, mat, x = 0, y = 0, z = 0, rot = null, scale = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function makeSword(bladeMat, length, guardW = 0.26) {
  const pivot = new THREE.Group();
  part(pivot, gCyl(0.035, 0.04, 0.24, 8), M(0x5f4126, { rough: 1, metal: 0 }), 0, -0.1, 0);
  part(pivot, gBox(guardW, 0.06, 0.1), M(0xd9a441, { metal: 0.65, rough: 0.3 }), 0, 0.02, 0);
  part(pivot, gBox(0.09, length, 0.05), bladeMat, 0, 0.05 + length / 2, 0);
  part(pivot, gCone(0.065, 0.18, 4), bladeMat, 0, 0.05 + length + 0.08, 0);
  return pivot;
}

/* ------------------------------------------------------------------ */
/* Environment                                                         */
/* ------------------------------------------------------------------ */

const world = new THREE.Group();
scene.add(world);

function buildEnvironment() {
  // Floating island
  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 10.5, 0.9, 48),
    new THREE.MeshStandardMaterial({ color: 0x7dbb5c, roughness: 1 })
  );
  grass.position.y = -0.45;
  grass.receiveShadow = true;
  world.add(grass);

  const rock = new THREE.Mesh(
    new THREE.ConeGeometry(10.4, 8.5, 24, 1),
    new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 1, flatShading: true })
  );
  rock.rotation.x = Math.PI;
  rock.position.y = -0.9 - 4.25;
  world.add(rock);

  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(120, 48),
    new THREE.MeshStandardMaterial({ color: 0x4b9fd4, roughness: 0.7 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -9.6;
  world.add(sea);

  // Battle field
  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 11.5),
    new THREE.MeshStandardMaterial({ color: 0xdecfa3, roughness: 1 })
  );
  field.rotation.x = -Math.PI / 2;
  field.position.set(0, 0.02, -4.9);
  field.receiveShadow = true;
  world.add(field);

  // Clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const cloudGeo = new THREE.SphereGeometry(1, 12, 8);
  const cloudDefs = [
    [-18, 2.5, -22, 2.4], [18, 4.0, -24, 2.8], [-12, 0.0, -28, 2.0],
    [13, 0.5, -30, 2.4], [-24, -1.5, -12, 2.2], [25, -1.0, -10, 2.4], [0, -4.5, -30, 3.0],
  ];
  for (const [x, y, z, s] of cloudDefs) {
    const g = new THREE.Group();
    for (const [cx, cy, cz, r] of [[0, 0, 0, 1.1], [0.9, 0.15, 0.1, 0.85], [-0.95, 0.1, -0.1, 0.9], [0, 0.4, 0, 0.8]]) {
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.position.set(cx, cy, cz);
      m.scale.setScalar(r);
      g.add(m);
    }
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    world.add(g);
  }

  // Trees
  const addTree = (x, z, s) => {
    const g = new THREE.Group();
    part(g, new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 1.0 * s, 8), M(0x7a5230, { rough: 1, metal: 0 }), 0, 0.5 * s, 0);
    part(g, new THREE.ConeGeometry(0.85 * s, 1.3 * s, 10), M(0x3f8f52, { rough: 1, metal: 0 }), 0, 1.55 * s, 0);
    part(g, new THREE.ConeGeometry(0.65 * s, 1.1 * s, 10), M(0x4aa35d, { rough: 1, metal: 0 }), 0, 2.25 * s, 0);
    part(g, new THREE.ConeGeometry(0.42 * s, 0.85 * s, 10), M(0x5ab46a, { rough: 1, metal: 0 }), 0, 2.85 * s, 0);
    g.position.set(x, 0, z);
    world.add(g);
  };
  addTree(6.8, 4.2, 1.1);
  addTree(7.2, 1.2, 0.9);
  addTree(-6.8, 4.0, 1.0);
  addTree(-7.2, 0.8, 1.2);
  addTree(6.6, -2.2, 0.8);
  addTree(-6.4, -2.8, 0.9);

  // Rocks
  const addRock = (x, z, s) => {
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.6 * s, 0),
      new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 1, flatShading: true })
    );
    m.position.set(x, 0.28 * s, z);
    m.rotation.set(s, s * 2, 0.4);
    m.castShadow = true;
    world.add(m);
  };
  addRock(5.9, 5.6, 0.8);
  addRock(-6.1, 5.8, 0.9);
  addRock(8.3, -0.6, 1.0);
  addRock(-8.2, -1.2, 0.8);
  addRock(3.2, -10.4, 0.9);
  addRock(-3.4, -10.2, 0.7);

  // Enemy banners at the far end of the road
  for (const sx of [-4.4, 4.4]) {
    part(world, gCyl(0.05, 0.06, 2.4, 8), M(0x5f4126, { rough: 1, metal: 0 }), sx, 1.2, -11.5);
    part(world, gBox(0.8, 0.5, 0.05), M(0xc0392b, { rough: 0.85, metal: 0 }), sx + (sx < 0 ? 0.4 : -0.4), 2.05, -11.5);
  }
}
buildEnvironment();

/* ------------------------------------------------------------------ */
/* Board and pads                                                      */
/* ------------------------------------------------------------------ */

const PAD_TOP = 0.24;

function slotX(i) { return ((i % COLS) - 1.5) * 2.5; }
function slotZ(i) { return 3.7 - Math.floor(i / COLS) * 2.2; }
function padVec(i) { return new THREE.Vector3(slotX(i), PAD_TOP, slotZ(i)); }

const board = new THREE.Mesh(
  new THREE.BoxGeometry(10.6, 0.16, 4.5),
  new THREE.MeshStandardMaterial({ color: 0xcbbfa4, roughness: 0.95 })
);
board.position.set(0, 0.08, 2.6);
board.receiveShadow = true;
world.add(board);

const pads = [];
const padMats = [];
{
  const padGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.08, 36);
  const ringGeo = new THREE.TorusGeometry(0.95, 0.04, 8, 40);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xc79a4b, roughness: 0.45, metalness: 0.5 });
  for (let i = 0; i < SLOT_COUNT; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xece5d2, roughness: 0.85, metalness: 0.05, emissive: 0x000000,
    });
    const pad = new THREE.Mesh(padGeo, mat);
    pad.position.set(slotX(i), 0.2, slotZ(i));
    pad.receiveShadow = true;
    world.add(pad);
    pads.push(pad);
    padMats.push(mat);

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(slotX(i), 0.244, slotZ(i));
    world.add(ring);
  }
}

/* ------------------------------------------------------------------ */
/* Unit and enemy models                                               */
/* ------------------------------------------------------------------ */

function buildWarrior(level) {
  const def = UNIT_LEVELS[level - 1];
  const group = new THREE.Group();
  const rig = new THREE.Group();
  rig.scale.setScalar(def.scale);
  group.add(rig);

  const armor = M(def.color, { metal: 0.35, rough: 0.45 });
  const trim = M(def.trim, { metal: 0.65, rough: 0.3 });
  const skin = M(0xf2c49b, { rough: 0.8, metal: 0 });
  const dark = M(0x333845, { rough: 0.9, metal: 0.05 });
  const silver = M(0xdde5ee, { metal: 0.8, rough: 0.25 });

  let weapon = null;
  let orb = null;
  let rest = 0;

  if (level === 1) {
    // Squire
    part(rig, gBox(0.16, 0.36, 0.18), dark, -0.13, 0.18, 0);
    part(rig, gBox(0.16, 0.36, 0.18), dark, 0.13, 0.18, 0);
    part(rig, gBox(0.46, 0.42, 0.3), armor, 0, 0.6, 0);
    part(rig, gBox(0.5, 0.09, 0.34), trim, 0, 0.83, 0);
    part(rig, gSph(0.2), skin, 0, 1.04, 0);
    part(rig, gSph(0.225, 14, 8), trim, 0, 1.1, -0.01, null, [1, 0.72, 1]);
    part(rig, gBox(0.3, 0.055, 0.06), dark, 0, 1.04, 0.185);
    part(rig, gBox(0.14, 0.36, 0.16), armor, -0.3, 0.64, 0);
    part(rig, gBox(0.14, 0.32, 0.16), armor, 0.3, 0.68, 0.03);
    weapon = makeSword(silver, 0.5);
    weapon.position.set(0.34, 0.74, 0.2);
    rest = 0.35;
    rig.add(weapon);
  } else if (level === 2) {
    // Knight
    part(rig, gBox(0.18, 0.44, 0.2), dark, -0.16, 0.22, 0);
    part(rig, gBox(0.18, 0.44, 0.2), dark, 0.16, 0.22, 0);
    part(rig, gBox(0.6, 0.5, 0.4), armor, 0, 0.82, 0);
    part(rig, gBox(0.64, 0.1, 0.44), trim, 0, 0.58, 0);
    part(rig, gSph(0.21), trim, -0.42, 1.06, 0);
    part(rig, gSph(0.21), trim, 0.42, 1.06, 0);
    part(rig, gSph(0.21), skin, 0, 1.28, 0);
    part(rig, gCyl(0.24, 0.27, 0.32, 12), trim, 0, 1.34, 0);
    part(rig, gBox(0.32, 0.07, 0.06), dark, 0, 1.3, 0.24);
    part(rig, gCone(0.09, 0.32, 8), M(0xc0392b, { rough: 0.8, metal: 0 }), 0, 1.66, -0.02);
    part(rig, gCyl(0.36, 0.36, 0.08, 20), armor, -0.44, 0.9, 0.26, [Math.PI / 2, 0, 0]);
    part(rig, gTor(0.36, 0.045, 20, 8), trim, -0.44, 0.9, 0.3);
    part(rig, gSph(0.09), trim, -0.44, 0.9, 0.32);
    weapon = makeSword(silver, 0.64, 0.3);
    weapon.position.set(0.4, 0.88, 0.2);
    rest = 0.35;
    rig.add(weapon);
  } else if (level === 3) {
    // Mage
    part(rig, gCone(0.44, 1.18, 16), armor, 0, 0.6, 0);
    part(rig, gCyl(0.21, 0.28, 0.3, 12), armor, 0, 1.18, 0);
    part(rig, gSph(0.13), trim, -0.27, 1.16, 0);
    part(rig, gSph(0.13), trim, 0.27, 1.16, 0);
    part(rig, gSph(0.2), skin, 0, 1.38, 0);
    part(rig, gCone(0.13, 0.3, 8), M(0xf1f1f1, { rough: 0.9, metal: 0 }), 0, 1.22, 0.13, [Math.PI, 0, 0]);
    part(rig, gSph(0.035, 8, 6), dark, -0.08, 1.42, 0.185);
    part(rig, gSph(0.035, 8, 6), dark, 0.08, 1.42, 0.185);
    part(rig, gCyl(0.42, 0.42, 0.05, 20), armor, 0, 1.56, 0);
    part(rig, gCone(0.3, 0.66, 16), armor, 0, 1.9, 0);
    part(rig, gTor(0.32, 0.03, 18, 8), trim, 0, 1.58, 0, [Math.PI / 2, 0, 0]);
    const staff = new THREE.Group();
    part(staff, gCyl(0.04, 0.04, 1.5, 8), M(0x6b4a2b, { rough: 1, metal: 0 }), 0, 0.18, 0);
    orb = part(staff, gSph(0.13, 12, 10), M(0x7df9ff, { rough: 0.2, metal: 0, emissive: 0x35d7ff, ei: 1.8 }), 0, 1.0, 0);
    part(staff, gTor(0.15, 0.035, 12, 8), trim, 0, 0.92, 0, [Math.PI / 2, 0, 0]);
    staff.position.set(0.46, 0.8, 0.16);
    weapon = staff;
    rest = 0.12;
    rig.add(staff);
  } else if (level === 4) {
    // Paladin
    part(rig, gBox(0.62, 0.78, 0.06), M(0x2f5fc4, { rough: 0.9, metal: 0 }), 0, 0.8, -0.26);
    part(rig, gBox(0.2, 0.56, 0.22), dark, -0.18, 0.28, 0);
    part(rig, gBox(0.2, 0.56, 0.22), dark, 0.18, 0.28, 0);
    part(rig, gBox(0.7, 0.52, 0.44), armor, 0, 0.84, 0);
    part(rig, gBox(0.74, 0.1, 0.48), trim, 0, 0.62, 0);
    part(rig, gSph(0.1), M(0xfff3c4, { rough: 0.3, metal: 0.2, emissive: 0xffd166, ei: 0.8 }), 0, 0.92, 0.24);
    part(rig, gSph(0.23), trim, -0.46, 1.1, 0);
    part(rig, gSph(0.23), trim, 0.46, 1.1, 0);
    part(rig, gSph(0.21), skin, 0, 1.32, 0);
    part(rig, gCyl(0.24, 0.27, 0.34, 12), armor, 0, 1.4, 0);
    part(rig, gBox(0.3, 0.07, 0.06), dark, 0, 1.36, 0.25);
    part(rig, gCone(0.11, 0.36, 8), M(0xf5f5f5, { rough: 0.8, metal: 0 }), 0, 1.74, 0);
    part(rig, gTor(0.3, 0.045, 24, 8), M(0xffe066, { rough: 0.3, metal: 0.4, emissive: 0xffc83d, ei: 1.5 }), 0, 2.06, 0, [Math.PI / 2, 0, 0]);
    const hammer = new THREE.Group();
    part(hammer, gCyl(0.05, 0.05, 1.1, 8), M(0x6b4a2b, { rough: 1, metal: 0 }), 0, 0.15, 0);
    part(hammer, gBox(0.56, 0.3, 0.3), silver, 0, 0.74, 0);
    part(hammer, gBox(0.6, 0.1, 0.34), trim, 0, 0.74, 0);
    hammer.position.set(0.48, 0.94, 0.2);
    weapon = hammer;
    rest = 0.3;
    rig.add(hammer);
  } else {
    // Dragon Knight
    const wingMat = M(0x7a1512, { rough: 0.75, metal: 0.1, flat: true });
    part(rig, gCone(0.5, 1.5, 4), wingMat, -0.5, 1.45, -0.32, [0, 0, 2.35], [1, 1, 0.14]);
    part(rig, gCone(0.5, 1.5, 4), wingMat, 0.5, 1.45, -0.32, [0, 0, -2.35], [1, 1, 0.14]);
    part(rig, gBox(0.22, 0.6, 0.24), dark, -0.2, 0.3, 0);
    part(rig, gBox(0.22, 0.6, 0.24), dark, 0.2, 0.3, 0);
    part(rig, gBox(0.76, 0.58, 0.48), armor, 0, 0.9, 0);
    part(rig, gBox(0.8, 0.11, 0.52), trim, 0, 0.66, 0);
    part(rig, gSph(0.1), M(0xff8a3d, { rough: 0.3, metal: 0, emissive: 0xff5a1f, ei: 1.6 }), 0, 1.0, 0.26);
    part(rig, gSph(0.26), trim, -0.5, 1.18, 0);
    part(rig, gSph(0.26), trim, 0.5, 1.18, 0);
    part(rig, gCone(0.09, 0.34, 6), trim, -0.62, 1.48, 0, [0, 0, 0.55]);
    part(rig, gCone(0.09, 0.34, 6), trim, 0.62, 1.48, 0, [0, 0, -0.55]);
    part(rig, gSph(0.21), skin, 0, 1.42, 0);
    part(rig, gCyl(0.25, 0.28, 0.38, 12), M(0x4a1010, { rough: 0.5, metal: 0.4 }), 0, 1.5, 0);
    part(rig, gBox(0.32, 0.08, 0.06), dark, 0, 1.46, 0.26);
    part(rig, gCone(0.09, 0.46, 8), trim, -0.32, 1.78, 0, [0, 0, 0.95]);
    part(rig, gCone(0.09, 0.46, 8), trim, 0.32, 1.78, 0, [0, 0, -0.95]);
    part(rig, gBox(0.72, 0.9, 0.06), M(0x5e0f0d, { rough: 0.85, metal: 0.05 }), 0, 0.85, -0.3);
    const flameSword = makeSword(M(0xffb066, { rough: 0.25, metal: 0.4, emissive: 0xff5a1f, ei: 1.3 }), 0.95, 0.4);
    flameSword.position.set(0.5, 1.0, 0.22);
    weapon = flameSword;
    rest = 0.35;
    rig.add(weapon);
  }

  if (weapon) weapon.rotation.x = rest;
  group.userData = { rig, weapon, weaponRest: rest, orb, barHeight: def.barY, scale: def.scale };
  return group;
}

function buildEnemy(kind) {
  const def = ENEMY_KINDS[kind];
  const group = new THREE.Group();
  const rig = new THREE.Group();
  rig.scale.setScalar(def.scale);
  group.add(rig);

  const wood = M(0x6b4a2b, { rough: 1, metal: 0 });
  const bone = M(0xf1e9d2, { rough: 0.8, metal: 0 });
  const steel = M(0xc9d1db, { metal: 0.75, rough: 0.3 });
  const darkLeg = M(0x3a3226, { rough: 0.9, metal: 0.05 });
  const eyeMat = M(0xffd23f, { emissive: 0xffaa00, ei: 1.0, rough: 0.4, metal: 0 });

  let weapon = null;
  let rest = 0;

  if (kind === 'goblin') {
    const skin = M(0x63a84a, { rough: 0.85, metal: 0 });
    const skinDark = M(0x4c8a38, { rough: 0.85, metal: 0 });
    part(rig, gBox(0.14, 0.28, 0.16), skinDark, -0.13, 0.14, 0);
    part(rig, gBox(0.14, 0.28, 0.16), skinDark, 0.13, 0.14, 0);
    part(rig, gSph(0.36), skin, 0, 0.56, 0, null, [1, 0.95, 0.9]);
    part(rig, gSph(0.22), M(0x8fc46a, { rough: 0.9, metal: 0 }), 0, 0.52, 0.2, null, [1, 0.9, 0.5]);
    part(rig, gSph(0.27), skin, 0, 1.05, 0);
    part(rig, gCone(0.09, 0.34, 6), skin, -0.34, 1.1, 0, [0, 0, Math.PI / 2 - 0.35]);
    part(rig, gCone(0.09, 0.34, 6), skin, 0.34, 1.1, 0, [0, 0, -Math.PI / 2 + 0.35]);
    part(rig, gSph(0.055, 8, 6), M(0x181818, { rough: 0.4, metal: 0 }), -0.1, 1.1, 0.235);
    part(rig, gSph(0.055, 8, 6), M(0x181818, { rough: 0.4, metal: 0 }), 0.1, 1.1, 0.235);
    weapon = new THREE.Group();
    part(weapon, gCyl(0.05, 0.09, 0.66, 8), wood, 0, 0.28, 0);
    weapon.position.set(0.42, 0.6, 0.16);
    rest = 0.3;
    rig.add(weapon);
  } else if (kind === 'orc') {
    const skin = M(0x6f8f3a, { rough: 0.85, metal: 0 });
    const skinDark = M(0x556f2c, { rough: 0.85, metal: 0 });
    part(rig, gBox(0.2, 0.48, 0.22), darkLeg, -0.17, 0.24, 0);
    part(rig, gBox(0.2, 0.48, 0.22), darkLeg, 0.17, 0.24, 0);
    part(rig, gBox(0.66, 0.56, 0.46), skinDark, 0, 0.76, 0);
    part(rig, gBox(0.68, 0.1, 0.5), M(0x4a3a2a, { rough: 1, metal: 0 }), 0, 0.54, 0);
    part(rig, gSph(0.19), steel, -0.44, 1.02, 0);
    part(rig, gSph(0.19), steel, 0.44, 1.02, 0);
    part(rig, gBox(0.42, 0.36, 0.38), skin, 0, 1.28, 0);
    part(rig, gCone(0.05, 0.2, 6), bone, -0.13, 1.2, 0.2);
    part(rig, gCone(0.05, 0.2, 6), bone, 0.13, 1.2, 0.2);
    part(rig, gSph(0.05, 8, 6), eyeMat, -0.1, 1.33, 0.19);
    part(rig, gSph(0.05, 8, 6), eyeMat, 0.1, 1.33, 0.19);
    const axe = new THREE.Group();
    part(axe, gCyl(0.04, 0.05, 0.9, 8), wood, 0, 0.16, 0);
    part(axe, gBox(0.42, 0.3, 0.07), steel, 0.13, 0.52, 0);
    axe.position.set(0.46, 0.82, 0.2);
    weapon = axe;
    rest = 0.3;
    rig.add(axe);
  } else if (kind === 'ogre') {
    const skin = M(0x7d5aa6, { rough: 0.85, metal: 0 });
    const skinLight = M(0x9a76c2, { rough: 0.9, metal: 0 });
    part(rig, gBox(0.26, 0.4, 0.3), darkLeg, -0.24, 0.2, 0);
    part(rig, gBox(0.26, 0.4, 0.3), darkLeg, 0.24, 0.2, 0);
    part(rig, gSph(0.58), skin, 0, 0.9, 0, null, [1, 1, 0.9]);
    part(rig, gSph(0.36), skinLight, 0, 0.86, 0.25, null, [1, 0.9, 0.5]);
    part(rig, gSph(0.3), skinLight, 0, 1.62, 0);
    part(rig, gCone(0.08, 0.3, 6), bone, -0.24, 1.86, 0, [0, 0, 0.5]);
    part(rig, gCone(0.08, 0.3, 6), bone, 0.24, 1.86, 0, [0, 0, -0.5]);
    part(rig, gSph(0.06, 8, 6), eyeMat, -0.11, 1.66, 0.255);
    part(rig, gSph(0.06, 8, 6), eyeMat, 0.11, 1.66, 0.255);
    part(rig, gCyl(0.11, 0.15, 0.72, 8), skin, -0.64, 0.95, 0.08, [0, 0, 0.35]);
    part(rig, gCyl(0.11, 0.15, 0.72, 8), skin, 0.64, 0.95, 0.08, [0, 0, -0.35]);
    const club = new THREE.Group();
    part(club, gCyl(0.07, 0.11, 1.0, 8), wood, 0, 0.38, 0);
    part(club, gSph(0.17), wood, 0, 0.94, 0);
    club.position.set(0.72, 0.62, 0.28);
    weapon = club;
    rest = 0.3;
    rig.add(club);
  } else {
    // Boss: Warlord
    const skin = M(0x8e1b1b, { rough: 0.6, metal: 0.15 });
    const skinLight = M(0xb03030, { rough: 0.65, metal: 0.1 });
    const gold = M(0xe0a93a, { metal: 0.65, rough: 0.3 });
    const glow = M(0xff3b3b, { emissive: 0xff1a1a, ei: 1.6, rough: 0.4, metal: 0 });
    part(rig, gBox(0.8, 0.95, 0.06), M(0x2a0f0f, { rough: 0.9, metal: 0 }), 0, 1.0, -0.34);
    part(rig, gBox(0.26, 0.48, 0.3), darkLeg, -0.24, 0.24, 0);
    part(rig, gBox(0.26, 0.48, 0.3), darkLeg, 0.24, 0.24, 0);
    part(rig, gBox(0.8, 0.7, 0.55), skin, 0, 1.0, 0);
    part(rig, gBox(0.86, 0.12, 0.6), gold, 0, 0.72, 0);
    part(rig, gSph(0.24), M(0x4a3a4a, { metal: 0.5, rough: 0.4 }), -0.52, 1.3, 0);
    part(rig, gSph(0.24), M(0x4a3a4a, { metal: 0.5, rough: 0.4 }), 0.52, 1.3, 0);
    part(rig, gCone(0.08, 0.32, 6), gold, -0.66, 1.6, 0, [0, 0, 0.5]);
    part(rig, gCone(0.08, 0.32, 6), gold, 0.66, 1.6, 0, [0, 0, -0.5]);
    part(rig, gSph(0.28), skinLight, 0, 1.58, 0);
    part(rig, gSph(0.07, 8, 6), glow, -0.11, 1.62, 0.245);
    part(rig, gSph(0.07, 8, 6), glow, 0.11, 1.62, 0.245);
    part(rig, gCone(0.05, 0.22, 6), bone, -0.15, 1.44, 0.22);
    part(rig, gCone(0.05, 0.22, 6), bone, 0.15, 1.44, 0.22);
    part(rig, gCyl(0.24, 0.26, 0.16, 12), gold, 0, 1.9, 0);
    for (let a = -1.2; a <= 1.201; a += 0.6) {
      part(rig, gCone(0.05, 0.2, 6), gold, Math.sin(a) * 0.2, 2.06, Math.cos(a) * 0.2);
    }
    const axe = new THREE.Group();
    part(axe, gCyl(0.055, 0.07, 1.5, 8), wood, 0, 0.35, 0);
    part(axe, gBox(0.72, 0.5, 0.09), steel, 0.2, 0.95, 0);
    part(axe, gBox(0.3, 0.56, 0.12), gold, 0.02, 0.95, 0);
    axe.position.set(0.62, 1.05, 0.28);
    weapon = axe;
    rest = 0.3;
    rig.add(axe);
  }

  if (weapon) weapon.rotation.x = rest;
  group.userData = { rig, weapon, weaponRest: rest, orb: null, barHeight: def.barY, scale: def.scale };
  return group;
}

/* ------------------------------------------------------------------ */
/* Runtime helpers                                                     */
/* ------------------------------------------------------------------ */

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function makeHealthBar(width) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 12;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width, width * 12 / 64, 1);
  sprite.renderOrder = 10;
  const bar = {
    sprite,
    set(frac) {
      frac = clamp(frac, 0, 1);
      ctx.clearRect(0, 0, 64, 12);
      ctx.fillStyle = 'rgba(15, 18, 24, 0.85)';
      ctx.fillRect(0, 0, 64, 12);
      ctx.fillStyle = frac > 0.5 ? '#58d268' : frac > 0.25 ? '#f4c542' : '#e8524a';
      ctx.fillRect(2, 2, Math.max(0, 60 * frac), 8);
      tex.needsUpdate = true;
    },
    dispose() {
      scene.remove(sprite);
      tex.dispose();
      mat.dispose();
    },
  };
  bar.set(1);
  sprite.visible = false;
  scene.add(sprite);
  return bar;
}

/* ------------------------------------------------------------------ */
/* Particles                                                           */
/* ------------------------------------------------------------------ */

const particles = [];
const particleGeo = new THREE.BoxGeometry(1, 1, 1);
const particleMats = new Map();

function pmat(color) {
  let m = particleMats.get(color);
  if (!m) { m = new THREE.MeshBasicMaterial({ color }); particleMats.set(color, m); }
  return m;
}

function burst(x, y, z, color, count = 10, power = 3) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(particleGeo, pmat(color));
    const size = 0.09 + Math.random() * 0.11;
    m.scale.setScalar(size);
    m.position.set(x + (Math.random() - 0.5) * 0.5, y + (Math.random() - 0.5) * 0.5, z + (Math.random() - 0.5) * 0.5);
    const a = Math.random() * Math.PI * 2;
    const sp = power * (0.35 + Math.random() * 0.65) * 0.55;
    m.userData.v = new THREE.Vector3(Math.cos(a) * sp, power * (0.45 + Math.random() * 0.8) * 0.6, Math.sin(a) * sp);
    m.userData.life = 0.5 + Math.random() * 0.35;
    m.userData.max = m.userData.life;
    m.userData.size = size;
    scene.add(m);
    particles.push(m);
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.userData.life -= dt;
    if (p.userData.life <= 0) {
      scene.remove(p);
      particles.splice(i, 1);
      continue;
    }
    p.userData.v.y -= 9 * dt;
    p.position.addScaledVector(p.userData.v, dt);
    if (p.position.y < 0.05) { p.position.y = 0.05; p.userData.v.y *= -0.35; p.userData.v.x *= 0.7; p.userData.v.z *= 0.7; }
    p.scale.setScalar(p.userData.size * (p.userData.life / p.userData.max));
  }
}

/* ------------------------------------------------------------------ */
/* Units, enemies, projectiles                                         */
/* ------------------------------------------------------------------ */

const units = new Array(SLOT_COUNT).fill(null); // per slot: Unit or null

class Unit {
  constructor(level, id, slot) {
    this.id = id;
    this.level = level;
    this.def = UNIT_LEVELS[level - 1];
    this.slot = slot;
    this.maxHp = this.def.hp;
    this.hp = this.maxHp;
    this.group = buildWarrior(level);
    this.group.traverse((o) => { if (o.isMesh) o.userData.unit = this; });
    scene.add(this.group);
    this.bar = makeHealthBar(0.9 + 0.13 * (level - 1));
    this.pos = this.group.position;
    this.home = padVec(slot);
    this.pos.copy(this.home);
    this.yaw = 0;
    this.dead = false;
    this.dragging = false;
    this.moving = false;
    this.cd = 0;
    this.animT = 0;
    this.spawnT = 0;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.fieldPos = null;
  }
}

class Enemy {
  constructor(kind, boss, wave) {
    const def = ENEMY_KINDS[kind];
    this.kind = kind;
    this.kindDef = def;
    this.boss = boss;
    this.maxHp = Math.round(enemyHp(wave) * def.hpMul);
    this.hp = this.maxHp;
    this.atk = enemyAtk(wave) * def.atkMul;
    this.speed = def.speed;
    this.radius = def.radius;
    this.range = def.range;
    this.group = buildEnemy(kind);
    this.group.traverse((o) => { if (o.isMesh) o.userData.enemy = this; });
    this.pos = this.group.position;
    scene.add(this.group);
    this.bar = makeHealthBar(boss ? 2.0 : 0.85 + 0.15 * def.scale);
    this.yaw = Math.PI;
    this.group.rotation.y = this.yaw;
    this.dead = false;
    this.moving = false;
    this.cd = 0.7 + Math.random() * 0.6;
    this.animT = 0;
    this.spawnT = 0.3;
    this.bobPhase = Math.random() * Math.PI * 2;
  }
}

function destroyUnit(u) {
  scene.remove(u.group);
  u.bar.dispose();
}

const projectiles = [];
const projGeo = new THREE.SphereGeometry(0.13, 10, 8);
const projMat = new THREE.MeshBasicMaterial({ color: 0x7df9ff });

function spawnProjectile(u, target) {
  const m = new THREE.Mesh(projGeo, projMat);
  const orb = u.group.userData.orb;
  if (orb) orb.getWorldPosition(m.position);
  else m.position.set(u.pos.x, u.pos.y + 1.4, u.pos.z);
  scene.add(m);
  projectiles.push({ mesh: m, target, dmg: u.def.atk, speed: 15 });
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    if (!p.target || p.target.dead) {
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
      continue;
    }
    const tx = p.target.pos.x;
    const ty = p.target.kindDef.barY > 3 ? 1.6 : 0.85;
    const tz = p.target.pos.z;
    const dx = tx - p.mesh.position.x;
    const dy = ty - p.mesh.position.y;
    const dz = tz - p.mesh.position.z;
    const dist = Math.hypot(dx, dy, dz);
    const step = p.speed * dt;
    if (dist <= step + 0.3) {
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
      burst(tx, ty, tz, 0x7df9ff, 6, 2.4);
      hitEnemy(p.target, p.dmg);
    } else {
      p.mesh.position.x += (dx / dist) * step;
      p.mesh.position.y += (dy / dist) * step;
      p.mesh.position.z += (dz / dist) * step;
    }
  }
}

function clearProjectiles() {
  for (const p of projectiles) scene.remove(p.mesh);
  projectiles.length = 0;
}

/* ------------------------------------------------------------------ */
/* HUD                                                                 */
/* ------------------------------------------------------------------ */

let toastTimer = 0;
let bannerTimer = 0;

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1700);
}

function showBanner(text, cls) {
  bannerEl.textContent = text;
  bannerEl.className = '';
  void bannerEl.offsetWidth; // restart the animation
  bannerEl.className = `show ${cls}`;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), 1800);
}

function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

function updateHud() {
  goldEl.textContent = game.gold;
  waveEl.textContent = game.wave;
  recruitCostEl.textContent = game.cost;
  const canAfford = game.gold >= game.cost;
  recruitBtn.classList.toggle('cant', !canAfford || game.freeSlot() === -1);
  recruitBtn.disabled = battle.active;
  battleBtn.disabled = battle.active;
  battleBtn.querySelector('.big').textContent = battle.active ? 'Battle!' : 'Start Battle';
  battleSub.textContent = battle.active
    ? `Wave ${game.wave}`
    : `Wave ${game.wave} • win ${waveReward(game.wave)} gold`;
}

/* ------------------------------------------------------------------ */
/* Battle                                                              */
/* ------------------------------------------------------------------ */

const MAX_ACTIVE_ENEMIES = 7;

const battle = {
  active: false,
  queue: [],
  enemies: [],
  spawnTimer: 0,
  spawnInterval: 0.85,
  result: null,
  resultTimer: 0,
  time: 0,
  kills: 0,
};

function buildQueue(wave) {
  const list = [];
  const kind = enemyKind(wave);
  const count = enemyCount(wave);
  for (let i = 0; i < count; i++) list.push({ kind, boss: false });
  if (isBossWave(wave)) list.push({ kind: 'boss', boss: true });
  return list;
}

function startBattle() {
  if (battle.active) return;
  const alive = units.filter((u) => u && !u.dead);
  if (alive.length === 0) {
    toast('Recruit a warrior before the battle.');
    shake(recruitBtn);
    return;
  }
  battle.active = true;
  battle.result = null;
  battle.resultTimer = 0;
  battle.time = 0;
  battle.kills = 0;
  battle.enemies = [];
  battle.queue = buildQueue(game.wave);
  battle.spawnTimer = 1.4;
  battle.spawnInterval = 0.85;

  alive.forEach((u, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    u.fieldPos = new THREE.Vector3((col - 1.5) * 1.7, 0, -0.8 - row * 1.4);
    u.hp = u.maxHp;
    u.bar.set(1);
    u.cd = 0.3 + (i % 3) * 0.15;
    u.dead = false;
  });

  showBanner(`Wave ${game.wave}`, 'wave');
  updateHud();
}

function spawnEnemy(entry) {
  const e = new Enemy(entry.kind, entry.boss, game.wave);
  e.pos.set((Math.random() * 2 - 1) * 3.0, 0, -11.5);
  battle.enemies.push(e);
  return e;
}

function nearest(f, list) {
  let best = null;
  let bestD = Infinity;
  for (const o of list) {
    if (!o || o.dead) continue;
    const dx = o.pos.x - f.pos.x;
    const dz = o.pos.z - f.pos.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestD) { bestD = d2; best = o; }
  }
  return best;
}

function steer(f, tx, tz, speed, dt, stopDist = 0) {
  const dx = tx - f.pos.x;
  const dz = tz - f.pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= stopDist + 0.001) return;
  const step = Math.min(speed * dt, dist - stopDist);
  f.pos.x = clamp(f.pos.x + (dx / dist) * step, -4.3, 4.3);
  f.pos.z = clamp(f.pos.z + (dz / dist) * step, -10.8, 4.8);
  f.moving = true;
}

function faceYaw(f, dx, dz, dt) {
  if (Math.abs(dx) + Math.abs(dz) < 1e-5) return;
  const want = Math.atan2(dx, dz);
  let d = want - f.yaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  f.yaw += d * Math.min(1, dt * 10);
  f.group.rotation.y = f.yaw;
}

function animateFighter(f, dt) {
  const ud = f.group.userData;
  const rig = ud.rig;
  let y = 0;
  let z = 0;

  if (f.animT > 0) {
    const k = 1 - f.animT / 0.3;
    const s = Math.sin(Math.PI * k);
    z = s * 0.28;
    if (ud.weapon) ud.weapon.rotation.x = ud.weaponRest + s * 1.35;
  } else if (ud.weapon) {
    ud.weapon.rotation.x += (ud.weaponRest - ud.weapon.rotation.x) * Math.min(1, dt * 12);
  }

  f.bobPhase += dt * (f.moving ? 11 : 2);
  if (f.moving) y = Math.abs(Math.sin(f.bobPhase)) * 0.08;
  else y = 0.03 + Math.sin(f.bobPhase) * 0.03;
  rig.position.set(0, y, z);

  if (f.spawnT > 0) {
    f.spawnT = Math.max(0, f.spawnT - dt);
    const p = 1 - f.spawnT / 0.35;
    rig.scale.setScalar(ud.scale * (0.45 + 0.55 * easeOutBack(p)));
  }
}

function hitEnemy(e, dmg) {
  if (e.dead) return;
  e.hp -= dmg;
  e.bar.set(e.hp / e.maxHp);
  burst(e.pos.x, 0.9, e.pos.z, 0xffe9b0, 3, 2);
  if (e.hp <= 0) {
    e.dead = true;
    scene.remove(e.group);
    e.bar.dispose();
    burst(e.pos.x, 0.8, e.pos.z, e.boss ? 0xffb347 : 0xbfe08a, e.boss ? 26 : 14, e.boss ? 5 : 3.2);
    burst(e.pos.x, 0.6, e.pos.z, 0xffd166, 4, 3);
    battle.enemies = battle.enemies.filter((x) => x !== e);
    battle.kills += 1;
  }
}

function hitUnit(u, dmg) {
  if (u.dead) return;
  u.hp -= dmg;
  u.bar.set(u.hp / u.maxHp);
  burst(u.pos.x, u.pos.y + 0.9, u.pos.z, 0xffd9a0, 3, 2);
  if (u.hp <= 0) {
    u.dead = true;
    u.hp = 0;
    u.group.visible = false;
    u.bar.sprite.visible = false;
    burst(u.pos.x, u.pos.y + 0.8, u.pos.z, 0xffffff, 16, 3.5);
  }
}

function updateBattle(dt) {
  battle.time += dt;

  // Spawn enemies from the queue.
  if (battle.queue.length > 0) {
    battle.spawnTimer -= dt;
    if (battle.spawnTimer <= 0 && battle.enemies.length < MAX_ACTIVE_ENEMIES) {
      spawnEnemy(battle.queue.shift());
      battle.spawnTimer = battle.spawnInterval;
    }
  }

  const living = [];
  for (const u of units) if (u && !u.dead) living.push(u);
  const foes = battle.enemies.slice();

  // Warriors
  for (const u of living) {
    u.moving = false;
    u.cd -= dt;
    if (u.animT > 0) u.animT = Math.max(0, u.animT - dt);
    const target = nearest(u, foes);
    if (!target) {
      if (u.fieldPos) steer(u, u.fieldPos.x, u.fieldPos.z, u.def.speed, dt, 0);
      faceYaw(u, 0, -1, dt);
      u.pos.y += (0 - u.pos.y) * Math.min(1, dt * 12);
      animateFighter(u, dt);
      continue;
    }
    const dx = target.pos.x - u.pos.x;
    const dz = target.pos.z - u.pos.z;
    const dist = Math.hypot(dx, dz);
    faceYaw(u, dx, dz, dt);
    const reach = u.def.range + target.radius;
    if (dist > reach) {
      steer(u, target.pos.x, target.pos.z, u.def.speed, dt, reach);
    } else if (u.cd <= 0) {
      u.cd = u.def.cooldown;
      u.animT = 0.3;
      if (u.def.ranged) spawnProjectile(u, target);
      else hitEnemy(target, u.def.atk);
    }
    u.pos.y += (0 - u.pos.y) * Math.min(1, dt * 12);
    animateFighter(u, dt);
  }

  // Enemies
  for (const e of foes) {
    if (e.dead) continue;
    e.moving = false;
    e.cd -= dt;
    if (e.animT > 0) e.animT = Math.max(0, e.animT - dt);
    const target = nearest(e, living);
    if (!target) {
      animateFighter(e, dt);
      continue;
    }
    const dx = target.pos.x - e.pos.x;
    const dz = target.pos.z - e.pos.z;
    const dist = Math.hypot(dx, dz);
    faceYaw(e, dx, dz, dt);
    const reach = e.range + target.def.radius;
    if (dist > reach) {
      steer(e, target.pos.x, target.pos.z, e.speed, dt, reach);
    } else if (e.cd <= 0) {
      e.cd = e.kindDef.cooldown;
      e.animT = 0.3;
      hitUnit(target, e.atk);
    }
    animateFighter(e, dt);
  }

  // End of battle
  if (battle.result === null) {
    const unitsAlive = living.some((u) => !u.dead);
    const enemiesAlive = foes.some((e) => !e.dead);
    if (!unitsAlive) {
      battle.result = 'lose';
      battle.resultTimer = 1.2;
    } else if (battle.queue.length === 0 && !enemiesAlive) {
      battle.result = 'win';
      battle.resultTimer = 0.9;
    }
  } else {
    battle.resultTimer -= dt;
    if (battle.resultTimer <= 0) finishBattle();
  }
}

function finishBattle() {
  const won = battle.result === 'win';

  for (const e of battle.enemies) {
    scene.remove(e.group);
    e.bar.dispose();
  }
  battle.enemies = [];
  clearProjectiles();
  battle.active = false;
  battle.result = null;

  // Every warrior is restored after the battle.
  for (const u of units) {
    if (!u) continue;
    u.dead = false;
    u.hp = u.maxHp;
    u.bar.set(1);
    u.group.visible = true;
    u.bar.sprite.visible = true;
    u.animT = 0;
    u.fieldPos = null;
  }

  if (won) {
    const r = game.victory();
    showBanner(`Victory! +${r.reward} gold`, 'win');
  } else {
    game.defeat();
    showBanner('Defeat! Merge to grow stronger.', 'lose');
  }
  updateHud();
}

/* ------------------------------------------------------------------ */
/* Idle update, bars, pads                                             */
/* ------------------------------------------------------------------ */

function updateIdle(dt) {
  for (const u of units) {
    if (!u || u.dead) continue;
    u.moving = false;
    if (u.dragging) {
      u.pos.y += (1.1 - u.pos.y) * Math.min(1, dt * 14);
    } else {
      steer(u, u.home.x, u.home.z, 6.0, dt, 0);
      u.pos.y += (u.home.y - u.pos.y) * Math.min(1, dt * 12);
    }
    faceYaw(u, 0, 1, dt);
    animateFighter(u, dt);
  }
}

function updateBars() {
  for (const u of units) {
    if (!u || u.dead) continue;
    u.bar.sprite.position.set(u.pos.x, u.pos.y + u.group.userData.barHeight, u.pos.z);
    u.bar.sprite.visible = true;
  }
  for (const e of battle.enemies) {
    if (e.dead) continue;
    e.bar.sprite.position.set(e.pos.x, e.pos.y + e.group.userData.barHeight, e.pos.z);
    e.bar.sprite.visible = true;
  }
}

function updatePads() {
  for (let i = 0; i < SLOT_COUNT; i++) {
    const mat = padMats[i];
    let color = 0x000000;
    let intensity = 0;
    let scale = 1;
    const state = drag ? padHighlight(i) : null;
    if (state === 'from') {
      color = 0xffffff;
      intensity = 0.3;
    } else if (state === 'merge') {
      color = 0x2ee06a;
      intensity = 0.9;
      scale = 1.05;
    } else if (state === 'move' || state === 'swap') {
      color = 0x2fa8ff;
      intensity = 0.8;
      scale = 1.04;
    }
    mat.emissive.setHex(color);
    mat.emissiveIntensity = intensity;
    pads[i].scale.setScalar(scale);
  }
}

/* ------------------------------------------------------------------ */
/* Drag and drop                                                       */
/* ------------------------------------------------------------------ */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
let drag = null; // { unit, from, over }

function setPointer(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function findPadAt(x, z) {
  let best = null;
  let bestD = 1.25;
  for (let i = 0; i < SLOT_COUNT; i++) {
    const d = Math.hypot(x - slotX(i), z - slotZ(i));
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function padHighlight(i) {
  if (!drag) return null;
  if (i === drag.from) return 'from';
  if (i === drag.over) {
    const a = units[drag.from];
    const b = units[i];
    if (!a) return null;
    if (!b) return 'move';
    if (b.level === a.level && a.level < MAX_LEVEL) return 'merge';
    return 'swap';
  }
  return null;
}

function onPointerDown(e) {
  if (battle.active || drag) return;
  setPointer(e);
  raycaster.setFromCamera(pointer, camera);
  const roots = [];
  for (const u of units) if (u && !u.dead) roots.push(u.group);
  const hits = raycaster.intersectObjects(roots, true);
  if (hits.length === 0) return;
  const unit = hits[0].object.userData.unit;
  if (!unit) return;

  drag = { unit, from: unit.slot, over: null };
  unit.dragging = true;
  canvas.classList.add('dragging');
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }

  if (raycaster.ray.intersectPlane(dragPlane, tmpA)) {
    drag.offX = clamp(unit.pos.x - tmpA.x, -0.7, 0.7);
    drag.offZ = clamp(unit.pos.z - tmpA.z, -0.7, 0.7);
  } else {
    drag.offX = 0;
    drag.offZ = 0;
  }
}

function onPointerMove(e) {
  if (!drag) return;
  setPointer(e);
  raycaster.setFromCamera(pointer, camera);
  if (raycaster.ray.intersectPlane(dragPlane, tmpA)) {
    const x = clamp(tmpA.x + drag.offX, -5.2, 5.2);
    const z = clamp(tmpA.z + drag.offZ, -1.2, 5.4);
    drag.unit.pos.x = x;
    drag.unit.pos.z = z;
    drag.over = findPadAt(x, z);
  }
}

function onPointerUp() {
  if (!drag) return;
  const d = drag;
  drag = null;
  d.unit.dragging = false;
  canvas.classList.remove('dragging');

  if (d.over !== null && d.over !== d.from) {
    const res = game.transfer(d.from, d.over);
    if (res.ok) applyTransfer(d.from, d.over, res);
  }
  updateHud();
}

function applyTransfer(from, to, res) {
  const a = units[from];
  const b = units[to];

  if (res.type === 'move') {
    units[to] = a;
    units[from] = null;
    a.slot = to;
    a.home.copy(padVec(to));
  } else if (res.type === 'swap') {
    units[to] = a;
    units[from] = b;
    a.slot = to;
    b.slot = from;
    a.home.copy(padVec(to));
    b.home.copy(padVec(from));
  } else if (res.type === 'merge') {
    const rec = game.slots[to];
    destroyUnit(a);
    destroyUnit(b);
    const nu = new Unit(rec.level, rec.id, to);
    units[to] = nu;
    units[from] = null;
    burst(nu.home.x, nu.home.y + 1.0, nu.home.z, 0xffe27a, 20, 3.5);
    toast(`${res.name} formed!`);
  }
}

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', onPointerUp);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

recruitBtn.addEventListener('click', () => {
  if (battle.active) return;
  const res = game.recruit();
  if (!res.ok) {
    toast(res.reason === 'gold' ? `You need ${res.cost} gold. Recruit cost goes up by 4 each time.` : 'No free slot. Merge warriors to make room.');
    shake(recruitBtn);
    return;
  }
  const rec = game.slots[res.slot];
  units[res.slot] = new Unit(rec.level, rec.id, res.slot);
  burst(padVec(res.slot).x, PAD_TOP + 0.9, padVec(res.slot).z, 0xfff0a0, 8, 2.2);
  updateHud();
});

battleBtn.addEventListener('click', () => {
  if (battle.active) return;
  startBattle();
});

resetBtn.addEventListener('click', () => {
  if (battle.active) return;
  if (!window.confirm('Reset all progress?')) return;
  game.reset();
  rebuildUnits();
  updateHud();
  toast('Progress reset.');
});

/* ------------------------------------------------------------------ */
/* Start                                                               */
/* ------------------------------------------------------------------ */

function rebuildUnits() {
  for (let i = 0; i < SLOT_COUNT; i++) {
    if (units[i]) { destroyUnit(units[i]); units[i] = null; }
  }
  for (let i = 0; i < SLOT_COUNT; i++) {
    const rec = game.slots[i];
    if (rec) units[i] = new Unit(rec.level, rec.id, i);
  }
}

let time = 0;
let last = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  if (!now) now = performance.now();
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
  last = now;
  time += dt;

  if (battle.active) updateBattle(dt);
  else updateIdle(dt);

  updateProjectiles(dt);
  updateParticles(dt);
  updatePads();
  updateBars();
  renderer.render(scene, camera);
}

onResize();
rebuildUnits();
updateHud();
animate();

// Small hook for debugging and automated checks.
window.__mtw = { game, units, camera, startBattle, sync: rebuildUnits, refresh: updateHud };
