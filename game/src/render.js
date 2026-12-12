// Rendering Inkscroll Labyrinth: parchment corridors, brush-ink walls that
// pale where the scroll is still unexplored, a cinnabar seal gate, bronze
// paperweight sentries, and the side panel whose map fills as you walk.
import { VIEW, HUD_H, MAZE_BOX, PANEL, TILE, LEVELS } from './config.js';
import { makeRandom } from './random.js';
import { exploredPercent, starRating } from './world.js';

export const SCREEN = { TITLE: 'title', PLAY: 'play', PAUSE: 'pause', CLEAR: 'clear', OVER: 'over', WIN: 'win' };
const hash = makeRandom(99).tileHash;

export function mazeGeometry(level) {
  const cell = Math.min(MAZE_BOX.w / level.cols, MAZE_BOX.h / level.rows);
  const w = cell * level.cols;
  const h = cell * level.rows;
  return { cell, x: MAZE_BOX.x + (MAZE_BOX.w - w) / 2, y: MAZE_BOX.y + (MAZE_BOX.h - h) / 2, w, h };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600', font = 'Georgia, "Times New Roman", serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawPaper(ctx, palette, t) {
  const grad = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
  grad.addColorStop(0, palette.sky);
  grad.addColorStop(1, palette.pathDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Fibre speckles across the sheet.
  ctx.fillStyle = 'rgba(90,70,40,0.10)';
  for (let i = 0; i < 260; i += 1) {
    const x = hash(i, 7, 1) * VIEW.width;
    const y = hash(i, 13, 2) * VIEW.height;
    ctx.fillRect(x, y, 2.2, 1.1);
  }
  void t;
}

function drawMaze(ctx, run, t) {
  const level = run.level;
  const pal = level.spec.palette;
  const g = mazeGeometry(level);
  const { cell } = g;
  // Scroll border with roller ends.
  ctx.fillStyle = pal.wall;
  rr(ctx, g.x - 10, g.y - 10, g.w + 20, g.h + 20, 10); ctx.fill();
  ctx.fillStyle = pal.accent;
  for (const rx of [g.x - 16, g.x + g.w + 6]) {
    rr(ctx, rx, g.y - 14, 10, g.h + 28, 5); ctx.fill();
  }
  ctx.fillStyle = pal.path;
  ctx.fillRect(g.x, g.y, g.w, g.h);

  for (let y = 0; y < level.rows; y += 1) {
    for (let x = 0; x < level.cols; x += 1) {
      const px = g.x + x * cell;
      const py = g.y + y * cell;
      const explored = level.explored[y * level.cols + x] === 1;
      const isWall = level.grid[y * level.cols + x] === TILE.WALL;
      const gate = level.gates.find((gt) => gt.x === x && gt.y === y);
      if (isWall && !(gate && gate.open)) {
        // Ink wall: near-black where mapped, pale wash where still unknown,
        // so the maze reads at a glance but exploration visibly fills it in.
        ctx.fillStyle = explored ? pal.wall : pal.wash;
        ctx.globalAlpha = explored ? 1 : 0.66;
        const inset = cell * 0.015;
        rr(ctx, px + inset, py + inset, cell - inset * 2, cell - inset * 2, cell * 0.10);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (explored) {
          ctx.fillStyle = pal.wallTop;
          rr(ctx, px + inset, py + inset, cell - inset * 2, cell * 0.20, cell * 0.09);
          ctx.fill();
          // Brush flecks and the odd gold-leaf speck in the ink.
          const h1 = hash(x, y, 3);
          if (h1 > 0.55) {
            ctx.fillStyle = h1 > 0.92 ? pal.accent : 'rgba(255,244,214,0.20)';
            ctx.beginPath();
            ctx.arc(px + cell * (0.25 + h1 * 0.5), py + cell * (0.3 + hash(x, y, 4) * 0.45), cell * 0.055, 0, 6.29);
            ctx.fill();
          }
        }
        if (gate && !gate.open) drawGateBlock(ctx, px, py, cell, pal, false);
      } else {
        ctx.fillStyle = explored ? pal.explored : pal.pathDark;
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        if (explored && hash(x, y, 5) > 0.6) {
          ctx.fillStyle = 'rgba(120,95,55,0.13)';
          ctx.beginPath();
          ctx.arc(px + cell * hash(x, y, 6), py + cell * hash(x, y, 7), cell * 0.09, 0, 6.29);
          ctx.fill();
        }
        if (gate && gate.open) drawGateBlock(ctx, px, py, cell, pal, true);
      }
    }
  }
  // Chalk breadcrumbs the scribe left behind.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const key of level.chalk) {
    const [x, y] = key.split(',').map(Number);
    const px = g.x + (x + 0.5) * cell;
    const py = g.y + (y + 0.5) * cell;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(0.7);
    ctx.fillRect(-cell * 0.16, -cell * 0.045, cell * 0.32, cell * 0.09);
    ctx.rotate(-1.4);
    ctx.fillRect(-cell * 0.16, -cell * 0.045, cell * 0.32, cell * 0.09);
    ctx.restore();
  }
  return g;
}

function drawGateBlock(ctx, px, py, cell, pal, open) {
  ctx.strokeStyle = pal.bronze;
  ctx.lineWidth = Math.max(2, cell * 0.09);
  ctx.strokeRect(px + cell * 0.14, py + cell * 0.14, cell * 0.72, cell * 0.72);
  ctx.fillStyle = pal.bronze;
  ctx.beginPath();
  ctx.arc(px + cell / 2, py + cell / 2, cell * (open ? 0.10 : 0.17), 0, 6.29);
  ctx.fill();
  if (!open) {
    ctx.strokeStyle = '#e8d9ae';
    ctx.lineWidth = Math.max(1.4, cell * 0.05);
    ctx.beginPath();
    ctx.moveTo(px + cell * 0.32, py + cell * 0.5);
    ctx.lineTo(px + cell * 0.68, py + cell * 0.5);
    ctx.stroke();
  }
}

function drawItems(ctx, run, g, t) {
  const level = run.level;
  const pal = level.spec.palette;
  const { cell } = g;
  const centre = (item) => [g.x + (item.x + 0.5) * cell, g.y + (item.y + 0.5) * cell];
  const seen = (item) => level.explored[item.y * level.cols + item.x] === 1;

  for (const gate of level.gates) {
    const [px, py] = centre(gate.plate);
    ctx.fillStyle = pal.bronze;
    ctx.beginPath(); ctx.arc(px, py, cell * 0.34, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#e8d9ae'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, cell * 0.22, 0, 6.29); ctx.stroke();
    text(ctx, '銅', px, py + 1, cell * 0.34, '#f4ecd8', 'center', '700');
  }
  for (const portal of level.portals) {
    for (const tile of [portal.a, portal.b]) {
      const px = g.x + (tile[0] + 0.5) * cell;
      const py = g.y + (tile[1] + 0.5) * cell;
      for (let ring = 3; ring >= 1; ring -= 1) {
        ctx.strokeStyle = ring % 2 ? pal.bronze : pal.ink;
        ctx.globalAlpha = 0.55 + ring * 0.14;
        ctx.lineWidth = Math.max(1.6, cell * 0.07);
        ctx.beginPath();
        ctx.arc(px, py, cell * 0.13 * ring, t * (1.6 + ring * 0.4), t * (1.6 + ring * 0.4) + 4.4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  for (const thorn of level.thorns) {
    if (thorn.taken || !seen(thorn)) continue;
    const [px, py] = centre(thorn);
    ctx.strokeStyle = '#5c3a1e';
    ctx.lineWidth = Math.max(1.6, cell * 0.06);
    for (let i = 0; i < 5; i += 1) {
      const a = hash(thorn.x, thorn.y, i) * 6.28;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * cell * 0.36, py + Math.sin(a) * cell * 0.36);
      ctx.stroke();
    }
    ctx.fillStyle = pal.seal;
    ctx.beginPath(); ctx.arc(px, py, cell * 0.07, 0, 6.29); ctx.fill();
  }
  for (const scrap of level.scraps) {
    if (scrap.taken || !seen(scrap)) continue;
    const [px, py] = centre(scrap);
    const bob = Math.sin(t * 3 + scrap.x) * cell * 0.04;
    ctx.save();
    ctx.translate(px, py + bob);
    ctx.rotate(hash(scrap.x, scrap.y, 8) - 0.5);
    ctx.fillStyle = '#fff8e6';
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 1.4;
    rr(ctx, -cell * 0.20, -cell * 0.26, cell * 0.40, cell * 0.52, 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(35,31,29,0.55)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-cell * 0.12, -cell * 0.12 + i * cell * 0.12);
      ctx.lineTo(cell * 0.12, -cell * 0.12 + i * cell * 0.12);
      ctx.stroke();
    }
    ctx.restore();
  }
  const badge = (item, draw) => {
    if (item.taken || !seen(item)) return;
    const [px, py] = centre(item);
    const pulse = 1 + Math.sin(t * 4 + item.x * 2) * 0.07;
    ctx.fillStyle = 'rgba(255,248,230,0.92)';
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, cell * 0.40 * pulse, 0, 6.29); ctx.fill(); ctx.stroke();
    draw(px, py);
  };
  for (const key of level.keys) badge(key, (px, py) => {
    ctx.strokeStyle = pal.accent; ctx.lineWidth = Math.max(2.4, cell * 0.10);
    ctx.beginPath(); ctx.arc(px - cell * 0.10, py - cell * 0.08, cell * 0.16, 0, 6.29); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + cell * 0.02, py + cell * 0.02);
    ctx.lineTo(px + cell * 0.24, py + cell * 0.24);
    ctx.moveTo(px + cell * 0.14, py + cell * 0.14);
    ctx.lineTo(px + cell * 0.24, py + cell * 0.06);
    ctx.stroke();
    text(ctx, '印', px - cell * 0.10, py - cell * 0.07, cell * 0.20, pal.seal, 'center', '700');
  });
  for (const hg of level.hourglasses) badge(hg, (px, py) => {
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(px - cell * 0.16, py - cell * 0.24); ctx.lineTo(px + cell * 0.16, py - cell * 0.24);
    ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - cell * 0.16, py + cell * 0.24); ctx.lineTo(px + cell * 0.16, py + cell * 0.24);
    ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
  });
  for (const lamp of level.lamps) badge(lamp, (px, py) => {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(px, py, cell * 0.20, 0, 6.29); ctx.fill();
    ctx.strokeStyle = pal.ink; ctx.lineWidth = 1.6;
    ctx.strokeRect(px - cell * 0.20, py - cell * 0.26, cell * 0.40, cell * 0.52);
  });
  for (const tal of level.talismans) badge(tal, (px, py) => {
    ctx.fillStyle = '#f6e7b8';
    ctx.strokeStyle = pal.seal; ctx.lineWidth = 1.6;
    rr(ctx, px - cell * 0.15, py - cell * 0.28, cell * 0.30, cell * 0.56, 2); ctx.fill(); ctx.stroke();
    text(ctx, '定', px, py + 1, cell * 0.30, pal.seal, 'center', '700');
  });

  // The cinnabar gate: always marked, glowing harder once every seal is held.
  const [ex, ey] = level.exit;
  const px = g.x + (ex + 0.5) * cell;
  const py = g.y + (ey + 0.5) * cell;
  const unlocked = level.keysHeld >= level.spec.keys;
  const glow = ctx.createRadialGradient(px, py, 2, px, py, cell * (unlocked ? 2.4 : 1.5));
  glow.addColorStop(0, unlocked ? 'rgba(200,46,37,0.55)' : 'rgba(200,46,37,0.30)');
  glow.addColorStop(1, 'rgba(200,46,37,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(px - cell * 2.4, py - cell * 2.4, cell * 4.8, cell * 4.8);
  ctx.fillStyle = pal.seal;
  rr(ctx, px - cell * 0.42, py - cell * 0.46, cell * 0.84, cell * 0.92, cell * 0.10); ctx.fill();
  ctx.strokeStyle = '#f4ecd8'; ctx.lineWidth = Math.max(1.8, cell * 0.06);
  rr(ctx, px - cell * 0.32, py - cell * 0.36, cell * 0.64, cell * 0.72, cell * 0.08); ctx.stroke();
  text(ctx, '出', px, py - cell * 0.08, cell * 0.46, '#fff8e6', 'center', '700');
  const label = unlocked ? 'GATE OPEN' : `${level.keysHeld}/${level.spec.keys} SEALS`;
  ctx.font = '700 11px Verdana, sans-serif';
  const labelW = ctx.measureText(label).width + 14;
  ctx.fillStyle = pal.ink;
  rr(ctx, px - labelW / 2, py + cell * 0.52, labelW, 19, 9); ctx.fill();
  text(ctx, label, px, py + cell * 0.52 + 10, 11, '#ffe9c9', 'center', '700', 'Verdana, sans-serif');
  // Entrance marker.
  const sx = g.x + (level.start[0] + 0.5) * cell;
  const sy = g.y + (level.start[1] + 0.5) * cell;
  ctx.strokeStyle = pal.bronze; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx, sy, cell * 0.34, 0, 6.29); ctx.stroke();
  text(ctx, '入', sx, sy + 1, cell * 0.34, pal.bronze, 'center', '700');

  // Click-to-walk marker and route dots.
  if (level.clickTarget) {
    const [tx, ty] = level.clickTarget;
    const mx = g.x + (tx + 0.5) * cell;
    const my = g.y + (ty + 0.5) * cell;
    ctx.strokeStyle = pal.seal; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(mx, my, cell * (0.30 + Math.sin(t * 6) * 0.05), 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(200,46,37,0.65)';
    for (const [cx, cy] of level.clickPath ?? []) {
      ctx.beginPath();
      ctx.arc(g.x + (cx + 0.5) * cell, g.y + (cy + 0.5) * cell, Math.max(2, cell * 0.07), 0, 6.29);
      ctx.fill();
    }
  }
}

function drawScribe(ctx, run, g, t) {
  const level = run.level;
  const pal = level.spec.palette;
  const p = level.player;
  const { cell } = g;
  const px = g.x + p.x * cell;
  const py = g.y + p.y * cell;
  // Lantern glow that paints the map in.
  const sight = (3.4 + p.sightBonus) * cell;
  const glow = ctx.createRadialGradient(px, py, cell * 0.4, px, py, sight);
  glow.addColorStop(0, 'rgba(255,214,120,0.30)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(px - sight, py - sight, sight * 2, sight * 2);

  if (p.invuln > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.save(); ctx.translate(px, py); ctx.scale(1.28, 1.28); ctx.translate(-px, -py);
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * cell * 0.07 : Math.sin(t * 2.2) * cell * 0.02;
  // Robe.
  ctx.fillStyle = pal.bronze;
  ctx.beginPath();
  ctx.moveTo(px - cell * 0.30, py + cell * 0.42);
  ctx.quadraticCurveTo(px, py - cell * 0.30 - bob, px + cell * 0.30, py + cell * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ecd8';
  ctx.beginPath();
  ctx.moveTo(px - cell * 0.13, py + cell * 0.40);
  ctx.lineTo(px, py - cell * 0.08 - bob);
  ctx.lineTo(px + cell * 0.13, py + cell * 0.40);
  ctx.closePath(); ctx.fill();
  // Head and scholar's cap.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(px, py - cell * 0.26 - bob, cell * 0.20, 0, 6.29); ctx.fill();
  ctx.fillStyle = pal.ink;
  ctx.beginPath(); ctx.arc(px, py - cell * 0.34 - bob, cell * 0.21, Math.PI, 6.29); ctx.fill();
  rr(ctx, px - cell * 0.30, py - cell * 0.40 - bob, cell * 0.60, cell * 0.10, cell * 0.05); ctx.fill();
  ctx.fillStyle = pal.ink;
  ctx.beginPath();
  ctx.arc(px + p.facing * cell * 0.07 - cell * 0.06, py - cell * 0.24 - bob, cell * 0.028, 0, 6.29);
  ctx.arc(px + p.facing * cell * 0.07 + cell * 0.06, py - cell * 0.24 - bob, cell * 0.028, 0, 6.29);
  ctx.fill();
  // Brush in hand, lantern swinging ahead.
  const lx = px + p.facing * cell * 0.42;
  const ly = py + cell * 0.05 + Math.sin(t * 3.1) * cell * 0.05;
  ctx.strokeStyle = pal.ink; ctx.lineWidth = Math.max(1.6, cell * 0.05);
  ctx.beginPath(); ctx.moveTo(px + p.facing * cell * 0.18, py); ctx.lineTo(lx, ly - cell * 0.14); ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  rr(ctx, lx - cell * 0.11, ly - cell * 0.14, cell * 0.22, cell * 0.30, cell * 0.06); ctx.fill();
  ctx.strokeStyle = pal.seal; ctx.lineWidth = 1.6;
  rr(ctx, lx - cell * 0.11, ly - cell * 0.14, cell * 0.22, cell * 0.30, cell * 0.06); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Compass pulse: a gold needle swinging toward the next seal or the gate.
  if (level.compassPulse > 0 && level.compassTarget) {
    const tx = g.x + level.compassTarget[0] * cell;
    const ty = g.y + level.compassTarget[1] * cell;
    const angle = Math.atan2(ty - py, tx - px);
    ctx.save();
    ctx.translate(px, py - cell * 0.85);
    ctx.rotate(angle);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(cell * 0.42, 0); ctx.lineTo(-cell * 0.18, -cell * 0.13); ctx.lineTo(-cell * 0.18, cell * 0.13);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(201,138,30,0.55)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawSentries(ctx, run, g, t) {
  const level = run.level;
  const pal = level.spec.palette;
  const { cell } = g;
  for (const s of level.sentries) {
    const px = g.x + s.x * cell;
    const py = g.y + s.y * cell;
    const squash = 1 + Math.sin(t * 5 + s.wobble) * 0.05;
    // Bronze paperweight beast: squat body, horn ears, stamp-red eyes.
    ctx.fillStyle = 'rgba(35,31,29,0.25)';
    ctx.beginPath(); ctx.ellipse(px, py + cell * 0.38, cell * 0.36, cell * 0.12, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = s.frozen > 0 ? '#7fa8b0' : '#1f4a4c';
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + s.wobble;
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * cell * 0.38, py + Math.sin(a) * cell * 0.34 * squash, cell * 0.13, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = s.frozen > 0 ? '#9fc4c9' : pal.bronze;
    rr(ctx, px - cell * 0.36, py - cell * 0.30 * squash, cell * 0.72, cell * 0.68 * squash, cell * 0.18);
    ctx.fill();
    ctx.fillStyle = s.frozen > 0 ? '#cfe6ea' : '#3d858a';
    rr(ctx, px - cell * 0.36, py - cell * 0.30 * squash, cell * 0.72, cell * 0.24, cell * 0.12);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(px + side * cell * 0.30, py - cell * 0.30 * squash);
      ctx.lineTo(px + side * cell * 0.44, py - cell * 0.52 * squash);
      ctx.lineTo(px + side * cell * 0.16, py - cell * 0.34 * squash);
      ctx.closePath(); ctx.fill();
    }
    const eyeColor = s.frozen > 0 ? '#5c7a80' : (s.state === 'chase' ? '#ff3b2f' : '#f4ecd8');
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fff8e6';
      ctx.beginPath(); ctx.arc(px + side * cell * 0.15, py - cell * 0.05, cell * 0.10, 0, 6.29); ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath(); ctx.arc(px + side * cell * 0.15, py - cell * 0.05, cell * 0.05, 0, 6.29); ctx.fill();
    }
    // Stamp mouth.
    ctx.fillStyle = pal.seal;
    rr(ctx, px - cell * 0.16, py + cell * 0.14, cell * 0.32, cell * 0.16, 3); ctx.fill();
    text(ctx, '鎮', px, py + cell * 0.22, cell * 0.15, '#fff8e6', 'center', '700');
    if (s.state === 'chase' && s.frozen <= 0) {
      text(ctx, '!', px, py - cell * 0.68, cell * 0.42, pal.seal, 'center', '900', 'Verdana, sans-serif');
    }
    if (s.frozen > 0) {
      ctx.strokeStyle = 'rgba(159,196,201,0.9)'; ctx.lineWidth = 2;
      rr(ctx, px - cell * 0.42, py - cell * 0.58, cell * 0.84, cell * 1.02, cell * 0.14); ctx.stroke();
    }
  }
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawHud(ctx, run, muted) {
  const level = run.level;
  const pal = level.spec.palette;
  ctx.fillStyle = pal.ink;
  ctx.fillRect(0, 0, VIEW.width, HUD_H);
  ctx.fillStyle = pal.seal;
  ctx.fillRect(0, HUD_H - 3, VIEW.width, 3);
  text(ctx, '墨卷迷踪 INKSCROLL', 18, HUD_H / 2, 21, '#f4ecd8', 'left', '700');
  const items = [
    [`SCROLL ${run.levelIndex + 1}/5`, '#f4ecd8'],
    [`⏳ ${formatTime(level.timeLeft)}`, level.timeLeft < 30 ? '#ff8a7a' : '#f2c14e'],
    [`👣 ${level.steps} steps`, '#f4ecd8'],
    [`🗺 ${exploredPercent(level)}% mapped`, '#a8d8c8'],
    [`印 ${level.keysHeld}/${level.spec.keys} seals`, '#f2c14e'],
    [`📜 ${level.scrapsHeld} scraps`, '#f4ecd8'],
    [`定 ×${level.talismansHeld}`, '#f6e7b8'],
    [`♥`.repeat(Math.max(0, run.hearts)) + `♡`.repeat(Math.max(0, 3 - run.hearts)), '#ff8a7a'],
    [`SCORE ${run.score.toLocaleString('en-US')}`, '#ffe9c9'],
  ];
  let x = 272;
  for (const [str, color] of items) {
    text(ctx, str, x, HUD_H / 2, 15.5, color, 'left', '700', 'Verdana, sans-serif');
    x += ctx.measureText(str).width + 17;
  }
  text(ctx, muted ? 'M♪̸' : 'M♪', VIEW.width - 14, HUD_H / 2, 14, 'rgba(244,236,216,0.75)', 'right', '600', 'Verdana, sans-serif');
}

function drawPanel(ctx, run, t) {
  const level = run.level;
  const pal = level.spec.palette;
  ctx.fillStyle = 'rgba(255,248,230,0.92)';
  ctx.strokeStyle = pal.wall; ctx.lineWidth = 2.4;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12); ctx.fill(); ctx.stroke();
  text(ctx, level.spec.name, PANEL.x + PANEL.w / 2, PANEL.y + 26, 19, pal.ink, 'center', '700');
  text(ctx, '— the map fills as you walk —', PANEL.x + PANEL.w / 2, PANEL.y + 50, 13.5, pal.wash, 'center', '600');

  // Minimap: only explored tiles are inked in.
  const mapW = PANEL.w - 36;
  const cell = Math.min(mapW / level.cols, 300 / level.rows);
  const mapX = PANEL.x + (PANEL.w - cell * level.cols) / 2;
  const mapY = PANEL.y + 66;
  ctx.fillStyle = '#e7dcc0';
  rr(ctx, mapX - 6, mapY - 6, cell * level.cols + 12, cell * level.rows + 12, 8); ctx.fill();
  for (let y = 0; y < level.rows; y += 1) {
    for (let x = 0; x < level.cols; x += 1) {
      if (!level.explored[y * level.cols + x]) continue;
      ctx.fillStyle = level.grid[y * level.cols + x] === TILE.WALL ? pal.wall : '#fff8e6';
      ctx.fillRect(mapX + x * cell, mapY + y * cell, cell + 0.4, cell + 0.4);
    }
  }
  const dot = (tx, ty, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(mapX + (tx + 0.5) * cell, mapY + (ty + 0.5) * cell, r, 0, 6.29); ctx.fill();
  };
  dot(level.exit[0], level.exit[1], pal.seal, Math.max(3.4, cell * 0.55));
  for (const key of level.keys) if (!key.taken && level.explored[key.y * level.cols + key.x]) dot(key.x, key.y, pal.accent, Math.max(2.6, cell * 0.42));
  for (const s of level.sentries) if (level.explored[Math.floor(s.y) * level.cols + Math.floor(s.x)]) dot(Math.floor(s.x), Math.floor(s.y), pal.bronze, Math.max(2.6, cell * 0.42));
  dot(Math.floor(level.player.x), Math.floor(level.player.y), '#1f7a4d', Math.max(3.6, cell * 0.6));
  ctx.strokeStyle = '#fff8e6'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(mapX + level.player.x * cell, mapY + level.player.y * cell, Math.max(5, cell * 0.85) + Math.sin(t * 4) * 1.2, 0, 6.29);
  ctx.stroke();

  let y = mapY + cell * level.rows + 34;
  const line = (str, color = pal.ink, size = 15.5, weight = '600') => {
    text(ctx, str, PANEL.x + 20, y, size, color, 'left', weight, 'Verdana, sans-serif');
    y += size + 11;
  };
  line(`印 Golden seals   ${level.keysHeld} / ${level.spec.keys}`, pal.accent, 16, '700');
  line(`出 Cinnabar gate   ${level.keysHeld >= level.spec.keys ? 'OPEN — run!' : 'sealed'}`,
    level.keysHeld >= level.spec.keys ? pal.seal : pal.ink, 16, '700');
  // Dash stamina + compass cooldown bars.
  const bar = (label, frac, color) => {
    text(ctx, label, PANEL.x + 20, y, 13, pal.wash, 'left', '700', 'Verdana, sans-serif');
    ctx.fillStyle = 'rgba(35,31,29,0.15)';
    rr(ctx, PANEL.x + 118, y - 6, PANEL.w - 140, 12, 6); ctx.fill();
    ctx.fillStyle = color;
    if (frac > 0.01) { rr(ctx, PANEL.x + 118, y - 6, (PANEL.w - 140) * Math.min(1, frac), 12, 6); ctx.fill(); }
    y += 24;
  };
  line(level.keysHeld >= level.spec.keys
    ? 'Objective: reach the cinnabar gate 出!'
    : `Objective: find seal ${level.keysHeld + 1} of ${level.spec.keys} 印`,
    pal.seal, 15, '700');
  y += 6;
  bar('DASH ⇧', level.player.dashStamina, pal.bronze);
  bar('COMPASS ␣', 1 - level.compassCooldown / 6, pal.accent);
  y += 4;
  ctx.strokeStyle = 'rgba(35,31,29,0.25)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(PANEL.x + 20, y); ctx.lineTo(PANEL.x + PANEL.w - 20, y); ctx.stroke();
  y += 22;
  line('WASD walk · click to pathfind', pal.ink, 13.5);
  line('Shift dash · Space compass', pal.ink, 13.5);
  line('F freeze talisman · C chalk mark', pal.ink, 13.5);
  line('銅 plate flips a bronze gate wall', pal.bronze, 13.5, '700');
  line('印 seal   出 gate   ⏳ +20s   定 freeze', pal.ink, 13.5);
  line('Avoid the 鎮 paperweight sentries!', pal.seal, 14, '700');

  if (level.messageTime > 0 && level.message) {
    const my = PANEL.y + PANEL.h - 64;
    ctx.fillStyle = pal.ink;
    rr(ctx, PANEL.x + 12, my - 26, PANEL.w - 24, 52, 10); ctx.fill();
    wrapText(ctx, level.message, PANEL.x + PANEL.w / 2, my, PANEL.w - 44, 14.5, '#f4ecd8');
  }
}

function wrapText(ctx, str, cx, cy, maxWidth, size, color) {
  ctx.font = `600 ${size}px Verdana, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && current) { lines.push(current); current = word; }
    else current = trial;
  }
  if (current) lines.push(current);
  lines.slice(0, 3).forEach((ln, i) => {
    text(ctx, ln, cx, cy + (i - (Math.min(lines.length, 3) - 1) / 2) * (size + 4), size, color, 'center', '600', 'Verdana, sans-serif');
  });
}

function overlay(ctx, title, subtitle, lines, accent) {
  ctx.fillStyle = 'rgba(24,20,16,0.62)';
  ctx.fillRect(0, HUD_H, VIEW.width, VIEW.height - HUD_H);
  const w = 680; const h = 150 + lines.length * 34;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2 + 20;
  ctx.fillStyle = '#f4ecd8';
  ctx.strokeStyle = accent; ctx.lineWidth = 3.4;
  rr(ctx, x, y, w, h, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = accent;
  rr(ctx, x + w - 76, y + 18, 56, 56, 8); ctx.fill();
  text(ctx, '墨', x + w - 48, y + 47, 36, '#fff8e6', 'center', '700');
  text(ctx, title, VIEW.width / 2, y + 56, 44, '#231f1d', 'center', '700');
  if (subtitle) text(ctx, subtitle, VIEW.width / 2, y + 98, 19, '#8a7a5c', 'center', '600');
  lines.forEach((ln, i) => {
    text(ctx, ln, VIEW.width / 2, y + 142 + i * 34, 19, '#33302a', 'center', '600', 'Verdana, sans-serif');
  });
}

export function render(ctx, run, screen, t, muted) {
  const pal = run.level.spec.palette;
  drawPaper(ctx, pal, t);
  const g = drawMaze(ctx, run, t);
  drawItems(ctx, run, g, t);
  drawSentries(ctx, run, g, t);
  drawScribe(ctx, run, g, t);
  if (run.level.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200,46,37,${run.level.hurtFlash * 0.35})`;
    ctx.fillRect(0, HUD_H, VIEW.width, VIEW.height - HUD_H);
  }
  if (run.level.gateFlash > 0) {
    ctx.fillStyle = `rgba(45,106,110,${run.level.gateFlash * 0.16})`;
    ctx.fillRect(0, HUD_H, VIEW.width, VIEW.height - HUD_H);
  }
  drawPanel(ctx, run, t);
  drawHud(ctx, run, muted);

  const level = run.level;
  if (screen === SCREEN.TITLE) {
    overlay(ctx, '墨卷迷踪', 'INKSCROLL LABYRINTH — five scrolls, one cinnabar gate', [
      'You are the scribe. Walk the ink maze and your map fills in.',
      'Find every golden seal 印, then escape through the red gate 出.',
      'Dodge the bronze paperweight sentries 鎮 — three stamps end the run.',
      'WASD walk · click to pathfind · Shift dash · Space compass',
      'F freeze talisman · C chalk mark · 銅 plates flip bronze gates',
      '',
      'Press ENTER or click to unroll Scroll I   (keys 1–5 pick a scroll)',
    ], pal.seal);
  } else if (screen === SCREEN.PAUSE) {
    overlay(ctx, 'Paused', 'the ink holds its breath', [
      'P or Esc — resume', 'R — restart this scroll', 'M — mute',
    ], pal.bronze);
  } else if (screen === SCREEN.CLEAR) {
    const stars = '★'.repeat(starRating(level)) + '☆'.repeat(3 - starRating(level));
    overlay(ctx, 'Scroll Cleared!', `${level.spec.name}   ${stars}`, [
      `Time left ${formatTime(level.timeLeft)} · ${level.steps} steps · ${exploredPercent(level)}% mapped`,
      `Scraps ${level.scrapsHeld} · seals ${level.keysHeld}/${level.spec.keys} · bonus +${level.clearBonus}`,
      `Score ${run.score.toLocaleString('en-US')} · hearts ${'♥'.repeat(run.hearts)}`,
      '',
      run.levelIndex >= LEVELS.length - 1 ? 'Press ENTER for the final seal' : `Press ENTER to unroll Scroll ${run.levelIndex + 2}`,
    ], pal.accent);
  } else if (screen === SCREEN.OVER) {
    overlay(ctx, 'The Scroll Rolls Shut', 'the sentries keep the archive tonight', [
      `You reached Scroll ${run.levelIndex + 1} of 5`,
      `Score ${run.score.toLocaleString('en-US')} · ${run.totalSteps} steps · ${run.scrapsTotal} scraps`,
      '',
      'Press ENTER to unroll a fresh scroll',
    ], pal.seal);
  } else if (screen === SCREEN.WIN) {
    overlay(ctx, 'Archive Master!', 'every scroll mapped, every gate opened', [
      `Final score ${run.score.toLocaleString('en-US')}`,
      `${run.totalSteps} steps · ${formatTime(run.totalTime)} of ink-time`,
      `${run.scrapsTotal} page scraps · ${run.keysTotal} golden seals · hearts ${'♥'.repeat(Math.max(0, run.hearts))}`,
      '',
      'Press ENTER to play again',
    ], pal.accent);
  }
}
