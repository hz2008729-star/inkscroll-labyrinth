// Deterministic seeded random: the same seed always grows the same garden,
// which is what makes the screenshots reproducible.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    shuffle: (list) => {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
    // Stable per-tile decoration hash (leaves, speckles) without state.
    tileHash: (x, y, salt = 0) => {
      let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
      h = (h ^ (h >> 13)) >>> 0;
      h = Math.imul(h, 1274126177) >>> 0;
      return ((h ^ (h >> 16)) >>> 0) / 4294967296;
    },
  };
}

export function seedFromQuery() {
  const params = new URLSearchParams(location.search);
  const seed = Number.parseInt(params.get('seed') ?? '', 10);
  return Number.isFinite(seed) && seed > 0 ? seed : 20261212;
}
