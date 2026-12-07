// main.js — Salvage Run: boot, game loop, input, screens, and the rules that tie
// the ship, the map, the log and the HUD together (scan, salvage, refuel, deliver).
import { createWorld, drawWorld, MANIFEST, WORLD_W, WORLD_H } from './map.js';
import { createShip, resetShip, updateShip, nearestSite, nearHome, drawShip, SHIP } from './ship.js';
import { ShipLog } from './log.js';
import { drawHUD, drawTargetMarker, drawTitle, drawPause, drawEnd } from './hud.js';
import { unlockAudio, playClick, playScan, playPickup, playAlarm, playThrust, playWin, playLose, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || null;

const world = createWorld();
const log = new ShipLog();
const ship = createShip(world.home.x, world.home.y + 140);

const state = {
  screen: 'title',
  world,
  ship,
  log,
  cargo: { Ferrite: 0, 'Helium-3': 0, Xenocrystal: 0 },
  target: null,
  time: 0,
  prompt: '',
  endReason: '',
  stranded: 0,
  refueledThisDock: false,
  dockProgress: 0,
  frozen: false, // screenshot staging: a frozen frame holds its staged state exactly
};

const cam = { x: world.home.x - 640, y: world.home.y - 360 };

const input = { up: false, down: false, left: false, right: false, action: false };

function manifestComplete() {
  return MANIFEST.every((m) => (state.cargo[m.resource] || 0) >= m.need);
}

function resetRun() {
  resetShip(ship, world.home.x, world.home.y + 140);
  state.cargo = { Ferrite: 0, 'Helium-3': 0, Xenocrystal: 0 };
  state.target = null;
  state.time = 0;
  state.prompt = '';
  state.endReason = '';
  state.stranded = 0;
  state.refueledThisDock = false;
  state.dockProgress = 0;
  log.clear();
  for (const s of world.sites) s.collected = false;
  log.add('Contract accepted: fill the manifest, bring it home.', 'info');
  log.add('Beacon Station is home — refuel and deliver there.', 'info');
}

function startGame() {
  unlockAudio();
  resetRun();
  state.screen = 'play';
  playClick();
}

function endGame(won, reason) {
  state.screen = won ? 'win' : 'lose';
  state.endReason = reason || '';
  if (won) playWin();
  else playLose();
}

function scanSite(site) {
  state.target = site;
  log.scan(site);
  playScan();
}

function update(dt, now) {
  if (state.screen !== 'play' || state.frozen) return;
  state.time += dt;
  updateShip(ship, input, dt, world, (ev, val) => {
    if (ev === 'thrust') playThrust();
    if (ev === 'damage') {
      log.damage(val);
      playAlarm();
      if (ship.hull <= 0) endGame(false, 'Hull breached — the Kestrel broke apart on the rocks.');
    }
  });

  // stranded: out of fuel and away from Beacon
  if (ship.fuel <= 0) {
    const dHome = nearHome(ship, world);
    if (dHome > 90) {
      state.stranded += dt;
      if (state.stranded > 8) {
        endGame(false, 'Out of fuel, adrift between the stars. No rescue came.');
        return;
      }
    } else {
      state.stranded = 0;
    }
  } else {
    state.stranded = 0;
  }

  // interactions — salvage is forgiving on purpose: the beam holds the ship
  // steady (station-keeping) and its progress decays instead of resetting, so
  // a drifting ship can still finish a salvage it started.
  const { site, dist } = nearestSite(ship, world);
  const dHome = nearHome(ship, world);
  const complete = manifestComplete();
  state.prompt = '';

  if (complete && dHome < 110) {
    // dock & deliver
    if (input.action) {
      state.dockProgress += dt;
      state.prompt = 'Docking… hold E to deliver the contract';
      if (state.dockProgress >= 1.0) {
        log.add('Contract delivered at Beacon Station.', 'good');
        endGame(true);
        return;
      }
    } else {
      state.dockProgress = 0;
      state.prompt = 'Hold E — dock & deliver the contract';
    }
  } else if (site && !site.collected) {
    const inRange = dist < SHIP.salvageRange;
    if (input.action && inRange) {
      if (!ship.salvage || ship.salvage.site !== site) ship.salvage = { site, progress: 0 };
      ship.salvage.progress += dt;
      // station-keeping: the salvage beam steadies the ship
      ship.vx *= Math.exp(-2.5 * dt);
      ship.vy *= Math.exp(-2.5 * dt);
      state.prompt = `Salvaging ${site.name}…`;
      if (ship.salvage.progress >= SHIP.salvageTime) {
        site.collected = true;
        state.cargo[site.resource] = (state.cargo[site.resource] || 0) + site.yield;
        log.salvage(site, site.yield);
        playPickup();
        ship.salvage = null;
        if (manifestComplete()) {
          log.complete();
          state.prompt = 'Manifest complete — return to Beacon and dock';
        }
      }
    } else {
      // out of range or E released: progress decays, it does not vanish
      if (ship.salvage && ship.salvage.site === site) {
        ship.salvage.progress = Math.max(0, ship.salvage.progress - dt * 0.6);
        if (ship.salvage.progress <= 0) ship.salvage = null;
      }
      if (inRange) state.prompt = `Hold E — salvage ${site.name} (${site.resource} ×${site.yield})`;
      else state.dockProgress = 0;
    }
  } else {
    ship.salvage = null;
    state.dockProgress = 0;
    if (dHome < 110) {
      if (ship.fuel < 99) {
        if (input.action) {
          ship.fuel = Math.min(100, ship.fuel + 35 * dt);
          ship.refueling = true;
          state.prompt = 'Refuelling at Beacon…';
          if (ship.fuel >= 100 && !state.refueledThisDock) {
            state.refueledThisDock = true;
            log.refuel();
          }
        } else {
          ship.refueling = false;
          state.prompt = 'Hold E — refuel at Beacon';
        }
      } else {
        state.prompt = complete ? 'Manifest complete — hold E to dock & deliver' : 'Beacon Station — tanks full';
      }
    } else if (state.stranded > 0) {
      state.prompt = `⚠ OUT OF FUEL — drifting… ${Math.ceil(8 - state.stranded)}s to rescue range`;
    } else if (complete) {
      state.prompt = 'Manifest complete — return to Beacon and dock';
    }
  }
  if (dHome >= 110) state.refueledThisDock = false;

  // camera follows the ship
  const tx = Math.max(0, Math.min(WORLD_W - 1280, ship.x - 640));
  const ty = Math.max(0, Math.min(WORLD_H - 720, ship.y - 360));
  cam.x += (tx - cam.x) * Math.min(1, dt * 5);
  cam.y += (ty - cam.y) * Math.min(1, dt * 5);
}

function render(now) {
  // backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#05070f');
  bg.addColorStop(1, '#0a0f24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);

  if (state.screen === 'title') {
    // slow drift over the map behind the title
    cam.x = Math.max(0, Math.min(WORLD_W - 1280, world.home.x - 640 + Math.sin(now / 9000) * 260));
    cam.y = Math.max(0, Math.min(WORLD_H - 720, world.home.y - 360 + Math.cos(now / 11000) * 180));
  }
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawWorld(ctx, world, cam, now, ship, state.target);
  if (state.screen !== 'title') {
    drawTargetMarker(ctx, state.target, now);
    drawShip(ctx, ship, now);
  } else {
    // parked ship at Beacon on the title backdrop
    drawShip(ctx, ship, now);
  }
  ctx.restore();

  if (state.screen === 'play' || state.screen === 'pause') {
    drawHUD(ctx, state, cam);
    if (state.screen === 'pause') drawPause(ctx);
  } else if (state.screen === 'title') {
    drawTitle(ctx);
  } else {
    drawHUD(ctx, state, cam);
    drawEnd(ctx, state);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now);
  render(now);
  requestAnimationFrame(frame);
}

// ---- input
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyE: 'action', Space: 'action',
};
window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code] !== undefined) {
    input[KEYMAP[e.code]] = true;
    e.preventDefault();
  }
  if (e.code === 'Enter') {
    if (state.screen === 'title') startGame();
  }
  if (e.code === 'KeyP') {
    if (state.screen === 'play') { state.screen = 'pause'; playClick(); }
    else if (state.screen === 'pause') { state.screen = 'play'; playClick(); }
  }
  if (e.code === 'KeyR') {
    if (state.screen !== 'title') { startGame(); }
  }
  if (e.code === 'KeyM') toggleMute();
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
});
canvas.addEventListener('mousedown', (e) => {
  unlockAudio();
  if (state.screen === 'title') { startGame(); return; }
  if (state.screen !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * 1280;
  const sy = ((e.clientY - rect.top) / rect.height) * 720;
  const wx = sx + cam.x;
  const wy = sy + cam.y;
  // click a site to scan it and plot a course
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    const d = Math.hypot(wx - s.x, wy - s.y);
    if (d < s.r + 40 && d < bestD) { bestD = d; best = s; }
  }
  if (best) scanSite(best);
  else state.target = null;
});

