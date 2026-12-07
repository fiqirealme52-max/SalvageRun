// map.js — the star map: one fixed, seeded world (same every run), with the Beacon
// home station, six salvage sites, drifting asteroids, a parallax starfield and
// nebulae. Also draws the world and the minimap.
export const WORLD_W = 3200;
export const WORLD_H = 2400;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MANIFEST = [
  { resource: 'Ferrite', need: 25, color: '#e07840' },
  { resource: 'Helium-3', need: 15, color: '#39c5d8' },
  { resource: 'Xenocrystal', need: 8, color: '#b678f0' },
];

export function createWorld() {
  const rng = mulberry32(1337);
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const arr = [];
    const n = layer === 0 ? 260 : layer === 1 ? 160 : 90;
    for (let i = 0; i < n; i++) {
      arr.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        r: layer === 0 ? 0.8 : layer === 1 ? 1.3 : 2.0,
        a: 0.35 + rng() * 0.6,
        tw: rng() * Math.PI * 2,
      });
    }
    stars.push(arr);
  }
  const nebulae = [
    { x: 600, y: 600, r: 620, c: '64, 80, 190' },
    { x: 2600, y: 1700, r: 700, c: '120, 50, 140' },
    { x: 1700, y: 2100, r: 560, c: '20, 110, 110' },
    { x: 2800, y: 400, r: 480, c: '150, 70, 40' },
  ];
  const sites = [
    {
      id: 'vela', name: 'Vela-3', kind: 'planet', x: 700, y: 500, r: 72,
      color: '#c85a2e', color2: '#e08a4e', resource: 'Ferrite', yield: 12,
      blurb: 'rusted plains, rich ore veins',
    },
    {
      id: 'cinder', name: 'Cinder Moon', kind: 'moon', x: 2520, y: 620, r: 56,
      color: '#8a7a68', color2: '#b09a80', resource: 'Ferrite', yield: 13,
      blurb: 'cratered rock, easy digging',
    },
    {
      id: 'halcyon', name: 'Halcyon', kind: 'planet', x: 620, y: 1920, r: 66,
      color: '#1d8fa8', color2: '#39c5d8', resource: 'Helium-3', yield: 8,
      blurb: 'storm seas, gas scoops ready',
    },
    {
      id: 'tethys', name: 'Tethys Deep', kind: 'planet', x: 2620, y: 1860, r: 60,
      color: '#2b5fc7', color2: '#5f8ff0', resource: 'Helium-3', yield: 7,
      blurb: 'deep blue, cold and quiet',
    },
    {
      id: 'shard', name: 'The Shard', kind: 'crystal', x: 1600, y: 320, r: 52,
      color: '#7a3fd0', color2: '#b678f0', resource: 'Xenocrystal', yield: 4,
      blurb: 'a crystal spine, humming',
    },
    {
      id: 'icarus', name: 'Derelict Icarus', kind: 'derelict', x: 2920, y: 1220, r: 58,
      color: '#9aa5b5', color2: '#c7d0dd', resource: 'Xenocrystal', yield: 4,
      blurb: 'dead freighter, crystal cargo',
    },
  ];
  const home = {
    id: 'beacon', name: 'Beacon Station', kind: 'station', x: 1600, y: 1200, r: 64,
    color: '#f0b23e', color2: '#ffd97a',
  };
  const asteroids = [];
  for (let i = 0; i < 12; i++) {
    const verts = [];
    const n = 7 + Math.floor(rng() * 4);
    for (let j = 0; j < n; j++) {
      verts.push(0.7 + rng() * 0.55);
    }
    asteroids.push({
      x: 250 + rng() * (WORLD_W - 500),
      y: 250 + rng() * (WORLD_H - 500),
      r: 18 + rng() * 24,
      vx: (rng() - 0.5) * 14,
      vy: (rng() - 0.5) * 14,
      rot: rng() * Math.PI * 2,
      vr: (rng() - 0.5) * 0.4,
      verts,
    });
  }
  return { stars, nebulae, sites, home, asteroids };
}

