/* ============================================================
   nudity.js — WAVE 6
   Removes briefs, replaces male bulge with full anatomy.
   Imports character roots from characters.js.
   Must be loaded AFTER characters.js.
   ============================================================ */

import * as THREE from 'three';
import { ctx } from './three-scene.js';

/* wait for characters to be in the scene */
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

/* ---------- materials ---------- */
const skinF = new THREE.MeshStandardMaterial({ color: 0xf3cbb2, roughness: 0.48 });
const skinM = new THREE.MeshStandardMaterial({ color: 0xd7a27a, roughness: 0.58 });
const shaftMat = new THREE.MeshStandardMaterial({ color: 0xc98f74, roughness: 0.52 });
const headMat = new THREE.MeshStandardMaterial({ color: 0xc47a72, roughness: 0.45 });
const hairPatchMat = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.9 });

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* ============================================================
   STRIP CLOTHING — remove briefs/panty by name convention
   ============================================================ */
function removeBriefs(root) {
  if (!root) return;
  const toRemove = [];
  root.traverse(o => {
    if (o.isMesh && o.material && o.material.color) {
      const c = o.material.color.getHex();
      // briefs colors from characters.js: clothF 0x8a2050, clothM 0x203a6a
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

/* also hide male bulge (it was clothM colored — already gone, but
   if it was recolored, hide by name/proximity) */
if (maleRoot) {
  maleRoot.traverse(o => {
    if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry') {
      const p = o.position;
      // bulge sat around y 0.76, z 0.11
      if (Math.abs(p.y - 0.76) < 0.05 && Math.abs(p.z - 0.11) < 0.05) {
        o.visible = false;
      }
    }
  });
}

/* ============================================================
   FEMALE — pubic shape (soft mound, no explicit detail)
   ============================================================ */
function addFemalePubis(root) {
  if (!root) return;
  const body = root.children[0] || root;

  // soft mound
  const moundG = new THREE.SphereGeometry(0.075, 20, 16);
  const pos = moundG.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const front = Math.max(0, v.z / 0.075);
    v.z *= 1.0 + front * 0.35;
    v.y *= 0.85;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  moundG.computeVertexNormals();
  const mound = mesh(moundG, skinF, 0, 0.845, 0.09);
  body.add(mound);

  // soft cleft line — thin dark inset
  const cleftG = new THREE.CapsuleGeometry(0.004, 0.055, 4, 8);
  const cleft = mesh(cleftG, new THREE.MeshStandardMaterial({ color: 0xb87a78, roughness: 0.5 }), 0, 0.83, 0.135);
  cleft.rotation.z = Math.PI / 2;
  body.add(cleft);

  // hair patch (optional, subtle)
  const patchG = new THREE.SphereGeometry(0.055, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const patch = mesh(patchG, hairPatchMat, 0, 0.875, 0.09);
  patch.scale.set(1, 0.5, 0.9);
  patch.rotation.x = -0.3;
  body.add(patch);
}

/* ============================================================
   MALE — full anatomy
   shaft, head, scrotum, hair patch.
   built so it can swing with motion (phase-driven).
   ============================================================ */
function buildMaleAnatomy(root) {
  if (!root) return null;
  const body = root.children[0] || root;

  const group = new THREE.Group();
  group.name = 'maleAnatomy';
  group.position.set(0, 0.80, 0.08);

  // shaft — tapered capsule, angled slightly forward/down
  const shaftLen = 0.16;
  const shaftPts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const r = 0.032 + (0.026 - 0.032) * t;
    shaftPts.push([r, t * shaftLen]);
  }
  const shaftGeo = new THREE.LatheGeometry(
    shaftPts.map(p => new THREE.Vector2(p[0], p[1])), 20
  );
  shaftGeo.computeVertexNormals();
  const shaft = mesh(shaftGeo, shaftMat, 0, 0, 0);
  shaft.rotation.x = Math.PI * 0.5 - 0.35; // forward + slight down
  group.add(shaft);

  // glans — rounded head, slightly wider
  const glansG = new THREE.SphereGeometry(0.038, 20, 16);
  const gpos = glansG.attributes.position;
  const gv = new THREE.Vector3();
  for (let i = 0; i < gpos.count; i++) {
    gv.fromBufferAttribute(gpos, i);
    const f = Math.max(0, gv.y / 0.038);
    gv.y *= 1.05 + f * 0.15;
    gpos.setXYZ(i, gv.x, gv.y, gv.z);
  }
  glansG.computeVertexNormals();
  const glans = mesh(glansG, headMat, 0, 0.165, 0.045);
  glans.rotation.x = Math.PI * 0.5 - 0.35;
  glans.scale.set(1.05, 1, 1.05);
  group.add(glans);

  // scrotum — two soft lobes
  const scG = new THREE.SphereGeometry(0.05, 18, 14);
  const scL = mesh(scG, shaftMat, -0.028, -0.02, 0.02);
  const scR = mesh(scG, shaftMat,  0.028, -0.02, 0.02);
  scL.scale.set(1, 1.15, 0.9);
  scR.scale.set(1, 1.15, 0.9);
  group.add(scL, scR);

  // hair patch above base
  const hairG = new THREE.SphereGeometry(0.07, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const hair = mesh(hairG, hairPatchMat, 0, 0.02, 0.0);
  hair.scale.set(1.1, 0.55, 0.9);
  hair.rotation.x = 0.2;
  group.add(hair);

  body.add(group);

  // expose for motion hook
  root.userData.anatomy = group;
  root.userData.shaft = shaft;
  root.userData.glans = glans;

  return group;
}

addFemalePubis(femaleRoot);
buildMaleAnatomy(maleRoot);

/* ============================================================
   MOTION — gentle sway synced to motionState.phase
   ============================================================ */
let phaseRef = 0;

ctx.updaters.push((dt) => {
  // motionState lives in characters.js on window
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

console.log('[nudity] anatomy attached — briefs removed, male anatomy built');
