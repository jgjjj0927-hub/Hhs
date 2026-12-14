/* ============================================================
   three-scene.js — WAVE 3 (updated: 2nd person camera)
   Scene core: renderer, lights, floor, cameras, render loop.
   ============================================================ */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const ctx = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  clock: null,
  mixers: [],
  updaters: [],
  targets: null,
  ready: false
};

/* ---------- renderer ---------- */
function createRenderer() {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const app = document.getElementById('app');
  if (app) app.appendChild(renderer.domElement);
  else document.body.appendChild(renderer.domElement);

  return renderer;
}

/* ---------- scene ---------- */
function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a0d);
  scene.fog = new THREE.Fog(0x0a0a0d, 7, 26);
  return scene;
}

/* ---------- lights ---------- */
function createLights(scene) {
  const hemi = new THREE.HemisphereLight(0xffe6f0, 0x221122, 0.5);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffd9e6, 1.7);
  key.position.set(3, 5, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 20;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  scene.add(key.target);

  const rim = new THREE.PointLight(0xff5fa2, 2.4, 12, 2);
  rim.position.set(-2.5, 1.6, -2.2);
  scene.add(rim);

  const fill = new THREE.PointLight(0x5fa2ff, 1.3, 10, 2);
  fill.position.set(2.5, 1.2, -2.0);
  scene.add(fill);

  const bounce = new THREE.PointLight(0xffe6f0, 0.3, 6, 2);
  bounce.position.set(0, 0.1, 1.2);
  scene.add(bounce);

  return { key, rim, fill, hemi };
}

/* ---------- floor ---------- */
function createFloor(scene) {
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a22,
    roughness: 0.92,
    metalness: 0.05
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  scene.add(floor);

  const grid = new THREE.GridHelper(18, 36, 0x333344, 0x1e1e28);
  grid.position.y = 0.001;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  scene.add(grid);

  return { floor, grid };
}

/* ---------- camera ---------- */
function createCamera(renderer) {
  const camera = new THREE.PerspectiveCamera(
    52,
    innerWidth / innerHeight,
    0.05,
    200
  );
  camera.position.set(2.4, 1.9, 3.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.9, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.4;
  controls.maxDistance = 10;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.enablePan = false;

  return { camera, controls };
}

/* ---------- camera modes ----------
   0 = POV female (first person, through her eyes)
   1 = second person (through his eyes, looking at her)
   2 = third person orbit
   3 = under (low POV from her hips)
---------------------------------- */
export const cameraModes = {
  current: 0,
  lerp: 0.12
};

export function registerTargets(femaleRoot, maleRoot) {
  ctx.targets = { femaleRoot, maleRoot };
}

const _v = new THREE.Vector3();
const _t = new THREE.Vector3();

export function updateCamera() {
  if (!ctx.targets) return;

  const { femaleRoot, maleRoot } = ctx.targets;
  const mode = cameraModes.current;

  if (mode === 0) {
    // POV female — through her eyes, looking at him
    femaleRoot.getWorldPosition(_v);
    _v.y += 1.55;
    ctx.camera.position.lerp(_v, cameraModes.lerp);

    maleRoot.getWorldPosition(_t);
    _t.y += 1.25;
    ctx.controls.target.lerp(_t, cameraModes.lerp);
  } else if (mode === 1) {
    // second person — through his eyes, looking at her
    maleRoot.getWorldPosition(_v);
    _v.y += 1.60;
    ctx.camera.position.lerp(_v, cameraModes.lerp);

    femaleRoot.getWorldPosition(_t);
    _t.y += 1.20;
    ctx.controls.target.lerp(_t, cameraModes.lerp);
  } else if (mode === 2) {
    // third person orbit around the pair
    maleRoot.getWorldPosition(_v);
    _v.y += 1.3;
    _v.z += 3.1;
    ctx.camera.position.lerp(_v, 0.08);

    _t.set(0, 0.95, 0);
    ctx.controls.target.lerp(_t, 0.1);
  } else {
    // under — low POV looking up from her hips
    femaleRoot.getWorldPosition(_v);
    _v.y = 0.32;
    _v.z += 1.45;
    ctx.camera.position.lerp(_v, cameraModes.lerp);

    femaleRoot.getWorldPosition(_t);
    _t.y = 1.05;
    ctx.controls.target.lerp(_t, cameraModes.lerp);
  }
}

/* ---------- loop ---------- */
function animate() {
  const dt = Math.min(ctx.clock.getDelta(), 0.05);

  for (let i = 0; i < ctx.updaters.length; i++) {
    ctx.updaters[i](dt);
  }
  for (let i = 0; i < ctx.mixers.length; i++) {
    ctx.mixers[i].update(dt);
  }

  updateCamera();
  ctx.controls.update();
  ctx.renderer.render(ctx.scene, ctx.camera);

  requestAnimationFrame(animate);
}

/* ---------- resize ---------- */
function onResize() {
  ctx.camera.aspect = innerWidth / innerHeight;
  ctx.camera.updateProjectionMatrix();
  ctx.renderer.setSize(innerWidth, innerHeight);
  ctx.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
}

/* ---------- boot ---------- */
export function bootScene() {
  ctx.renderer = createRenderer();
  ctx.scene = createScene();
  ctx.lights = createLights(ctx.scene);
  ctx.ground = createFloor(ctx.scene);

  const { camera, controls } = createCamera(ctx.renderer);
  ctx.camera = camera;
  ctx.controls = controls;
  ctx.clock = new THREE.Clock();

  addEventListener('resize', onResize);
  window.__playground = ctx;
  ctx.ready = true;
  animate();
  return ctx;
}

bootScene();

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const el = document.getElementById('loading');
    if (el) el.classList.add('hidden');
  });
});
