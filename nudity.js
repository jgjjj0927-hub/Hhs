//* ============================================================
   nudity.js — WAVE 7
   Removes briefs, adds realistic anatomy.
   ============================================================ */

import * as THREE from 'three';
import { ctx } from './three-scene.js';

function findByName(name) {
  let found = null;
  ctx.scene.traverse(o => {
    if (o.name === name) found = o;
  });
  return found;
}

const femaleRoot = findByName('femaleRoot');
const maleRoot = findByName('maleRoot');

if (!femaleRoot || !maleRoot) {
  console.warn('[nudity] character roots not found — load after characters.js');
}

const skinF = new THREE.MeshStandardMaterial({ color: 0xf3cbb2, roughness: 0.48 });
const skinM = new THREE.MeshStandardMaterial({ color: 0xd7a27a, roughness: 0.58 });
const shaftMat = new THREE.MeshStandardMaterial({ color: 0xc98f74, roughness: 0.52 });
const headMat = new THREE.MeshStandardMaterial({ color: 0xc47a72, roughness: 0.45 });
const hairPatchMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.9 });
const moundMat = new THREE.MeshStandardMaterial({ color: 0xe8b89e, roughness: 0.5 });
const cleftMat = new THREE.MeshStandardMaterial({ color: 0xb87a78, roughness: 0.5 });

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function removeBriefs(root) {
  if (!root) return;
  const toRemove = [];
  root.traverse(o => {
    if (o.isMesh && o.material && o.material.color) {
      const c = o.material.color.getHex();
      if (c === 0x8a2050 || c === 0x203a6a) {
        toRemove.push(o);
      }
    }
  });
  toRemove.forEach(o => {
    o.visible = false;
    if (o.parent) o.parent.remove(o);
  });
}

removeBriefs(femaleRoot);
removeBriefs(maleRoot);

if (maleRoot) {
  maleRoot.traverse(o => {
    if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry') {
      const p = o.position;
      if (Math.abs(p.y - 0.76) < 0.05 && Math.abs(p.z - 0.11) < 0.05) {
        o.visible = false;
      }
    }
  });
}

/* ---------- FEMALE — realistic pubic mound + cleft + hair ---------- */
function addFemalePubis(root) {
  if (!root) return;
  const body = root.children[0] || root;

  const moundG = new THREE.SphereGeometry(0.078, 24, 18);
  const pos = moundG.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const front = Math.max(0, v.z / 0.078);
    v.z *= 1.0 + front * 0.38;
    v.y *= 0.82;
    v.x *= 1.0 - Math.abs(v.y / 0.078) * 0.15;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  moundG.computeVertexNormals();
  const mound = mesh(moundG, moundMat, 0, 0.845, 0.085);
  body.add(mound);

  const cleftG = new THREE.CapsuleGeometry(0.0045, 0.058, 6, 10);
  const cleft = mesh(cleftG, cleftMat, 0, 0.83, 0.138);
  cleft.rotation.z = Math.PI / 2;
  body.add(cleft);

  const lipG = new THREE.SphereGeometry(0.018, 14, 10);
  const lipL = mesh(lipG, cleftMat, -0.022, 0.822, 0.132);
  const lipR = mesh(lipG, cleftMat,  0.022, 0.822, 0.132);
  lipL.scale.set(1.1, 0.9, 0.5);
  lipR.scale.set(1.1, 0.9, 0.5);
  body.add(lipL, lipR);

  const patchG = new THREE.SphereGeometry(0.058, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const patch = mesh(patchG, hairPatchMat, 0, 0.878, 0.088);
  patch.scale.set(1.0, 0.5, 0.9);
  patch.rotation.x = -0.32;
  body.add(patch);

  root.userData.pubis = { mound, cleft };
}

/* ---------- MALE — full anatomy ---------- */
function buildMaleAnatomy(root) {
  if (!root) return null;
  const body = root.children[0] || root;

  const group = new THREE.Group();
  group.name = 'maleAnatomy';
  group.position.set(0, 0.80, 0.08);

  const shaftLen = 0.17;
  const shaftPts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = 0.034 + (0.027 - 0.034) * t;
    shaftPts.push([r, t * shaftLen]);
  }
  const shaftGeo = new THREE.LatheGeometry(
    shaftPts.map(p => new THREE.Vector2(p[0], p[1])), 24
  );
  shaftGeo.computeVertexNormals();
  const shaft = mesh(shaftGeo, shaftMat, 0, 0, 0);
  shaft.rotation.x = Math.PI * 0.5 - 0.35;
  group.add(shaft);

  const glansG = new THREE.SphereGeometry(0.040, 22, 18);
  const gpos = glansG.attributes.position;
  const gv = new THREE.Vector3();
  for (let i = 0; i < gpos.count; i++) {
    gv.fromBufferAttribute(gpos, i);
    const f = Math.max(0, gv.y / 0.040);
    gv.y *= 1.06 + f * 0.18;
    gv.x *= 1.0 - f * 0.04;
    gv.z *= 1.0 - f * 0.04;
    gpos.setXYZ(i, gv.x, gv.y, gv.z);
  }
  glansG.computeVertexNormals();
  const glans = mesh(glansG, headMat, 0, 0.175, 0.048);
  glans.rotation.x = Math.PI * 0.5 - 0.35;
  glans.scale.set(1.06, 1, 1.06);
  group.add(glans);

  const ridgeG = new THREE.TorusGeometry(0.038, 0.006, 10, 20);
  const ridge = mesh(ridgeG, headMat, 0, 0.168, 0.046);
  ridge.rotation.x = Math.PI * 0.5 - 0.35;
  group.add(ridge);

  const scG = new THREE.SphereGeometry(0.052, 20, 16);
  const scL = mesh(scG, shaftMat, -0.030, -0.025, 0.020);
  const scR = mesh(scG, shaftMat,  0.030, -0.025, 0.020);
  scL.scale.set(1.0, 1.18, 0.92);
  scR.scale.set(1.0, 1.18, 0.92);
  group.add(scL, scR);

  const hairG = new THREE.SphereGeometry(0.072, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const hair = mesh(hairG, hairPatchMat, 0, 0.020, 0.0);
  hair.scale.set(1.1, 0.55, 0.9);
  hair.rotation.x = 0.2;
  group.add(hair);

  body.add(group);

  root.userData.anatomy = group;
  root.userData.shaft = shaft;
  root.userData.glans = glans;
  root.userData.scrotum = [scL, scR];

  return group;
}

addFemalePubis(femaleRoot);
buildMaleAnatomy(maleRoot);

let phaseRef = 0;

ctx.updaters.push((dt) => {
  const ms = window.__characters && window.__characters.motionState;
  if (!ms) return;
  phaseRef += dt * ms.speed * 2.4;

  const sway = Math.sin(phaseRef) * 0.08 * ms.speed;
  const bounce = Math.abs(Math.sin(phaseRef * 0.5)) * 0.02 * ms.speed;

  if (maleRoot && maleRoot.userData.anatomy) {
    const a = maleRoot.userData.anatomy;
    a.rotation.x = sway * 0.6;
    a.position.z = 0.08 + bounce;
  }
});

console.log('[nudity] wave 7 — anatomy attached');
