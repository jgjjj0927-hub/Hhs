/* ============================================================
   characters.js — WAVE 4
   Female + male figures built from custom buffer geometry.
   Pose system, motion, camera target registration.
   ============================================================ */

import * as THREE from 'three';
import { ctx, registerTargets } from './three-scene.js';

/* ============================================================
   MATERIALS
   ============================================================ */
const skinF = new THREE.MeshStandardMaterial({
  color: 0xf3cbb2, roughness: 0.48, metalness: 0.0
});
const skinM = new THREE.MeshStandardMaterial({
  color: 0xd7a27a, roughness: 0.58, metalness: 0.0
});
const hairF = new THREE.MeshStandardMaterial({ color: 0x241610, roughness: 0.85 });
const hairM = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.8 });
const clothF = new THREE.MeshStandardMaterial({ color: 0x8a2050, roughness: 0.65 });
const clothM = new THREE.MeshStandardMaterial({ color: 0x203a6a, roughness: 0.65 });
const nipMat = new THREE.MeshStandardMaterial({ color: 0xc97a82, roughness: 0.42 });
const lipMat = new THREE.MeshStandardMaterial({ color: 0xc25a6a, roughness: 0.3 });
const browMat = new THREE.MeshStandardMaterial({ color: 0x241610, roughness: 0.7 });

/* ============================================================
   GEOMETRY HELPERS
   ============================================================ */
function lathe(profile, segments = 32) {
  const pts = profile.map(p => new THREE.Vector2(p[0], p[1]));
  const g = new THREE.LatheGeometry(pts, segments);
  g.computeVertexNormals();
  return g;
}

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* torso silhouette — female */
function torsoFemaleGeo() {
  const pts = [
    [0.19, 0.00], [0.20, 0.05], [0.21, 0.12], [0.195, 0.20],
    [0.16, 0.28], [0.145, 0.36], [0.155, 0.44], [0.175, 0.52],
    [0.17, 0.58], [0.12, 0.64], [0.07, 0.68]
  ];
  const g = lathe(pts, 40);
  g.scale(1.0, 1.0, 0.76);
  return g;
}

/* torso silhouette — male */
function torsoMaleGeo() {
  const pts = [
    [0.19, 0.00], [0.205, 0.06], [0.205, 0.14], [0.185, 0.22],
    [0.165, 0.30], [0.17, 0.38], [0.205, 0.46], [0.22, 0.54],
    [0.19, 0.60], [0.12, 0.66], [0.075, 0.72]
  ];
  const g = lathe(pts, 40);
  g.scale(1.05, 1.0, 0.82);
  return g;
}

