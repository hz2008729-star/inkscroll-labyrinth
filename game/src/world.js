// World state and rules for Inkscroll Labyrinth: growing each scroll,
// placing seals / scraps / hourglasses / ink-lamps / talismans / thorn
// cracks / portal pairs / bronze rotating gates, then stepping the scribe,
// the paperweight sentries, the timer and the filling map.
import { LEVELS, PLAYER, SENTRY, SCORE, TILE } from './config.js';
import { makeRandom } from './random.js';
import { growMaze, isFloor, floorTiles, deadEnds, distanceField, findPath, farthestTile } from './maze.js';

export const EVENT = {
  SCRAP: 'scrap', KEY: 'key', HOURGLASS: 'hourglass', LAMP: 'lamp', TALISMAN: 'talisman',
  GATE: 'gate', PORTAL: 'portal', HURT: 'hurt', FREEZE: 'freeze', COMPASS: 'compass',
  CLEAR: 'clear', TIMEOUT: 'timeout', LOCKED: 'locked', CHALK: 'chalk',
};

export function createRun(seed) {
  return {
    seed, levelIndex: 0, score: 0, hearts: 3, totalSteps: 0, totalTime: 0,
    scrapsTotal: 0, keysTotal: 0, finished: false, won: false,
    level: null, events: [],
  };
}

function placeFar(rng, candidates, taken, dist, minDist, count) {
  const sorted = candidates
    .filter(([x, y]) => !taken.has(`${x},${y}`) && dist[y * 1000 + x] !== undefined)
    .sort((a, b) => dist[b[1] * 1000 + b[0]] - dist[a[1] * 1000 + a[0]]);
  const chosen = [];
  for (const [x, y] of sorted) {
    if (chosen.length >= count) break;
    if (dist[y * 1000 + x] < minDist) continue;
    if (chosen.some(([cx, cy]) => Math.abs(cx - x) + Math.abs(cy - y) < 6)) continue;
    chosen.push([x, y]);
    taken.add(`${x},${y}`);
  }
  // Top up from anywhere if the far list ran dry.
  if (chosen.length < count) {
    for (const [x, y] of rng.shuffle([...candidates])) {
      if (chosen.length >= count) break;
      if (!taken.has(`${x},${y}`)) { chosen.push([x, y]); taken.add(`${x},${y}`); }
    }
  }
  return chosen;
}

