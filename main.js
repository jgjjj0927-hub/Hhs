/* ============================================================
   main.js — WAVE 5
   Wires the scene, characters, GUI and input together.
   Must be loaded last.
   ============================================================ */

import * as THREE from 'three';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { ctx, cameraModes } from './three-scene.js';
import {
  applyPose,
  getPoseName,
  getPoseCount,
  poseNames,
  motionState,
  female,
  male
} from './characters.js';

/* ============================================================
   GUARD — wait for scene to be ready
   ============================================================ */
if (!ctx.ready) {
  console.warn('[main] scene not ready, waiting...');
}

/* ============================================================
   GUI — control panel
   ============================================================ */
const gui = new GUI({ title: 'Controls' });

const uiState = {
  speed: motionState.speed,
  camera: 'POV (female)',
  pose: getPoseName(),
  reset: () => resetView()
};

const cameraMap = {
  'POV (female)': 0,
  'Third person': 1,
  'Under (POV bottom)': 2
};

gui.add(uiState, 'speed', 0, 4, 0.05)
  .name('speed')
  .onChange(v => { motionState.speed = v; });

gui.add(uiState, 'camera', Object.keys(cameraMap))
  .name('camera')
  .onChange(v => { cameraModes.current = cameraMap[v]; });

gui.add(uiState, 'pose', poseNames)
  .name('pose')
  .onChange(v => { applyPose(poseNames.indexOf(v)); });

gui.add(uiState, 'reset').name('reset view');

/* ============================================================
   RESET VIEW
   ============================================================ */
function resetView() {
  applyPose(0);
  uiState.speed = 1.0;
  motionState.speed = 1.0;
  motionState.phase = 0;
  cameraModes.current = 0;
  uiState.camera = 'POV (female)';
  uiState.pose = poseNames[0];
  gui.controllers.forEach(c => c.updateDisplay());
}

/* ============================================================
   KEYBOARD
   ============================================================ */
addEventListener('keydown', (e) => {
  // ignore when typing in a GUI field
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

  switch (e.key) {
    case '1':
      cameraModes.current = 0;
      uiState.camera = 'POV (female)';
      break;
    case '2':
      cameraModes.current = 1;
      uiState.camera = 'Third person';
      break;
    case '3':
      cameraModes.current = 2;
      uiState.camera = 'Under (POV bottom)';
      break;
    case 'ArrowUp':
      motionState.speed = Math.min(4, motionState.speed + 0.1);
      uiState.speed = motionState.speed;
      break;
    case 'ArrowDown':
      motionState.speed = Math.max(0, motionState.speed - 0.1);
      uiState.speed = motionState.speed;
      break;
    case 'ArrowLeft': {
      const i = poseNames.indexOf(getPoseName());
      applyPose(i - 1);
      uiState.pose = getPoseName();
      break;
    }
    case 'ArrowRight': {
      const i = poseNames.indexOf(getPoseName());
      applyPose(i + 1);
      uiState.pose = getPoseName();
      break;
    }
    case 'r':
    case 'R':
      resetView();
      break;
    case ' ':
      e.preventDefault();
      motionState.speed = motionState.speed > 0 ? 0 : 1.0;
      uiState.speed = motionState.speed;
      break;
  }
  gui.controllers.forEach(c => c.updateDisplay());
});

/* ============================================================
   MOUSE — toggle GUI with right-click
   ============================================================ */
addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const root = gui.domElement.parentElement;
  if (root) root.style.display = root.style.display === 'none' ? '' : 'none';
});

/* ============================================================
   HIDE LOADING (safety, in case wave 3 didn't)
   ============================================================ */
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const el = document.getElementById('loading');
    if (el) el.classList.add('hidden');
  });
});

/* ============================================================
   EXPOSE FOR DEBUG
   ============================================================ */
window.__main = {
  gui,
  uiState,
  cameraModes,
  motionState,
  applyPose,
  getPoseName,
  female,
  male,
  resetView
};

console.log('[main] Playground ready. keys: 1/2/3 camera · ↑↓ speed · ←→ pose · R reset · Space pause');
