// Ink & Ivy entry point (Inkscroll Labyrinth): canvas sizing, the screen
// state machine (title / play / pause / cleared / over / win), click-to-walk
// conversion, and draining world events into sound.
import { VIEW, LEVELS } from './config.js';
import { seedFromQuery } from './random.js';
import {
  createRun, startLevel, stepWorld, setClickTarget,
  useCompass, useTalisman, toggleChalk,
} from './world.js';
import { render, mazeGeometry, SCREEN } from './render.js';
import { createInput } from './input.js';
import { playEvent, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const seed = seedFromQuery();
const shotName = new URLSearchParams(location.search).get('shot');

let run;
let screen;
if (shotName) {
  ({ run, screen } = stageShot(shotName, seed));
} else {
  run = createRun(seed);
  startLevel(run, 0);
  screen = SCREEN.TITLE;
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(VIEW.height * scale * window.devicePixelRatio);
}
window.addEventListener('resize', resize);
resize();

function announce(text) { status.textContent = text; }

function beginRun(levelIndex = 0) {
  run = createRun(seed);
  startLevel(run, levelIndex);
  screen = SCREEN.PLAY;
  announce(`${run.level.spec.name}. Find ${run.level.spec.keys} golden seals, then reach the cinnabar gate.`);
}

function confirm() {
  if (screen === SCREEN.TITLE) beginRun(0);
  else if (screen === SCREEN.CLEAR) {
    if (run.levelIndex >= LEVELS.length - 1) screen = SCREEN.WIN;
    else { startLevel(run, run.levelIndex + 1); screen = SCREEN.PLAY; }
  } else if (screen === SCREEN.OVER || screen === SCREEN.WIN) beginRun(0);
  else if (screen === SCREEN.PAUSE) screen = SCREEN.PLAY;
}

const input = createInput(canvas, VIEW, {
  compass: () => { if (screen === SCREEN.PLAY) useCompass(run); },
  talisman: () => { if (screen === SCREEN.PLAY) useTalisman(run); },
  chalk: () => { if (screen === SCREEN.PLAY) toggleChalk(run); },
  pause: () => {
    if (screen === SCREEN.PLAY) screen = SCREEN.PAUSE;
    else if (screen === SCREEN.PAUSE) screen = SCREEN.PLAY;
  },
  mute: () => setMuted(!isMuted()),
  restart: () => {
    if (screen === SCREEN.PLAY || screen === SCREEN.PAUSE) {
      const keepScore = run.score;
      const keepHearts = run.hearts;
      startLevel(run, run.levelIndex);
      run.score = keepScore;
      run.hearts = keepHearts;
      screen = SCREEN.PLAY;
    }
  },
  confirm,
  pickLevel: (index) => { if (screen === SCREEN.TITLE) beginRun(index); },
  click: (x, y) => {
    if (screen !== SCREEN.PLAY) { confirm(); return; }
    const g = mazeGeometry(run.level);
    const tx = Math.floor((x - g.x) / g.cell);
    const ty = Math.floor((y - g.y) / g.cell);
    if (tx >= 0 && ty >= 0 && tx < run.level.cols && ty < run.level.rows) {
      setClickTarget(run, tx, ty);
    }
  },
});

let last = performance.now();
let clock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  if (screen === SCREEN.PLAY && !shotName) {
    stepWorld(run, input, dt);
    for (const event of run.events) playEvent(event);
    run.events.length = 0;
    if (run.level.cleared) {
      screen = run.finished && run.won ? SCREEN.CLEAR : SCREEN.CLEAR;
      announce('Scroll cleared.');
    } else if (run.finished && !run.won) {
      screen = SCREEN.OVER;
      announce('The scroll rolls shut.');
    }
  }
  const scale = canvas.width / VIEW.width;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  render(ctx, run, screen, shotName ? 12.5 : clock, isMuted());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