export function startLevel(run, levelIndex) {
  const spec = LEVELS[levelIndex];
  const rng = makeRandom(run.seed + levelIndex * 7919);
  const { cols, rows } = spec;
  const grid = growMaze(cols, rows, rng);
  const start = [1, rows - 2];
  const exit = farthestTile(grid, cols, rows, start[0], start[1]);
  const distArr = distanceField(grid, cols, rows, start[0], start[1]);
  const dist = {};
  for (let y = 0; y < rows; y += 1)
    for (let x = 0; x < cols; x += 1) dist[y * 1000 + x] = distArr[y * cols + x];

  const taken = new Set([`${start[0]},${start[1]}`, `${exit[0]},${exit[1]}`]);
  const ends = deadEnds(grid, cols, rows);
  const floors = floorTiles(grid, cols, rows);

  // Golden seal-keys hide at far dead ends: worth the detour, never on the
  // direct route, so the exit gate stays locked until you have explored.
  const keys = placeFar(rng, ends.length ? ends : floors, taken, dist, 10, spec.keys)
    .map(([x, y]) => ({ x, y, taken: false }));
  const sentrySpawns = placeFar(rng, floors, taken, dist, 14, spec.sentries);
  // Whirlpools sit in dead ends, so a click-path never crosses one by accident.
  const portalTiles = placeFar(rng, ends.length >= spec.portals * 2 ? ends : floors, taken, dist, 8, spec.portals * 2);
  const portals = [];
  for (let i = 0; i + 1 < portalTiles.length; i += 2)
    portals.push({ a: portalTiles[i], b: portalTiles[i + 1], cooldown: 0 });

  // Bronze rotating gates: a wall tile between two corridors plus its
  // pressure plate elsewhere. Stepping on the plate flips the wall open or
  // shut — a shortcut you can also slam behind you on a chasing sentry.
  const gates = [];
  const wallCandidates = [];
  for (let y = 1; y < rows - 1; y += 1) for (let x = 1; x < cols - 1; x += 1) {
    if (grid[y * cols + x] !== TILE.WALL) continue;
    const horiz = isFloor(grid, cols, rows, x - 1, y) && isFloor(grid, cols, rows, x + 1, y);
    const vert = isFloor(grid, cols, rows, x, y - 1) && isFloor(grid, cols, rows, x, y + 1);
    if (horiz !== vert) wallCandidates.push([x, y]);
  }
  for (const [gx, gy] of rng.shuffle(wallCandidates).slice(0, spec.gates)) {
    const plate = placeFar(rng, floors, taken, dist, 5, 1)[0];
    if (plate) gates.push({ x: gx, y: gy, open: false, plate: { x: plate[0], y: plate[1] }, plateCooldown: 0 });
  }

  const scatter = (count, minDist) => placeFar(rng, floors, taken, dist, minDist, count)
    .map(([x, y]) => ({ x, y, taken: false }));
  const scraps = scatter(14 + levelIndex * 4, 3);
  const hourglasses = scatter(2, 8);
  const lamps = scatter(1, 8);
  const talismans = scatter(2, 6);
  const thorns = scatter(spec.thorns, 6);

  const level = {
    spec, grid, cols, rows, start, exit, keys, scraps, hourglasses, lamps, talismans,
    thorns, portals, gates,
    player: {
      x: start[0] + 0.5, y: start[1] + 0.5, vx: 0, vy: 0, facing: 1,
      invuln: 0, dashStamina: 1, sightBonus: 0, walkPhase: 0, moving: false,
    },
    sentries: sentrySpawns.map(([x, y], i) => ({
      x: x + 0.5, y: y + 0.5, home: [x, y], path: null, pathIndex: 0,
      repath: i * 0.37, state: 'patrol', target: null, frozen: 0, wobble: rng.range(0, 6.28),
    })),
    explored: new Uint8Array(cols * rows),
    exploredCount: 0, floorCount: floors.length,
    timeLeft: spec.time, elapsed: 0, steps: 0, lastTile: `${start[0]},${start[1]}`,
    keysHeld: 0, scrapsHeld: 0, talismansHeld: 1,
    compassCooldown: 0, compassPulse: 0, compassTarget: null,
    chalk: new Set(), clickPath: null, clickTarget: null, trail: [[start[0], start[1]]],
    message: '', messageTime: 0, cleared: false, clearBonus: 0,
    freezeTime: 0, hurtFlash: 0, gateFlash: 0,
  };
  run.level = level;
  run.levelIndex = levelIndex;
  revealAround(level, level.player.x, level.player.y, PLAYER.sight);
  return level;
}

export function tileAt(level, x, y) {
  const tx = Math.floor(x); const ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= level.cols || ty >= level.rows) return TILE.WALL;
  return level.grid[ty * level.cols + tx];
}

export function isOpen(level, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= level.cols || ty >= level.rows) return false;
  if (level.grid[ty * level.cols + tx] === TILE.FLOOR) return true;
  return level.gates.some((g) => g.open && g.x === tx && g.y === ty);
}

function revealAround(level, px, py, radius) {
  const r = Math.ceil(radius);
  for (let y = Math.floor(py) - r; y <= Math.floor(py) + r; y += 1)
    for (let x = Math.floor(px) - r; x <= Math.floor(px) + r; x += 1) {
      if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) continue;
      const d = Math.hypot(x + 0.5 - px, y + 0.5 - py);
      if (d <= radius && !level.explored[y * level.cols + x]) {
        level.explored[y * level.cols + x] = 1;
        if (level.grid[y * level.cols + x] === TILE.FLOOR) level.exploredCount += 1;
      }
    }
}

export function exploredPercent(level) {
  return Math.min(100, Math.round((level.exploredCount / level.floorCount) * 100));
}

// Circle-vs-wall movement, axis separated so corners slide instead of stick.
function moveBody(level, body, dx, dy, radius) {
  const tryAxis = (nx, ny) => {
    const corners = [
      [nx - radius, ny - radius], [nx + radius, ny - radius],
      [nx - radius, ny + radius], [nx + radius, ny + radius],
    ];
    return corners.every(([cx, cy]) => isOpen(level, Math.floor(cx), Math.floor(cy)));
  };
  if (tryAxis(body.x + dx, body.y)) body.x += dx;
  if (tryAxis(body.x, body.y + dy)) body.y += dy;
}

function say(level, text) { level.message = text; level.messageTime = 3.2; }