/* breast — sphere reshaped into teardrop */
function breastGeo(radius = 0.105) {
  const g = new THREE.SphereGeometry(radius, 24, 20);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const front = Math.max(0, v.z / radius);
    const under = Math.max(0, -v.y / radius);
    v.z *= 1.0 + front * 0.34;
    v.y *= 1.0 - under * 0.14;
    v.y -= Math.pow(front, 2) * radius * 0.16;
    v.x *= 1.0 - Math.pow(Math.abs(v.y) / radius, 3) * 0.08;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* buttock — reshaped sphere */
function gluteGeo(radius = 0.13) {
  const g = new THREE.SphereGeometry(radius, 20, 16);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const back = Math.max(0, -v.z / radius);
    v.z -= back * back * radius * 0.22;
    v.y *= 0.92;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* head with facial structure */
function headGeo() {
  const g = new THREE.SphereGeometry(0.115, 32, 24);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const yN = v.y / 0.115;
    if (yN < -0.2) {
      const k = 1.0 + yN * 0.35;
      v.x *= k;
      v.z *= 0.9 + yN * 0.15;
    }
    if (yN > -0.1 && yN < 0.3) v.x *= 1.03;
    if (yN > 0.15 && yN < 0.4 && v.z > 0.06) v.z += 0.004;
    if (yN < -0.5 && v.z > 0.05) v.z += 0.008;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* tapered limb with joint bulges */
function limbGeo(len, r0, r1) {
  const pts = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r = r0 + (r1 - r0) * t;
    if (i === 0) r *= 1.08;
    if (i === steps) r *= 1.05;
    pts.push([r, t * len]);
  }
  return lathe(pts, 20);
}

function footGeo() {
  const g = new THREE.BoxGeometry(0.085, 0.05, 0.19);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (v.z > 0.05) v.x *= 0.85;
    if (v.z < -0.06) v.y *= 0.9;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* ============================================================
   BUILD LIMB (arm / leg with named joints)
   ============================================================ */
function buildArm(mat) {
  const g = new THREE.Group();
  const upper = mesh(limbGeo(0.24, 0.05, 0.042), mat, 0, -0.12, 0);
  const lower = mesh(limbGeo(0.22, 0.042, 0.035), mat, 0, -0.36, 0);
  const hand = mesh(new THREE.SphereGeometry(0.048, 14, 12), mat, 0, -0.50, 0);
  hand.scale.set(1.25, 0.7, 1.0);
  g.add(upper, lower, hand);
  g.userData.elbow = lower;
  g.userData.hand = hand;
  return g;
}

function buildLeg(mat) {
  const g = new THREE.Group();
  const thigh = mesh(limbGeo(0.32, 0.075, 0.055), mat, 0, -0.18, 0);
  const calf = mesh(limbGeo(0.30, 0.055, 0.04), mat, 0, -0.50, 0);
  const foot = mesh(footGeo(), mat, 0, -0.68, 0.05);
  g.add(thigh, calf, foot);
  g.userData.knee = calf;
  g.userData.foot = foot;
  return g;
}

/* ============================================================
   FEMALE FIGURE
   ============================================================ */
function buildFemale() {
  const root = new THREE.Group();
  root.name = 'femaleRoot';

  const body = new THREE.Group();
  body.name = 'femaleBody';
  root.add(body);

  // torso — pivot at hips (y=0.80 world)
  const torso = mesh(torsoFemaleGeo(), skinF, 0, 0.80, 0);
  body.add(torso);

  // breasts
  const bL = mesh(breastGeo(), skinF, -0.085, 1.28, 0.10);
  const bR = mesh(breastGeo(), skinF,  0.085, 1.28, 0.10);
  bL.rotation.y = -0.22;
  bR.rotation.y =  0.22;
  body.add(bL, bR);

  // nipples
  const nipG = new THREE.SphereGeometry(0.02, 12, 10);
  const nL = mesh(nipG, nipMat, -0.10, 1.30, 0.185);
  const nR = mesh(nipG, nipMat,  0.10, 1.30, 0.185);
  body.add(nL, nR);

  // glutes
  const glL = mesh(gluteGeo(), skinF, -0.10, 0.82, -0.14);
  const glR = mesh(gluteGeo(), skinF,  0.10, 0.82, -0.14);
  body.add(glL, glR);

  // neck
  body.add(mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.11, 16), skinF, 0, 1.46, 0));

  // head
  const head = mesh(headGeo(), skinF, 0, 1.585, 0);
  head.scale.set(1, 1.12, 1);
  head.name = 'femaleHead';
  body.add(head);

  // hair — cap + back length
  const cap = mesh(
    new THREE.SphereGeometry(0.125, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairF, 0, 1.60, 0
  );
  cap.scale.set(1, 1.08, 1);
  body.add(cap);
  const back = mesh(new THREE.CapsuleGeometry(0.10, 0.34, 8, 14), hairF, 0, 1.36, -0.10);
  body.add(back);

  // facial features
  const eyeG = new THREE.SphereGeometry(0.018, 12, 10);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.15 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x4a6a8a, roughness: 0.1 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });

  for (const sx of [-1, 1]) {
    const e = mesh(eyeG, eyeMat, sx * 0.045, 1.60, 0.098);
    e.scale.set(1.2, 0.9, 0.6);
    body.add(e);
    const ir = mesh(new THREE.SphereGeometry(0.010, 10, 8), irisMat, sx * 0.045, 1.60, 0.112);
    body.add(ir);
    const pu = mesh(new THREE.SphereGeometry(0.005, 8, 6), pupilMat, sx * 0.045, 1.60, 0.117);
    body.add(pu);

    // eyebrow
    const br = mesh(new THREE.BoxGeometry(0.035, 0.006, 0.008), browMat, sx * 0.045, 1.635, 0.108);
    br.rotation.z = sx * -0.12;
    body.add(br);
  }

  // nose
  const nose = mesh(new THREE.ConeGeometry(0.014, 0.03, 8), skinF, 0, 1.575, 0.115);
  nose.rotation.x = Math.PI * 0.5;
  body.add(nose);

  // lips
  const lips = mesh(new THREE.SphereGeometry(0.024, 16, 10), lipMat, 0, 1.542, 0.108);
  lips.scale.set(1.3, 0.45, 0.5);
  body.add(lips);

  // arms
  const armL = buildArm(skinF);
  const armR = buildArm(skinF);
  armL.position.set(-0.195, 1.36, 0);
  armR.position.set( 0.195, 1.36, 0);
  armL.rotation.z = -0.14;
  armR.rotation.z =  0.14;
  armL.name = 'femaleArmL';
  armR.name = 'femaleArmR';
  body.add(armL, armR);

  // legs
  const legL = buildLeg(skinF);
  const legR = buildLeg(skinF);
  legL.position.set(-0.11, 0.85, 0);
  legR.position.set( 0.11, 0.85, 0);
  legL.name = 'femaleLegL';
  legR.name = 'femaleLegR';
  body.add(legL, legR);

  // briefs
  const briefs = mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.11, 24), clothF, 0, 0.855, 0);
  briefs.scale.set(1.08, 1, 0.95);
  body.add(briefs);

  // expose rig for animation
  root.userData = {
    body, torso, head,
    bL, bR, glL, glR,
    armL, armR, legL, legR,
    breasts: [bL, bR],
    glutes: [glL, glR]
  };

  return root;
}

