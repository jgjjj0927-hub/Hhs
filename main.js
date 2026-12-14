/* ============================================================
   main.js — WAVE 5 (updated: 2nd person camera, mobile UI)
   ============================================================ */

import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { ctx, cameraModes } from './three-scene.js';
import {
  applyPose, getPoseName, poseNames, motionState, female, male
} from './characters.js';

/* ---------- GUI ---------- */
const gui = new GUI({ title: 'Controls' });

const uiState = {
  speed: motionState.speed,
  camera: 'POV (female)',
  pose: getPoseName(),
  reset: () => resetView()
};

const cameraMap = {
  'POV (female)': 0,
  '2nd person (male)': 1,
  'Third person': 2,
  'Under (POV bottom)': 3
};

gui.add(uiState, 'speed', 0, 4, 0.05)
  .name('speed')
  .onChange(v => { motionState.speed = v; syncSlider(); });

gui.add(uiState, 'camera', Object.keys(cameraMap))
  .name('camera')
  .onChange(v => { cameraModes.current = cameraMap[v]; syncCamButtons(); });

gui.add(uiState, 'pose', poseNames)
  .name('pose')
  .onChange(v => { applyPose(poseNames.indexOf(v)); });

gui.add(uiState, 'reset').name('reset view');

function resetView() {
  applyPose(0);
  motionState.speed = 1.0;
  motionState.phase = 0;
  uiState.speed = 1.0;
  cameraModes.current = 0;
  uiState.camera = 'POV (female)';
  uiState.pose = poseNames[0];
  gui.controllers.forEach(c => c.updateDisplay());
  syncSlider();
  syncCamButtons();
}

/* ---------- keyboard ---------- */
function setCam(mode) {
  cameraModes.current = mode;
  const names = Object.keys(cameraMap);
  for (const [name, m] of Object.entries(cameraMap)) {
    if (m === mode) uiState.camera = name;
  }
  gui.controllers.forEach(c => c.updateDisplay());
  syncCamButtons();
}

function cyclePose(dir) {
  const i = poseNames.indexOf(getPoseName());
  applyPose(i + dir);
  uiState.pose = getPoseName();
  gui.controllers.forEach(c => c.updateDisplay());
}

addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  switch (e.key) {
    case '1': setCam(0); break;
    case '2': setCam(1); break;
    case '3': setCam(2); break;
    case '4': setCam(3); break;
    case 'ArrowUp':
      motionState.speed = Math.min(4, motionState.speed + 0.1);
      uiState.speed = motionState.speed;
      syncSlider();
      break;
    case 'ArrowDown':
      motionState.speed = Math.max(0, motionState.speed - 0.1);
      uiState.speed = motionState.speed;
      syncSlider();
      break;
    case 'ArrowLeft':  cyclePose(-1); break;
    case 'ArrowRight': cyclePose(1); break;
    case 'b': case 'B': {
      const i = poseNames.indexOf('onBed');
      if (i >= 0) {
        applyPose(i);
        uiState.pose = getPoseName();
        gui.controllers.forEach(c => c.updateDisplay());
      }
      break;
    }
    case 'r': case 'R': resetView(); break;
    case ' ':
      e.preventDefault();
      motionState.speed = motionState.speed > 0 ? 0 : 1.0;
      uiState.speed = motionState.speed;
      syncSlider();
      break;
  }
  gui.controllers.forEach(c => c.updateDisplay());
});

addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const root = gui.domElement.parentElement;
  if (root) root.style.display = root.style.display === 'none' ? '' : 'none';
});

/* ---------- touch controls ---------- */
const slider = document.getElementById('speed-slider');
function syncSlider() {
  if (slider) slider.value = motionState.speed;
}
function syncCamButtons() {
  document.querySelectorAll('[data-cam]').forEach(btn => {
    const m = parseInt(btn.dataset.cam, 10);
    btn.classList.toggle('active', m === cameraModes.current);
  });
}

document.querySelectorAll('[data-cam]').forEach(btn => {
  btn.addEventListener('click', () => setCam(parseInt(btn.dataset.cam, 10)));
});

document.querySelectorAll('[data-pose]').forEach(btn => {
  btn.addEventListener('click', () => cyclePose(parseInt(btn.dataset.pose, 10)));
});

document.querySelectorAll('[data-action]').forEach(btn => {
  btn.addEventListener('click', () => {
    const a = btn.dataset.action;
    if (a === 'reset') resetView();
    else if (a === 'bed') {
      const i = poseNames.indexOf('onBed');
      if (i >= 0) {
        applyPose(i);
        uiState.pose = getPoseName();
        gui.controllers.forEach(c => c.updateDisplay());
      }
    }
  });
});

if (slider) {
  slider.addEventListener('input', () => {
    motionState.speed = parseFloat(slider.value);
    uiState.speed = motionState.speed;
    gui.controllers.forEach(c => c.updateDisplay());
  });
}

/* ---------- hide loading ---------- */
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const el = document.getElementById('loading');
    if (el) el.classList.add('hidden');
  });
});

/* ---------- initial sync ---------- */
syncSlider();
syncCamButtons();

console.log('[main] ready — keys: 1 POV · 2 2nd · 3 3rd · 4 under · ↑↓ speed · ←→ pose · B bed · R reset · Space pause');
