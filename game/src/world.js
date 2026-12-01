// Ember Isle — world model: a small seeded island, its resources, and the
// survival state (health, hunger, warmth, inventory, built things, wolves).
// Everything here is original work for this entry: no art, names or levels
// borrowed from any commercial game.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD_W = 2400;
export const WORLD_H = 1600;
export const DAY_LENGTH = 75; // seconds of daylight, then night of the same length

export function makeWorld(seed) {
  const rnd = mulberry32(seed);
  const trees = [];
  const rocks = [];
  const bushes = [];
  const flowers = [];
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  // Scatter the island, keeping the landing beach (centre) clear.
  for (let i = 0; i < 46; i++) {
    const x = 120 + rnd() * (WORLD_W - 240);
    const y = 120 + rnd() * (WORLD_H - 240);
    if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 220) continue;
    trees.push({ x, y, hp: 3, sway: rnd() * Math.PI * 2 });
  }
  for (let i = 0; i < 26; i++) {
    const x = 100 + rnd() * (WORLD_W - 200);
    const y = 100 + rnd() * (WORLD_H - 200);
    if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 200) continue;
    rocks.push({ x, y, hp: 3 });
  }
  for (let i = 0; i < 22; i++) {
    const x = 100 + rnd() * (WORLD_W - 200);
    const y = 100 + rnd() * (WORLD_H - 200);
    if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 190) continue;
    bushes.push({ x, y, berries: 3 });
  }
  for (let i = 0; i < 90; i++) {
    flowers.push({ x: 60 + rnd() * (WORLD_W - 120), y: 60 + rnd() * (WORLD_H - 120), c: pick(['#e8a0b4', '#f2d06b', '#b9a7f2', '#f5f5f5']) });
  }
  return {
    seed, trees, rocks, bushes, flowers,
    fires: [], shelters: [],
    wolves: [],
    player: {
      x: WORLD_W / 2, y: WORLD_H / 2, r: 16, speed: 185,
      hp: 100, hunger: 100, warmth: 100,
      wood: 0, stone: 0, berry: 2, meat: 0,
      facing: 1, swing: 0, hurt: 0, axe: true,
    },
    time: 0, // seconds since dawn of day 1
    day: 1,
    kills: 0, gathered: 0, built: 0,
    state: 'title', // title | play | won | lost
    message: '',
    messageT: 0,
    spawnT: 0,
  };
}

export function isNight(world) {
  const t = world.time % (DAY_LENGTH * 2);
  return t >= DAY_LENGTH;
}

export function dayProgress(world) {
  return (world.time % (DAY_LENGTH * 2)) / (DAY_LENGTH * 2);
}

export function nearFire(world, x, y) {
  for (const f of world.fires) if (Math.hypot(f.x - x, f.y - y) < 260) return true;
  return false;
}

export function nearShelter(world, x, y) {
  for (const s of world.shelters) if (Math.hypot(s.x - x, s.y - y) < 220) return true;
  return false;
}

export function nearestGatherable(world, x, y, range) {
  let best = null; let bestD = range;
  for (const t of world.trees) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < bestD) { best = { kind: 'tree', obj: t }; bestD = d; }
  }
  for (const r of world.rocks) {
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) { best = { kind: 'rock', obj: r }; bestD = d; }
  }
  for (const b of world.bushes) {
    if (b.berries <= 0) continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestD) { best = { kind: 'bush', obj: b }; bestD = d; }
  }
  return best;
}