export function setClickTarget(run, tx, ty) {
  const level = run.level;
  if (!isOpen(level, tx, ty)) return false;
  const portalTiles = new Set(level.portals.flatMap((p) => [`${p.a[0]},${p.a[1]}`, `${p.b[0]},${p.b[1]}`]));
  const path = findPath(level.grid, level.cols, level.rows,
    Math.floor(level.player.x), Math.floor(level.player.y), tx, ty, portalTiles)
    ?? findPath(level.grid, level.cols, level.rows,
      Math.floor(level.player.x), Math.floor(level.player.y), tx, ty);
  // findPath only knows static floors; if a gate shortcut is open the
  // static route is still valid, just maybe longer. Good enough.
  if (!path) return false;
  level.clickPath = path.slice(1);
  level.clickTarget = [tx, ty];
  return true;
}

export function useCompass(run) {
  const level = run.level;
  if (level.compassCooldown > 0) return;
  level.compassCooldown = 6;
  level.compassPulse = 2.2;
  const remaining = level.keys.filter((k) => !k.taken);
  const goal = remaining.length
    ? remaining.sort((a, b) => Math.hypot(a.x - level.player.x, a.y - level.player.y)
      - Math.hypot(b.x - level.player.x, b.y - level.player.y))[0]
    : { x: level.exit[0], y: level.exit[1] };
  level.compassTarget = [goal.x + 0.5, goal.y + 0.5];
  run.events.push(EVENT.COMPASS);
  say(level, remaining.length ? 'The compass needle trembles toward a golden seal…' : 'All seals held — the needle points to the cinnabar gate!');
}

export function useTalisman(run) {
  const level = run.level;
  if (level.talismansHeld <= 0 || level.freezeTime > 0) return;
  level.talismansHeld -= 1;
  level.freezeTime = 4;
  for (const s of level.sentries) s.frozen = 4;
  run.events.push(EVENT.FREEZE);
  say(level, 'Freeze talisman! The paperweight sentries stiffen into statues.');
}

export function toggleChalk(run) {
  const level = run.level;
  const key = `${Math.floor(level.player.x)},${Math.floor(level.player.y)}`;
  if (level.chalk.has(key)) level.chalk.delete(key); else level.chalk.add(key);
  run.events.push(EVENT.CHALK);
}

function hurt(run, source) {
  const level = run.level;
  if (level.player.invuln > 0 || level.cleared) return;
  run.hearts -= 1;
  level.player.invuln = 1.6;
  level.hurtFlash = 0.5;
  run.events.push(EVENT.HURT);
  if (run.hearts <= 0) {
    run.finished = true; run.won = false;
    say(level, 'The scroll rolls shut…');
  } else if (source === 'sentry') {
    say(level, 'A paperweight sentry stamps you flat! Hearts left: ' + run.hearts);
    for (const s of level.sentries) s.frozen = Math.max(s.frozen, 2.2);
    // Knocked back along your own trail — a wrong turn costs the walk back.
    const back = level.trail[Math.max(0, level.trail.length - 9)] ?? level.start;
    level.player.x = back[0] + 0.5;
    level.player.y = back[1] + 0.5;
    level.clickPath = null;
  } else {
    say(level, 'Thorn cracks tear the paper! Hearts left: ' + run.hearts);
  }
}

function collect(run, list, kind, onTake) {
  const level = run.level;
  for (const item of list) {
    if (item.taken) continue;
    if (Math.hypot(item.x + 0.5 - level.player.x, item.y + 0.5 - level.player.y) < 0.55) {
      item.taken = true;
      onTake(item);
      run.events.push(kind);
    }
  }
}

function stepSentries(run, dt) {
  const level = run.level;
  const p = level.player;
  for (const s of level.sentries) {
    if (s.frozen > 0) { s.frozen -= dt; continue; }
    s.repath -= dt;
    const distToPlayer = Math.hypot(p.x - s.x, p.y - s.y);
    // Sentries only chase what they can actually see down a corridor.
    let sees = distToPlayer < SENTRY.sight;
    if (sees) {
      const steps = Math.ceil(distToPlayer * 4);
      for (let i = 1; i < steps; i += 1) {
        const lx = s.x + (p.x - s.x) * (i / steps);
        const ly = s.y + (p.y - s.y) * (i / steps);
        if (!isOpen(level, Math.floor(lx), Math.floor(ly))) { sees = false; break; }
      }
    }
    s.state = sees ? 'chase' : 'patrol';
    if (s.repath <= 0 || !s.path || s.pathIndex >= (s.path?.length ?? 0)) {
      s.repath = sees ? 0.45 : 1.6;
      let tx; let ty;
      if (sees) { tx = Math.floor(p.x); ty = Math.floor(p.y); }
      else {
        // Patrol between far floor tiles near home.
        const floors = floorTiles(level.grid, level.cols, level.rows)
          .filter(([x, y]) => Math.abs(x - s.home[0]) + Math.abs(y - s.home[1]) < 12);
        const pickTile = floors[Math.floor(Math.abs(Math.sin(s.wobble + level.elapsed * 0.7)) * floors.length) % floors.length];
        [tx, ty] = pickTile;
      }
      s.path = findPath(level.grid, level.cols, level.rows, Math.floor(s.x), Math.floor(s.y), tx, ty);
      s.pathIndex = s.path && s.path.length > 1 ? 1 : 0;
    }
    if (s.path && s.pathIndex < s.path.length) {
      const [tx, ty] = s.path[s.pathIndex];
      const gx = tx + 0.5; const gy = ty + 0.5;
      const dx = gx - s.x; const dy = gy - s.y;
      const d = Math.hypot(dx, dy);
      const speed = sees ? SENTRY.chaseSpeed : SENTRY.speed;
      if (d < 0.08) s.pathIndex += 1;
      else moveBody(level, s, (dx / d) * speed * dt, (dy / d) * speed * dt, SENTRY.radius);
    }
    if (distToPlayer < 0.62) hurt(run, 'sentry');
  }
}