/* ============================================================
   MALE FIGURE
   ============================================================ */
function buildMale() {
  const root = new THREE.Group();
  root.name = 'maleRoot';

  const body = new THREE.Group();
  body.name = 'maleBody';
  root.add(body);

  // torso
  const torso = mesh(torsoMaleGeo(), skinM, 0, 0.78, 0);
  body.add(torso);

  // pecs
  const pecG = new THREE.SphereGeometry(0.09, 18, 14);
  const pecL = mesh(pecG, skinM, -0.085, 1.30, 0.10);
  const pecR = mesh(pecG, skinM,  0.085, 1.30, 0.10);
  pecL.scale.set(1.1, 0.7, 0.8);
  pecR.scale.set(1.1, 0.7, 0.8);
  body.add(pecL, pecR);

  // abs hint
  const absG = new THREE.SphereGeometry(0.045, 12, 10);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const ab = mesh(absG, skinM,
        (col === 0 ? -0.045 : 0.045),
        1.14 - row * 0.075,
        0.145
      );
      ab.scale.set(1, 0.9, 0.5);
      body.add(ab);
    }
  }

  // glutes
  const glL = mesh(gluteGeo(0.135), skinM, -0.10, 0.80, -0.15);
  const glR = mesh(gluteGeo(0.135), skinM,  0.10, 0.80, -0.15);
  body.add(glL, glR);

  // neck
  body.add(mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.11, 16), skinM, 0, 1.48, 0));

  // head
  const head = mesh(headGeo(), skinM, 0, 1.61, 0);
  head.scale.set(1, 1.10, 1);
  head.name = 'maleHead';
  body.add(head);

  // hair — short crop
  const cap = mesh(
    new THREE.SphereGeometry(0.125, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hairM, 0, 1.63, 0
  );
  body.add(cap);

  // facial features (simpler, angular)
  const eyeG = new THREE.SphereGeometry(0.016, 12, 10);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.15 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3a5a4a, roughness: 0.1 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  for (const sx of [-1, 1]) {
    const e = mesh(eyeG, eyeMat, sx * 0.048, 1.625, 0.102);
    e.scale.set(1.2, 0.85, 0.6);
    body.add(e);
    body.add(mesh(new THREE.SphereGeometry(0.009, 10, 8), irisMat, sx * 0.048, 1.625, 0.115));
    body.add(mesh(new THREE.SphereGeometry(0.0045, 8, 6), pupilMat, sx * 0.048, 1.625, 0.120));
    const br = mesh(new THREE.BoxGeometry(0.038, 0.008, 0.008), browMat, sx * 0.048, 1.658, 0.110);
    br.rotation.z = sx * -0.06;
    body.add(br);
  }

  // nose (bridge)
  const nose = mesh(new THREE.ConeGeometry(0.015, 0.034, 8), skinM, 0, 1.60, 0.118);
  nose.rotation.x = Math.PI * 0.5;
  body.add(nose);

  // lips (thinner)
  const lips = mesh(new THREE.SphereGeometry(0.022, 16, 10), lipMat, 0, 1.565, 0.110);
  lips.scale.set(1.35, 0.35, 0.5);
  lips.material = new THREE.MeshStandardMaterial({ color: 0xa8605c, roughness: 0.35 });
  body.add(lips);

  // jaw shadow hint
  const jaw = mesh(new THREE.SphereGeometry(0.10, 20, 14), skinM, 0, 1.55, 0.03);
  jaw.scale.set(1.05, 0.5, 0.95);
  body.add(jaw);

  // arms
  const armL = buildArm(skinM);
  const armR = buildArm(skinM);
  armL.position.set(-0.22, 1.38, 0);
  armR.position.set( 0.22, 1.38, 0);
  armL.rotation.z = -0.11;
  armR.rotation.z =  0.11;
  armL.name = 'maleArmL';
  armR.name = 'maleArmR';
  body.add(armL, armR);

  // legs
  const legL = buildLeg(skinM);
  const legR = buildLeg(skinM);
  legL.position.set(-0.12, 0.82, 0);
  legR.position.set( 0.12, 0.82, 0);
  legL.name = 'maleLegL';
  legR.name = 'maleLegR';
  body.add(legL, legR);

  // briefs
  const briefs = mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.12, 24), clothM, 0, 0.82, 0);
  briefs.scale.set(1.05, 1, 0.92);
  body.add(briefs);

  // anatomy bulge (shaped, not primitive — refined silhouette)
  const bulge = mesh(new THREE.SphereGeometry(0.085, 20, 16), clothM, 0, 0.76, 0.11);
  const bpos = bulge.geometry.attributes.position;
  const bv = new THREE.Vector3();
  for (let i = 0; i < bpos.count; i++) {
    bv.fromBufferAttribute(bpos, i);
    const front = Math.max(0, bv.z / 0.085);
    bv.z *= 1.0 + front * 0.5;
    bv.y *= 0.85;
    bpos.setXYZ(i, bv.x, bv.y, bv.z);
  }
  bulge.geometry.computeVertexNormals();
  body.add(bulge);
  root.userData.bulge = bulge;

  root.userData = {
    body, torso, head,
    armL, armR, legL, legR,
    glutes: [glL, glR],
    pecs: [pecL, pecR],
    bulge
  };

  return root;
}

