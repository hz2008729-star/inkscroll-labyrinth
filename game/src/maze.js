// Maze growing and route-finding: a recursive-backtracker hedge with a few
// walls braided away so loops exist (a wrong turn costs time, not the run),
// plus BFS distances used to place keys at far dead ends and to steer both
// the click-to-walk marker and the ink sentries.
import { TILE } from './config.js';

export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function growMaze(cols, rows, rng) {
  const grid = new Uint8Array(cols * rows).fill(TILE.WALL);
  const at = (x, y) => y * cols + x;
  const stack = [[1, 1]];
  grid[at(1, 1)] = TILE.FLOOR;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = DIRS
      .map(([dx, dy]) => [cx + dx * 2, cy + dy * 2, cx + dx, cy + dy])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[at(nx, ny)] === TILE.WALL);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, wx, wy] = rng.pick(options);
    grid[at(wx, wy)] = TILE.FLOOR;
    grid[at(nx, ny)] = TILE.FLOOR;
    stack.push([nx, ny]);
  }
  // Braid: knock through some interior walls to make loops and shortcuts.
  const braid = Math.floor(cols * rows * 0.055);
  for (let i = 0; i < braid; i += 1) {
    const x = rng.int(1, cols - 2);
    const y = rng.int(1, rows - 2);
    if (grid[at(x, y)] !== TILE.WALL) continue;
    const horiz = grid[at(x - 1, y)] === TILE.FLOOR && grid[at(x + 1, y)] === TILE.FLOOR;
    const vert = grid[at(x, y - 1)] === TILE.FLOOR && grid[at(x, y + 1)] === TILE.FLOOR;
    if (horiz !== vert) grid[at(x, y)] = TILE.FLOOR;
  }
  return grid;
}

export function isFloor(grid, cols, rows, x, y) {
  return x >= 0 && y >= 0 && x < cols && y < rows && grid[y * cols + x] === TILE.FLOOR;
}

export function floorTiles(grid, cols, rows) {
  const tiles = [];
  for (let y = 0; y < rows; y += 1)
    for (let x = 0; x < cols; x += 1)
      if (grid[y * cols + x] === TILE.FLOOR) tiles.push([x, y]);
  return tiles;
}

export function deadEnds(grid, cols, rows) {
  return floorTiles(grid, cols, rows).filter(([x, y]) =>
    DIRS.filter(([dx, dy]) => isFloor(grid, cols, rows, x + dx, y + dy)).length === 1);
}

// BFS distance field from one tile; -1 where unreachable.
export function distanceField(grid, cols, rows, sx, sy) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = [[sx, sy]];
  dist[sy * cols + sx] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const [x, y] = queue[head];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx; const ny = y + dy;
      if (isFloor(grid, cols, rows, nx, ny) && dist[ny * cols + nx] < 0) {
        dist[ny * cols + nx] = dist[y * cols + x] + 1;
        queue.push([nx, ny]);
      }
    }
  }
  return dist;
}

// Shortest tile path (inclusive of both ends), or null.
export function findPath(grid, cols, rows, sx, sy, tx, ty, blocked = null) {
  if (!isFloor(grid, cols, rows, tx, ty)) return null;
  const prev = new Int32Array(cols * rows).fill(-2);
  const queue = [[sx, sy]];
  prev[sy * cols + sx] = -1;
  for (let head = 0; head < queue.length; head += 1) {
    const [x, y] = queue[head];
    if (x === tx && y === ty) break;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx; const ny = y + dy;
      if (isFloor(grid, cols, rows, nx, ny) && prev[ny * cols + nx] === -2
        && !(blocked && blocked.has(`${nx},${ny}`) && !(nx === tx && ny === ty))) {
        prev[ny * cols + nx] = y * cols + x;
        queue.push([nx, ny]);
      }
    }
  }
  if (prev[ty * cols + tx] === -2) return null;
  const path = [];
  let cur = ty * cols + tx;
  while (cur !== -1) {
    path.push([cur % cols, Math.floor(cur / cols)]);
    cur = prev[cur];
  }
  return path.reverse();
}

// The floor tile farthest (by walking) from a point — where the gate goes.
export function farthestTile(grid, cols, rows, sx, sy, exclude = new Set()) {
  const dist = distanceField(grid, cols, rows, sx, sy);
  let best = [sx, sy]; let bestD = -1;
  for (const [x, y] of floorTiles(grid, cols, rows)) {
    const d = dist[y * cols + x];
    if (d > bestD && !exclude.has(`${x},${y}`)) { bestD = d; best = [x, y]; }
  }
  return best;
}
