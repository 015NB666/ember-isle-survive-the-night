// Ember Isle — game loop, input and survival rules.
// Keyboard + mouse, offline, no network. Deterministic in shot mode so the
// screenshots are reproducible: ?shot=start|play|night|end&seed=1.

import { makeWorld, isNight, nearFire, nearShelter, nearestGatherable, DAY_LENGTH, WORLD_W, WORLD_H } from './world.js';
import { drawWorld, drawHUD, drawScreen, drawNightOverlay } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 7);

let world = makeWorld(SEED);
let keys = {};
let mouse = { x: 0, y: 0, down: false };
let view = { x: 0, y: 0, w: 1280, h: 720 };
let last = performance.now();

function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  view.w = innerWidth; view.h = innerHeight;
}
addEventListener('resize', resize);
resize();

function say(world, msg) { world.message = msg; world.messageT = 3; }

function spawnWolf(world) {
  const p = world.player;
  const a = Math.random() * Math.PI * 2;
  world.wolves.push({ x: p.x + Math.cos(a) * 520, y: p.y + Math.sin(a) * 520, hp: 30, speed: 118, dir: 1, cd: 0 });
}

function update(dt) {
  if (world.state !== 'play') return;
  const p = world.player;
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (p.swing > 0) p.swing -= dt * 3;
  if (p.hurt > 0) p.hurt -= dt;
  // Day rollover: surviving the first night wins the game.
  if (world.time >= DAY_LENGTH * 2) { world.state = 'won'; return; }
  // Movement.
  let mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
  let my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
  if (mx || my) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * p.speed * dt;
    p.y += (my / len) * p.speed * dt;
    p.facing = mx !== 0 ? Math.sign(mx) : p.facing;
  }
  p.x = Math.max(30, Math.min(WORLD_W - 30, p.x));
  p.y = Math.max(30, Math.min(WORLD_H - 30, p.y));
  // Hunger drains slowly; starving hurts.
  p.hunger -= dt * 0.55;
  if (p.hunger <= 0) { p.hunger = 0; p.hp -= dt * 3; }
  // Warmth: night drains it unless you are by a fire; a shelter helps.
  const warm = nearFire(world, p.x, p.y);
  if (isNight(world)) {
    p.warmth -= dt * (warm ? -2.5 : 2.2);
    if (nearShelter(world, p.x, p.y)) p.warmth += dt * 1.2;
    if (p.hp < 100 && warm) p.hp += dt * 1.5;
  } else {
    p.warmth = Math.min(100, p.warmth + dt * 4);
  }
  p.warmth = Math.max(0, Math.min(100, p.warmth));
  if (p.warmth <= 0) p.hp -= dt * 4;
  if (p.hp <= 0) { p.hp = 0; world.state = 'lost'; return; }
  // Wolves spawn through the night, up to three at once.
  if (isNight(world)) {
    world.spawnT -= dt;
    if (world.spawnT <= 0 && world.wolves.length < 3) {
      spawnWolf(world);
      world.spawnT = 7;
    }
  }
  // Wolves chase and bite; the axe answers.
  for (let i = world.wolves.length - 1; i >= 0; i--) {
    const w = world.wolves[i];
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    w.dir = p.x >= w.x ? 1 : -1;
    if (d > 34) {
      w.x += ((p.x - w.x) / d) * w.speed * dt;
      w.y += ((p.y - w.y) / d) * w.speed * dt;
    } else if (w.cd <= 0) {
      p.hp -= 9; p.hurt = 0.5;
      say(world, 'A wolf bites you!');
      w.cd = 1.1;
      if (p.hp <= 0) { p.hp = 0; world.state = 'lost'; return; }
    }
    if (w.cd > 0) w.cd -= dt;
    if (p.swing > 0.4 && d < 62) {
      w.hp -= 34 * dt * 3;
      if (w.hp <= 0) {
        world.wolves.splice(i, 1);
        world.kills++;
        p.meat += 2;
        say(world, 'Wolf down! +2 meat — cook it by the fire (press F to eat).');
      }
    }
  }
}

function gather() {
  const p = world.player;
  const hit = nearestGatherable(world, p.x, p.y, 74);
  if (!hit) { say(world, 'Nothing to gather here — walk up to a tree, rock or berry bush.'); return; }
  p.swing = 1;
  if (hit.kind === 'tree') {
    hit.obj.hp -= 1;
    if (hit.obj.hp <= 0) {
      world.trees.splice(world.trees.indexOf(hit.obj), 1);
      p.wood += 3; world.gathered += 3;
      say(world, '+3 wood');
    } else say(world, 'Chop…');
  } else if (hit.kind === 'rock') {
    hit.obj.hp -= 1;
    if (hit.obj.hp <= 0) {
      world.rocks.splice(world.rocks.indexOf(hit.obj), 1);
      p.stone += 3; world.gathered += 3;
      say(world, '+3 stone');
    } else say(world, 'Chip…');
  } else {
    hit.obj.berries -= 1;
    p.berry += 1; world.gathered += 1;
    say(world, '+1 berry (F to eat)');
  }
}