/* ============================================================
   INSTANTIATE + ADD TO SCENE
   ============================================================ */
const female = buildFemale();
const male = buildMale();

female.position.set(-0.45, 0, 0);
male.position.set(0.55, 0, 0);

ctx.scene.add(female);
ctx.scene.add(male);

/* register camera targets so wave 3's updateCamera can track them */
registerTargets(female, male);

/* ============================================================
   POSE SYSTEM
   ============================================================ */
const poses = {
  stand: {
    female: { pos: [-0.45, 0, 0], rot: [0, 0, 0] },
    male:   { pos: [ 0.55, 0, 0], rot: [0, 0, 0] },
    joints: {
      fArmL: 0, fArmR: 0, fLegL: 0, fLegR: 0,
      mArmL: 0, mArmR: 0, mLegL: 0, mLegR: 0
    }
  },
  faceToFace: {
    female: { pos: [-0.22, 0, 0], rot: [0, 0, 0] },
    male:   { pos: [ 0.22, 0, 0], rot: [0, 0, 0] },
    joints: {
      fArmL: -0.9, fArmR: -0.9, fLegL: -0.25, fLegR: -0.25,
      mArmL: -0.9, mArmR: -0.9, mLegL:  0.25, mLegR:  0.25
    }
  },
  behind: {
    female: { pos: [0, 0, 0.35], rot: [0, Math.PI, 0] },
    male:   { pos: [0, 0, -0.15], rot: [0, 0, 0] },
    joints: {
      fArmL: -1.1, fArmR: -1.1, fLegL: -0.35, fLegR: -0.35,
      mArmL: -0.5, mArmR: -0.5, mLegL:  0.20, mLegR:  0.20
    }
  },
  under: {
    female: { pos: [0, 0.55, 0], rot: [Math.PI / 2, 0, 0] },
    male:   { pos: [0, 1.10, 0], rot: [Math.PI / 2, 0, 0] },
    joints: {
      fArmL: -0.4, fArmR: -0.4, fLegL: -1.2, fLegR: -1.2,
      mArmL: -0.4, mArmR: -0.4, mLegL: -1.0, mLegR: -1.0
    }
  }
};

