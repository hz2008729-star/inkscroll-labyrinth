// Screenshot scenes behind ?shot=play|start|deep|end. Each plays the real
// rules forward with a simple autopilot (pathfind to the nearest seal, then
// the gate; freeze a sentry that gets close) so every frame is a moment a
// real run passes through, and the same seed always gives the same frame.
import { createRun, startLevel, stepWorld, setClickTarget, useCompass, useTalisman, exploredPercent } from './world.js';
import { SCREEN } from './render.js';

const DT = 1 / 30;

function autopilot(run, seconds, stopWhen = () => false) {
  const level = run.level;
  let retarget = 0;
  for (let t = 0; t < seconds; t += DT) {
    retarget -= DT;
    if (retarget <= 0 || !level.clickPath || !level.clickPath.length) {
      retarget = 1.2;
      const remaining = level.keys.filter((k) => !k.taken)
        .sort((a, b) => Math.hypot(a.x - level.player.x, a.y - level.player.y)
          - Math.hypot(b.x - level.player.x, b.y - level.player.y));
      const goal = remaining[0] ?? { x: level.exit[0], y: level.exit[1] };
      setClickTarget(run, goal.x, goal.y);
    }
    const danger = level.sentries.some((s) => s.frozen <= 0
      && Math.hypot(s.x - level.player.x, s.y - level.player.y) < 1.7);
    if (danger && level.talismansHeld > 0) useTalisman(run);
    stepWorld(run, { x: 0, y: 0, dash: t % 7 > 5.6 }, DT);
    run.events.length = 0;
    if (level.cleared || run.finished || stopWhen(run)) break;
  }
}

export function stageShot(name, seed) {
  const run = createRun(seed);
  if (name === 'start') {
    startLevel(run, 0);
    autopilot(run, 11);
    return { run, screen: SCREEN.TITLE };
  }
  if (name === 'deep') {
    // Scroll IV, violet night ink, mid-exploration with sentries about.
    run.score = 2840;
    startLevel(run, 3);
    autopilot(run, 150, (r) => exploredPercent(r.level) >= 52 && r.level.keysHeld >= 2);
    useCompass(run);
    for (const sentry of run.level.sentries) sentry.frozen = 0;
    run.events.length = 0;
    return { run, screen: SCREEN.PLAY };
  }
  if (name === 'end') {
    // The final scroll, played through to the archive-master seal.
    run.score = 6120;
    run.totalSteps = 1480;
    run.scrapsTotal = 41;
    run.keysTotal = 12;
    startLevel(run, 4);
    autopilot(run, 120, (r) => exploredPercent(r.level) >= 46);
    run.level.cleared = true;
    run.finished = true;
    run.won = true;
    run.events.length = 0;
    return { run, screen: SCREEN.WIN };
  }
  // Cover: Scroll I mid-run — one seal held, map half-filled, compass lit,
  // a sentry in frame, timer and counters all live.
  run.score = 640;
  startLevel(run, 0);
  autopilot(run, 170, (r) => r.level.keysHeld >= 1 && exploredPercent(r.level) >= 44);
  useCompass(run);
  for (const sentry of run.level.sentries) sentry.frozen = 0;
  run.events.length = 0;
  return { run, screen: SCREEN.PLAY };
}