function build(kind) {
  const p = world.player;
  if (kind === 'fire') {
    if (p.wood < 5 || p.stone < 3) { say(world, 'Campfire needs 5 wood + 3 stone.'); return; }
    p.wood -= 5; p.stone -= 3;
    world.fires.push({ x: p.x + 46, y: p.y + 20 });
    world.built++;
    say(world, 'Campfire built! Its light and warmth keep the night at bay.');
  } else {
    if (p.wood < 8) { say(world, 'Shelter needs 8 wood.'); return; }
    p.wood -= 8;
    world.shelters.push({ x: p.x - 46, y: p.y - 20 });
    world.built++;
    say(world, 'Shelter built! Rest near it to recover.');
  }
}

function eat() {
  const p = world.player;
  if (p.berry > 0) { p.berry--; p.hunger = Math.min(100, p.hunger + 22); say(world, 'Ate a berry. +22 hunger'); }
  else if (p.meat > 0) { p.meat--; p.hunger = Math.min(100, p.hunger + 38); p.hp = Math.min(100, p.hp + 8); say(world, 'Ate cooked meat. +38 hunger, +8 HP'); }
  else say(world, 'Nothing to eat — gather berries or hunt a wolf.');
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (world.state === 'title' && (k === 'enter' || k === ' ')) { world.state = 'play'; return; }
  if ((world.state === 'won' || world.state === 'lost') && k === 'r') {
    world = makeWorld(SEED); world.state = 'play'; return;
  }
  if (world.state !== 'play') return;
  if (k === 'e') gather();
  if (k === ' ') world.player.swing = 1;
  if (k === 'b') build('fire');
  if (k === 'n') build('shelter');
  if (k === 'f') eat();
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousedown', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true;
  if (world.state === 'title') { world.state = 'play'; return; }
  if (world.state === 'play') world.player.swing = 1;
});
canvas.addEventListener('mouseup', () => { mouse.down = false; });

// ---- Screenshot staging: deterministic states for ?shot= ----
function stageShot() {
  if (!SHOT) return;
  const p = world.player;
  if (SHOT === 'start') { world.state = 'title'; return; }
  if (SHOT === 'play') {
    world.state = 'play'; world.time = 22;
    p.x = WORLD_W / 2 - 120; p.y = WORLD_H / 2 + 40;
    p.wood = 6; p.stone = 4; p.berry = 3; p.hunger = 82;
    world.trees[0].x = p.x + 60; world.trees[0].y = p.y - 50;
    return;
  }
  if (SHOT === 'night') {
    world.state = 'play'; world.time = DAY_LENGTH + 26;
    p.x = WORLD_W / 2; p.y = WORLD_H / 2;
    p.wood = 2; p.stone = 1; p.berry = 1; p.hp = 74; p.hunger = 61; p.warmth = 58;
    world.fires.push({ x: p.x + 70, y: p.y + 30 });
    world.shelters.push({ x: p.x - 90, y: p.y - 30 });
    world.wolves.push({ x: p.x + 220, y: p.y - 90, hp: 30, speed: 0, dir: -1, cd: 0 });
    world.wolves.push({ x: p.x - 260, y: p.y + 120, hp: 18, speed: 0, dir: 1, cd: 0 });
    return;
  }
  if (SHOT === 'end') { world.state = 'won'; world.kills = 3; world.gathered = 27; world.built = 2; }
}
stageShot();

function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!SHOT) update(dt);
  // Camera follows the player.
  const p = world.player;
  view.x = Math.max(0, Math.min(WORLD_W - view.w, p.x - view.w / 2));
  view.y = Math.max(0, Math.min(WORLD_H - view.h, p.y - view.h / 2));
  ctx.clearRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(-view.x, -view.y);
  drawWorld(ctx, world, view, t / 1000);
  ctx.restore();
  // HUD and full-screen overlays live in screen space, not world space.
  const screen = { x: 0, y: 0, w: view.w, h: view.h, ox: view.x, oy: view.y };
  if ((isNight(world) && (world.state === 'play' || SHOT === 'night'))) drawNightOverlay(ctx, world, screen);
  if (world.state === 'play' || SHOT === 'play' || SHOT === 'night') drawHUD(ctx, world, screen);
  if (world.state === 'title' || SHOT === 'start') drawScreen(ctx, world, screen, 'title');
  if (world.state === 'won' || SHOT === 'end') drawScreen(ctx, world, screen, 'won');
  if (world.state === 'lost') drawScreen(ctx, world, screen, 'lost');
  document.getElementById('status').textContent =
    'Ember Isle day ' + world.day + (isNight(world) ? ' night' : ' day') +
    ', health ' + Math.ceil(p.hp) + ', hunger ' + Math.ceil(p.hunger);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