const poseNames = Object.keys(poses);
let poseIndex = 0;

export function applyPose(index) {
  poseIndex = ((index % poseNames.length) + poseNames.length) % poseNames.length;
  const p = poses[poseNames[poseIndex]];

  female.position.fromArray(p.female.pos);
  female.rotation.set(...p.female.rot);
  male.position.fromArray(p.male.pos);
  male.rotation.set(...p.male.rot);

  const fr = female.userData;
  const mr = male.userData;
  const j = p.joints;

  fr.armL.rotation.x = j.fArmL;
  fr.armR.rotation.x = j.fArmR;
  fr.legL.rotation.x = j.fLegL;
  fr.legR.rotation.x = j.fLegR;

  mr.armL.rotation.x = j.mArmL;
  mr.armR.rotation.x = j.mArmR;
  mr.legL.rotation.x = j.mLegL;
  mr.legR.rotation.x = j.mLegR;

  // return roots back to their base translation in 'under' so they don't
  // float — the rig has 'under' positioned higher for camera composition
  return poseNames[poseIndex];
}

export function getPoseName() {
  return poseNames[poseIndex];
}

export function getPoseCount() {
  return poseNames.length;
}

export { female, male };

/* ============================================================
   MOTION — speed-driven thrust + secondary jiggle
   ============================================================ */
export const motionState = {
  speed: 1.0,
  phase: 0
};

export function tickMotion(dt) {
  motionState.phase += dt * motionState.speed * 2.4;
  const s = Math.sin(motionState.phase);
  const amp = 0.06 * motionState.speed;
  const cur = poseNames[poseIndex];

  if (cur === 'faceToFace' || cur === 'behind') {
    const mBase = cur === 'behind' ? -0.15 : 0.22;
    const fBase = cur === 'behind' ? 0.35 : -0.22;
    male.position.z = mBase + s * amp;
    female.position.z = fBase + s * amp * 0.3;
  } else if (cur === 'under') {
    male.position.y = 1.10 + s * amp * 0.6;
  }

  // secondary motion: breasts & glutes respond to phase
  const jig = Math.sin(motionState.phase * 1.05) * 0.015 * motionState.speed;
  const fr = female.userData;
  if (fr.breasts) {
    fr.breasts[0].position.y = 1.28 + jig;
    fr.breasts[1].position.y = 1.28 + jig;
  }
  if (fr.glutes) {
    fr.glutes[0].scale.y = 0.92 + jig * 0.5;
    fr.glutes[1].scale.y = 0.92 + jig * 0.5;
  }

  // arms drift subtly
  fr.armL.rotation.x += Math.sin(motionState.phase * 1.1) * 0.0015 * motionState.speed;
  fr.armR.rotation.x += Math.cos(motionState.phase * 1.1) * 0.0015 * motionState.speed;

  // male glutes reactive
  const mr = male.userData;
  if (mr.glutes) {
    mr.glutes[0].scale.z = 1 + jig * 0.4;
    mr.glutes[1].scale.z = 1 + jig * 0.4;
  }
}

/* register into scene loop */
ctx.updaters.push(tickMotion);

/* initial pose */
applyPose(0);

/* ============================================================
   EXPOSE FOR WAVE 5
   ============================================================ */
window.__characters = {
  female,
  male,
  applyPose,
  getPoseName,
  getPoseCount,
  poseNames,
  motionState
};
