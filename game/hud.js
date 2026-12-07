// hud.js — every screen the player reads: the in-flight HUD (top bar, manifest,
// ship's log, minimap, context prompt, scanned-site card), the title screen, pause
// and the end screens. All text is drawn on the canvas so screenshots read it.
import { MANIFEST, drawMinimap } from './map.js';

const PANEL = 'rgba(6, 12, 28, 0.78)';
const BORDER = '#2a3a5e';
const INK = '#dfe8fa';
const DIM = '#9fb0cf';
const GOLD = '#f0b23e';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

function fmtClock(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `T+ ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawTargetMarker(ctx, target, time) {
  if (!target) return;
  const pulse = 4 + 2 * Math.sin(time / 200);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.r + 12 + pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('◈ TARGET', target.x, target.y - target.r - 46);
}

export function drawHUD(ctx, state, cam) {
  const { ship, log, cargo, time, target } = state;
  const W = 1280;
  const H = 720;
  // ---- top bar
  panel(ctx, 0, 0, W, 46);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 17px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SALVAGE RUN', 16, 29);
  ctx.fillStyle = DIM;
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillText('· the Kestrel contract', 150, 29);
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(fmtClock(time), W / 2, 29);
  // fuel + hull gauges (left-aligned labels, fixed spacing — no overlap)
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.fillText('FUEL', W - 372, 20);
  bar(ctx, W - 332, 12, 104, 10, ship.fuel / 100, ship.fuel < 25 ? '#e05252' : '#f0b23e');
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(ship.fuel)}`, W - 220, 21);
  ctx.fillStyle = DIM;
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HULL', W - 204, 20);
  bar(ctx, W - 164, 12, 104, 10, ship.hull / 100, ship.hull < 30 ? '#e05252' : '#7be495');
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(ship.hull)}`, W - 52, 21);
  // fuel warning
  if (ship.fuel < 25) {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ LOW FUEL — return to Beacon to refuel', W / 2, 66);
  }

  // ---- manifest (left)
  const mx = 16;
  const my = 60;
  const mw = 250;
  const mh = 26 + MANIFEST.length * 30 + 12;
  panel(ctx, mx, my, mw, mh);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MANIFEST — salvage contract', mx + 12, my + 20);
  MANIFEST.forEach((m, i) => {
    const y = my + 34 + i * 30;
    const got = cargo[m.resource] || 0;
    const done = got >= m.need;
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(mx + 18, y + 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = done ? '#7be495' : INK;
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillText(`${m.resource}`, mx + 30, y + 8);
    ctx.textAlign = 'right';
    ctx.fillText(`${got} / ${m.need}${done ? ' ✓' : ''}`, mx + mw - 12, y + 8);
    ctx.textAlign = 'left';
    bar(ctx, mx + 30, y + 14, mw - 42, 5, got / m.need, m.color);
  });

  // ---- ship's log (right)
  const lx = W - 300;
  const ly = 60;
  const lw = 284;
  const lh = 30 + 8 * 21 + 10;
  panel(ctx, lx, ly, lw, lh);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText("SHIP'S LOG — what was found", lx + 12, ly + 20);
  const entries = log.entries.slice(-8);
  const colors = { scan: '#8fd0ff', salvage: '#7be495', danger: '#ff8a8a', good: '#ffd97a', info: DIM };
  entries.forEach((e, i) => {
    const y = ly + 42 + i * 21;
    ctx.fillStyle = colors[e.kind] || INK;
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText(`• ${e.text}`, lx + 12, y, lw - 24);
  });
  if (entries.length === 0) {
    ctx.fillStyle = DIM;
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText('• Nothing found yet — scan a site.', lx + 12, ly + 42);
  }

  // ---- scanned site card (under the log)
  if (target) {
    const cy = ly + lh + 12;
    const ch = 78;
    panel(ctx, lx, cy, lw, ch);
    ctx.fillStyle = target.color2;
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`◈ ${target.name}`, lx + 12, cy + 22);
    ctx.fillStyle = INK;
    ctx.font = '13px "Segoe UI", sans-serif';
    const line = target.collected
      ? 'Already salvaged.'
      : `${target.resource} ×${target.yield} — ${target.blurb}`;
    ctx.fillText(line, lx + 12, cy + 44, lw - 24);
    const dist = Math.round(Math.hypot(ship.x - target.x, ship.y - target.y));
    ctx.fillStyle = DIM;
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText(`Distance ${dist} · dashed line plots the course`, lx + 12, cy + 64);
  }

  // ---- minimap (bottom-left)
  drawMinimap(ctx, state.world, ship, target, cam, 16, H - 166, 200, 150);
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR MAP', 16, H - 172);

  // ---- context prompt (bottom-center)
  if (state.prompt) {
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    const w = ctx.measureText(state.prompt).width + 28;
    panel(ctx, (W - w) / 2, H - 44, w, 30);
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, W / 2, H - 24);
  }
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(3, 5, 14, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
}

export function drawTitle(ctx) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 54px "Segoe UI", sans-serif';
  ctx.fillText('SALVAGE RUN', 640, 190);
  ctx.fillStyle = INK;
  ctx.font = '22px "Segoe UI", sans-serif';
  ctx.fillText('The Kestrel Contract', 640, 228);
  ctx.fillStyle = DIM;
  ctx.font = '16px "Segoe UI", sans-serif';
  ctx.fillText('Six wrecks and worlds. Three cargoes. One tank of fuel.', 640, 268);
  ctx.fillText('Fly the salvage tug Kestrel, scan the sites, fill the manifest,', 640, 294);
  ctx.fillText('and bring it all home to Beacon Station before the tank runs dry.', 640, 320);
  // controls box
  panel(ctx, 400, 350, 480, 132);
  ctx.fillStyle = INK;
  ctx.font = '15px "Segoe UI", sans-serif';
  ctx.fillText('WASD / arrows — thrust (burns fuel)', 640, 380);
  ctx.fillText('Click a site — scan it & plot a course', 640, 406);
  ctx.fillText('Hold E near a site — salvage its cargo', 640, 432);
  ctx.fillText('Hold E at Beacon — refuel · dock to deliver', 640, 458);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 20px "Segoe UI", sans-serif';
  ctx.fillText('Press ENTER or click to launch', 640, 540);
  ctx.fillStyle = DIM;
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillText('Asteroids hurt. Fuel is the real boss.', 640, 572);
}

export function drawPause(ctx) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 40px "Segoe UI", sans-serif';
  ctx.fillText('PAUSED', 640, 340);
  ctx.fillStyle = DIM;
  ctx.font = '16px "Segoe UI", sans-serif';
  ctx.fillText('Press P to resume · R to restart', 640, 380);
}

export function drawEnd(ctx, state) {
  dimScreen(ctx);
  const won = state.screen === 'win';
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7be495' : '#ff8a8a';
  ctx.font = 'bold 46px "Segoe UI", sans-serif';
  ctx.fillText(won ? 'CONTRACT COMPLETE' : 'CONTRACT LOST', 640, 170);
  ctx.fillStyle = INK;
  ctx.font = '19px "Segoe UI", sans-serif';
  ctx.fillText(
    won
      ? 'Every cargo delivered to Beacon Station. The Kestrel flies home rich.'
      : state.endReason || 'The run is over.',
    640,
    208,
  );
  // stats box
  panel(ctx, 390, 240, 500, 170);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText('MISSION REPORT', 640, 268);
  ctx.fillStyle = INK;
  ctx.font = '16px "Segoe UI", sans-serif';
  ctx.fillText(`Time  ${fmtClock(state.time)}`, 640, 300);
  ctx.fillText(`Fuel left  ${Math.round(state.ship.fuel)} / 100`, 640, 328);
  ctx.fillText(`Hull left  ${Math.round(state.ship.hull)} / 100`, 640, 356);
  const got = MANIFEST.map((m) => `${m.resource} ${state.cargo[m.resource] || 0}/${m.need}`).join('  ·  ');
  ctx.fillText(got, 640, 384);
  ctx.fillStyle = DIM;
  ctx.font = '14px "Segoe UI", sans-serif';
  ctx.fillText("Ship's log — what was found:", 640, 448);
  const entries = state.log.entries.slice(-5);
  entries.forEach((e, i) => {
    ctx.fillStyle = '#c8d4ec';
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillText(`• ${e.text}`, 640, 474 + i * 20);
  });
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 18px "Segoe UI", sans-serif';
  ctx.fillText('Press R to fly again', 640, 610);
}
