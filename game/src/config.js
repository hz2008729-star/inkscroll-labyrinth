// Inkscroll Labyrinth — shared layout, level table and palettes.
// The maze fills the left of the frame; a slim scroll panel on the right
// holds the map that fills as you walk, so the playfield stays dense.

export const VIEW = { width: 1280, height: 800 };
export const HUD_H = 56;
export const MAZE_BOX = { x: 14, y: HUD_H + 10, w: 928, h: VIEW.height - HUD_H - 24 };
export const PANEL = { x: 956, y: HUD_H + 10, w: 310, h: VIEW.height - HUD_H - 24 };

export const TILE = { WALL: 1, FLOOR: 0 };

// Five scrolls, each larger, with more seals, sentries and mechanisms.
// Ink stays ink; the paper, wash and accent change as the scroll deepens:
// fresh parchment, tea-stained, amber dusk, violet night ink, moonlit teal.
export const LEVELS = [
  { name: 'Scroll I · First Unrolling', cols: 21, rows: 15, keys: 2, sentries: 2, thorns: 4, portals: 1, gates: 1, time: 150,
    palette: { sky: '#e9dfc8', wall: '#2a2521', wallTop: '#453b31', wash: '#8a7a5c', explored: '#f4ecd8',
      path: '#efe6d5', pathDark: '#e0d2b2', ink: '#231f1d', accent: '#c98a1e', bronze: '#2d6a6e', seal: '#c82e25' } },
  { name: 'Scroll II · Bronze Type', cols: 25, rows: 17, keys: 2, sentries: 3, thorns: 7, portals: 1, gates: 2, time: 175,
    palette: { sky: '#e3d3ae', wall: '#2e2418', wallTop: '#4d3a22', wash: '#96742f', explored: '#f2e6c4',
      path: '#ecd9ac', pathDark: '#dbc086', ink: '#2a1f10', accent: '#b8641f', bronze: '#2d6a6e', seal: '#c82e25' } },
  { name: 'Scroll III · Paperweight Patrol', cols: 29, rows: 19, keys: 3, sentries: 4, thorns: 10, portals: 2, gates: 2, time: 200,
    palette: { sky: '#dcc7a8', wall: '#33231c', wallTop: '#57392a', wash: '#a86a44', explored: '#f0dfbc',
      path: '#eedcb4', pathDark: '#dec294', ink: '#2e1c12', accent: '#c2551e', bronze: '#27655f', seal: '#c82e25' } },
  { name: 'Scroll IV · Violet Night Ink', cols: 33, rows: 21, keys: 3, sentries: 5, thorns: 13, portals: 2, gates: 3, time: 225,
    palette: { sky: '#cfc4d8', wall: '#241f33', wallTop: '#3d3464', wash: '#6f5fa8', explored: '#e8e0f0',
      path: '#e2d8ea', pathDark: '#c6b4d4', ink: '#1c1830', accent: '#c9a24d', bronze: '#2d6a6e', seal: '#d8342a' } },
  { name: 'Scroll V · The Deep Archive', cols: 37, rows: 23, keys: 3, sentries: 6, thorns: 16, portals: 2, gates: 3, time: 255,
    palette: { sky: '#bfd4d2', wall: '#16262b', wallTop: '#274a4e', wash: '#3f8a7a', explored: '#e2efe8',
      path: '#dcebe2', pathDark: '#b8d2c4', ink: '#0f2226', accent: '#d9b45c', bronze: '#1f5c5e', seal: '#d8342a' } },
];

export const PLAYER = { speed: 3.55, dashSpeed: 6.4, radius: 0.30, sight: 3.4 };
export const SENTRY = { speed: 1.75, chaseSpeed: 2.4, sight: 4.6, radius: 0.32 };
export const SCORE = { scrap: 25, key: 250, hourglass: 60, levelClear: 500, timeBonus: 4 };