function drawPlanet(ctx, s, time) {
  const g = ctx.createRadialGradient(s.x - s.r * 0.35, s.y - s.r * 0.4, s.r * 0.1, s.x, s.y, s.r);
  g.addColorStop(0, s.color2);
  g.addColorStop(0.65, s.color);
  g.addColorStop(1, '#0a0d1c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
  ctx.fill();
  // bands
  ctx.save();
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffffff';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(s.x - s.r, s.y + i * s.r * 0.36 - s.r * 0.07, s.r * 2, s.r * 0.14);
  }
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(s.x + s.r * 0.3, s.y + s.r * 0.35, s.r * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s.x - s.r * 0.45, s.y - s.r * 0.2, s.r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // atmosphere ring
  ctx.strokeStyle = s.color2;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (s.kind === 'planet') {
    // ring for Halcyon
    if (s.id === 'halcyon') {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(-0.4);
      ctx.strokeStyle = 'rgba(57, 197, 216, 0.45)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.r * 1.5, s.r * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  void time;
}

function drawCrystal(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.sin(time / 1400) * 0.06);
  const g = ctx.createLinearGradient(-s.r, -s.r, s.r, s.r);
  g.addColorStop(0, s.color2);
  g.addColorStop(1, s.color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -s.r * 1.25);
  ctx.lineTo(s.r * 0.55, -s.r * 0.2);
  ctx.lineTo(s.r * 0.35, s.r * 0.9);
  ctx.lineTo(-s.r * 0.4, s.r * 0.85);
  ctx.lineTo(-s.r * 0.6, -s.r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = s.color2;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawDerelict(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(time / 9000);
  ctx.strokeStyle = s.color2;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, s.r * 0.72, 0.3, Math.PI * 2 - 0.9);
  ctx.stroke();
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, s.r * 0.45, Math.PI * 0.6, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#39415a';
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0b23e';
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

function drawStation(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  // docking arms
  ctx.strokeStyle = s.color2;
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + time / 12000;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * s.r * 0.4, Math.sin(a) * s.r * 0.4);
    ctx.lineTo(Math.cos(a) * s.r * 1.05, Math.sin(a) * s.r * 1.05);
    ctx.stroke();
  }
  // rotating ring
  ctx.rotate(time / 6000);
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, s.r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const g = ctx.createRadialGradient(s.x - 10, s.y - 12, 4, s.x, s.y, s.r * 0.45);
  g.addColorStop(0, '#fff3c4');
  g.addColorStop(1, s.color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // beacon pulse
  const pulse = 0.35 + 0.3 * Math.sin(time / 300);
  ctx.strokeStyle = `rgba(240, 178, 62, ${pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r + 8 + 6 * Math.sin(time / 300), 0, Math.PI * 2);
  ctx.stroke();
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#5a6274';
  ctx.strokeStyle = '#7c8698';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const n = a.verts.length;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const rr = a.r * a.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a4152';
  ctx.beginPath();
  ctx.arc(-a.r * 0.25, a.r * 0.15, a.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, world, cam, time, ship, target) {
  // nebulae
  for (const nb of world.nebulae) {
    const g = ctx.createRadialGradient(nb.x, nb.y, 0, nb.x, nb.y, nb.r);
    g.addColorStop(0, `rgba(${nb.c}, 0.22)`);
    g.addColorStop(1, `rgba(${nb.c}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(nb.x - nb.r, nb.y - nb.r, nb.r * 2, nb.r * 2);
  }
  // parallax starfield
  world.stars.forEach((layer, li) => {
    const par = 0.25 + li * 0.25;
    const ox = cam.x * (1 - par);
    const oy = cam.y * (1 - par);
    ctx.fillStyle = '#ffffff';
    for (const st of layer) {
      const sx = st.x - ox;
      const sy = st.y - oy;
      if (sx < cam.x - 20 || sx > cam.x + 1300 || sy < cam.y - 20 || sy > cam.y + 740) continue;
      ctx.globalAlpha = st.a * (0.75 + 0.25 * Math.sin(time / 500 + st.tw));
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  // nav line to target
  if (target) {
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(240, 178, 62, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // sites
  for (const s of world.sites) {
    if (s.kind === 'crystal') drawCrystal(ctx, s, time);
    else if (s.kind === 'derelict') drawDerelict(ctx, s, time);
    else drawPlanet(ctx, s, time);
    // depleted marker
    if (s.collected) {
      ctx.fillStyle = 'rgba(120, 220, 140, 0.9)';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓ SALVAGED', s.x, s.y - s.r - 26);
    }
    // name label
    ctx.fillStyle = 'rgba(220, 230, 250, 0.9)';
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name, s.x, s.y - s.r - 10);
    ctx.fillStyle = 'rgba(160, 175, 205, 0.85)';
    ctx.font = '12px "Segoe UI", sans-serif';
    const sub = s.collected ? '' : `${s.resource} ×${s.yield}`;
    if (sub) ctx.fillText(sub, s.x, s.y + s.r + 18);
  }
  drawStation(ctx, world.home, time);
  ctx.fillStyle = 'rgba(240, 178, 62, 0.95)';
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Beacon Station', world.home.x, world.home.y - world.home.r - 10);
  ctx.fillStyle = 'rgba(200, 210, 235, 0.8)';
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.fillText('dock · refuel · deliver', world.home.x, world.home.y + world.home.r + 18);
  // asteroids
  for (const a of world.asteroids) drawAsteroid(ctx, a);
}

export function drawMinimap(ctx, world, ship, target, cam, x, y, w, h) {
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 12, 28, 0.82)';
  ctx.strokeStyle = '#2a3a5e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  // sites
  for (const s of world.sites) {
    ctx.fillStyle = s.collected ? '#4caf6d' : s.color;
    ctx.beginPath();
    ctx.arc(x + s.x * sx, y + s.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // home
  ctx.fillStyle = '#f0b23e';
  ctx.beginPath();
  ctx.arc(x + world.home.x * sx, y + world.home.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  // target
  if (target) {
    ctx.strokeStyle = '#f0b23e';
    ctx.beginPath();
    ctx.arc(x + target.x * sx, y + target.y * sy, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // ship
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + ship.x * sx, y + ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  // view rect (the camera's current window on the world)
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x + cam.x * sx, y + cam.y * sy, 1280 * sx, 720 * sy);
  ctx.restore();
}