// ---- screenshot staging: ?shot=start|play|scan|end renders a fixed, readable
// moment of the real game (same code paths, fixed state) for the cover set.
function stageShot(name) {
  resetRun();
  state.screen = 'play';
  if (name === 'start') {
    state.screen = 'title';
    return;
  }
  if (name === 'play') {
    // mid-run: two cargoes in, a course plotted, log already telling a story
    state.frozen = true;
    ship.x = 950; ship.y = 700; ship.vx = 60; ship.vy = -30; ship.angle = -0.6;
    ship.fuel = 62; ship.hull = 88;
    state.cargo = { Ferrite: 12, 'Helium-3': 8, Xenocrystal: 4 };
    world.sites.find((s) => s.id === 'vela').collected = true;
    world.sites.find((s) => s.id === 'halcyon').collected = true;
    world.sites.find((s) => s.id === 'shard').collected = true;
    state.target = world.sites.find((s) => s.id === 'tethys');
    state.time = 95;
    log.entries = [];
    log.add('Scanned Vela-3: Ferrite ×12 — rusted plains, rich ore veins', 'scan');
    log.add('Salvaged 12 Ferrite at Vela-3', 'salvage');
    log.add('Scanned Halcyon: Helium-3 ×8 — storm seas, gas scoops ready', 'scan');
    log.add('Salvaged 8 Helium-3 at Halcyon', 'salvage');
    log.add('Scanned The Shard: Xenocrystal ×4 — a crystal spine, humming', 'scan');
    log.add('Course plotted to Tethys Deep', 'info');
    cam.x = Math.max(0, Math.min(WORLD_W - 1280, ship.x - 640));
    cam.y = Math.max(0, Math.min(WORLD_H - 720, ship.y - 360));
    return;
  }
  if (name === 'scan') {
    // the salvage moment: ring half-full at Halcyon
    state.frozen = true;
    const site = world.sites.find((s) => s.id === 'halcyon');
    ship.x = site.x; ship.y = site.y + site.r + 60; ship.angle = -Math.PI / 2;
    ship.fuel = 74; ship.hull = 96;
    state.cargo = { Ferrite: 12, 'Helium-3': 0, Xenocrystal: 0 };
    world.sites.find((s) => s.id === 'vela').collected = true;
    state.target = site;
    state.time = 61;
    ship.salvage = { site, progress: SHIP.salvageTime * 0.55 };
    state.prompt = `Salvaging ${site.name}…`;
    log.entries = [];
    log.add('Scanned Vela-3: Ferrite ×12 — rusted plains, rich ore veins', 'scan');
    log.add('Salvaged 12 Ferrite at Vela-3', 'salvage');
    log.add('Scanned Halcyon: Helium-3 ×8 — storm seas, gas scoops ready', 'scan');
    log.add('Course plotted to Halcyon', 'info');
    cam.x = Math.max(0, Math.min(WORLD_W - 1280, ship.x - 640));
    cam.y = Math.max(0, Math.min(WORLD_H - 720, ship.y - 360));
    return;
  }
  if (name === 'end') {
    state.cargo = { Ferrite: 25, 'Helium-3': 15, Xenocrystal: 8 };
    for (const s of world.sites) s.collected = true;
    ship.x = world.home.x; ship.y = world.home.y + 140; ship.fuel = 34; ship.hull = 76;
    state.time = 212;
    log.entries = [];
    log.add('Salvaged 13 Ferrite at Cinder Moon', 'salvage');
    log.add('Salvaged 7 Helium-3 at Tethys Deep', 'salvage');
    log.add('Salvaged 4 Xenocrystal at Derelict Icarus', 'salvage');
    log.add('Manifest complete — return to Beacon and dock', 'good');
    log.add('Contract delivered at Beacon Station.', 'good');
    state.screen = 'win';
    return;
  }
}

if (shot) stageShot(shot);

// debug handle for real-input playtesting (read-only state)
window.__salvage = {
  state,
  ship,
  world,
  start: startGame,
  screen: () => state.screen,
  snapshot: () => ({
    screen: state.screen,
    fuel: Math.round(ship.fuel),
    hull: Math.round(ship.hull),
    cargo: { ...state.cargo },
    time: Math.round(state.time),
    ship: { x: Math.round(ship.x), y: Math.round(ship.y) },
    sites: world.sites.map((s) => ({ id: s.id, name: s.name, collected: s.collected, x: s.x, y: s.y, r: s.r })),
    home: { x: world.home.x, y: world.home.y, r: world.home.r },
    log: log.entries.length,
    manifestComplete: manifestComplete(),
  }),
};

requestAnimationFrame(frame);