// input: {x, y, dash} with x/y in -1..1. Returns nothing; events queue on run.
export function stepWorld(run, input, dt) {
  const level = run.level;
  if (!level || level.cleared || run.finished) return;
  level.elapsed += dt;
  run.totalTime += dt;
  level.timeLeft -= dt;
  if (level.timeLeft <= 0) {
    level.timeLeft = 0;
    run.events.push(EVENT.TIMEOUT);
    run.hearts -= 1;
    if (run.hearts <= 0) { run.finished = true; run.won = false; return; }
    say(level, 'Time ran out — the scroll rewinds. Hearts left: ' + run.hearts);
    level.timeLeft = level.spec.time * 0.6;
    level.player.x = level.start[0] + 0.5;
    level.player.y = level.start[1] + 0.5;
    level.clickPath = null;
  }
  const p = level.player;
  p.invuln = Math.max(0, p.invuln - dt);
  level.hurtFlash = Math.max(0, level.hurtFlash - dt);
  level.gateFlash = Math.max(0, level.gateFlash - dt);
  level.messageTime = Math.max(0, level.messageTime - dt);
  level.compassCooldown = Math.max(0, level.compassCooldown - dt);
  level.compassPulse = Math.max(0, level.compassPulse - dt);
  level.freezeTime = Math.max(0, level.freezeTime - dt);
  for (const portal of level.portals) portal.cooldown = Math.max(0, portal.cooldown - dt);
  for (const gate of level.gates) gate.plateCooldown = Math.max(0, gate.plateCooldown - dt);

  // Movement: keyboard vector wins; otherwise follow the click path.
  let mx = input.x; let my = input.y;
  if (mx !== 0 || my !== 0) level.clickPath = null;
  else if (level.clickPath && level.clickPath.length) {
    const [tx, ty] = level.clickPath[0];
    const dx = tx + 0.5 - p.x; const dy = ty + 0.5 - p.y;
    if (Math.hypot(dx, dy) < 0.12) level.clickPath.shift();
    else { mx = dx; my = dy; }
    if (!level.clickPath.length) level.clickTarget = null;
  }
  const mag = Math.hypot(mx, my);
  p.moving = mag > 0.01;
  const onThorns = level.thorns.some((t) => !t.taken
    && Math.floor(p.x) === t.x && Math.floor(p.y) === t.y);
  let speed = PLAYER.speed * (onThorns ? 0.45 : 1);
  if (input.dash && p.moving && p.dashStamina > 0.05) {
    speed = PLAYER.dashSpeed;
    p.dashStamina = Math.max(0, p.dashStamina - dt * 0.55);
  } else {
    p.dashStamina = Math.min(1, p.dashStamina + dt * 0.3);
  }
  if (p.moving) {
    const nx = mx / mag; const ny = my / mag;
    if (nx !== 0) p.facing = nx > 0 ? 1 : -1;
    p.walkPhase += dt * speed * 2.4;
    moveBody(level, p, nx * speed * dt, ny * speed * dt, PLAYER.radius);
  }
  const tileKey = `${Math.floor(p.x)},${Math.floor(p.y)}`;
  if (tileKey !== level.lastTile) {
    level.lastTile = tileKey;
    level.steps += 1;
    run.totalSteps += 1;
    level.trail.push([Math.floor(p.x), Math.floor(p.y)]);
    if (level.trail.length > 40) level.trail.shift();
  }
  revealAround(level, p.x, p.y, PLAYER.sight + p.sightBonus);

  // Pickups.
  collect(run, level.scraps, EVENT.SCRAP, () => {
    level.scrapsHeld += 1; run.scrapsTotal += 1; run.score += SCORE.scrap;
  });
  collect(run, level.keys, EVENT.KEY, () => {
    level.keysHeld += 1; run.keysTotal += 1; run.score += SCORE.key;
    say(level, level.keysHeld >= level.spec.keys
      ? 'Every golden seal held — the cinnabar gate is open!'
      : `Golden seal ${level.keysHeld} of ${level.spec.keys} — the gate still sleeps.`);
  });
  collect(run, level.hourglasses, EVENT.HOURGLASS, () => {
    level.timeLeft += 20; run.score += SCORE.hourglass;
    say(level, 'Hourglass: +20 seconds of ink-time.');
  });
  collect(run, level.lamps, EVENT.LAMP, () => {
    p.sightBonus += 1.3;
    say(level, 'Ink-lamp lit: your map fills faster and farther.');
  });
  collect(run, level.talismans, EVENT.TALISMAN, () => {
    level.talismansHeld += 1;
    say(level, 'Freeze talisman tucked into your sleeve (F to use).');
  });
  // Thorn cracks snag once: they tear away ink-time, not a heart.
  for (const thorn of level.thorns) {
    if (!thorn.taken && Math.floor(p.x) === thorn.x && Math.floor(p.y) === thorn.y) {
      thorn.taken = true;
      level.timeLeft = Math.max(1, level.timeLeft - 6);
      level.hurtFlash = 0.35;
      run.events.push(EVENT.HURT);
      say(level, 'Thorn cracks snag your robe: -6 seconds of ink-time.');
    }
  }
  // Bronze plates flip their rotating gate.
  for (const gate of level.gates) {
    if (gate.plateCooldown <= 0 && Math.floor(p.x) === gate.plate.x && Math.floor(p.y) === gate.plate.y) {
      // Never close a gate on top of the scribe or a sentry.
      const occupied = (Math.floor(p.x) === gate.x && Math.floor(p.y) === gate.y)
        || level.sentries.some((s) => Math.floor(s.x) === gate.x && Math.floor(s.y) === gate.y);
      if (!occupied) {
        gate.open = !gate.open;
        gate.plateCooldown = 1.2;
        level.gateFlash = 0.6;
        run.events.push(EVENT.GATE);
        say(level, gate.open ? 'Clunk — a bronze gate rotates open somewhere…' : 'Clunk — a bronze gate rotates shut.');
        revealAround(level, gate.x + 0.5, gate.y + 0.5, 1.6);
      }
    }
  }
  // Portal pairs (ink whirlpools).
  for (const portal of level.portals) {
    if (portal.cooldown > 0) continue;
    for (const [from, to] of [[portal.a, portal.b], [portal.b, portal.a]]) {
      if (Math.floor(p.x) === from[0] && Math.floor(p.y) === from[1]) {
        p.x = to[0] + 0.5; p.y = to[1] + 0.5;
        portal.cooldown = 1.5;
        level.clickPath = null;
        run.events.push(EVENT.PORTAL);
        say(level, 'The ink whirlpool spits you out across the scroll.');
        revealAround(level, p.x, p.y, PLAYER.sight + p.sightBonus);
      }
    }
  }

  stepSentries(run, dt);

  // The cinnabar gate.
  if (Math.floor(p.x) === level.exit[0] && Math.floor(p.y) === level.exit[1]) {
    if (level.keysHeld >= level.spec.keys) {
      level.cleared = true;
      level.clearBonus = SCORE.levelClear + Math.round(level.timeLeft) * SCORE.timeBonus
        + exploredPercent(level) * 2;
      run.score += level.clearBonus;
      run.hearts = Math.min(3, run.hearts + 1);
      run.events.push(EVENT.CLEAR);
      if (run.levelIndex >= LEVELS.length - 1) { run.finished = true; run.won = true; }
    } else if (level.messageTime <= 0) {
      run.events.push(EVENT.LOCKED);
      say(level, `The cinnabar gate is sealed: ${level.spec.keys - level.keysHeld} golden seal(s) still hidden.`);
    }
  }
}

export function starRating(level) {
  const pct = exploredPercent(level);
  if (level.timeLeft > level.spec.time * 0.35 && pct >= 55) return 3;
  if (level.timeLeft > level.spec.time * 0.15 || pct >= 40) return 2;
  return 1;
}
