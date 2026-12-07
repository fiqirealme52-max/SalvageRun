// ship.js — the Kestrel: thrust-and-drift flight, fuel, hull, and the salvage channel.
export const SHIP = {
  maxSpeed: 300,
  accel: 340,
  damp: 0.9,
  fuelMax: 100,
  hullMax: 100,
  thrustDrain: 1.7,
  salvageTime: 1.4,
  salvageRange: 130,
};

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    thrusting: false,
    salvage: null, // { site, progress }
    refueling: false,
    invuln: 0,
    flame: 0,
  };
}

export function resetShip(ship, x, y) {
  ship.x = x;
  ship.y = y;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = -Math.PI / 2;
  ship.fuel = SHIP.fuelMax;
  ship.hull = SHIP.hullMax;
  ship.salvage = null;
  ship.refueling = false;
  ship.invuln = 0;
  ship.flame = 0;
}

export function updateShip(ship, input, dt, world, onEvent) {
  ship.invuln = Math.max(0, ship.invuln - dt);
  ship.flame = Math.max(0, ship.flame - dt * 3);
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  ship.thrusting = false;
  if ((ax !== 0 || ay !== 0) && ship.fuel > 0) {
    const len = Math.hypot(ax, ay);
    const nx = ax / len;
    const ny = ay / len;
    ship.vx += nx * SHIP.accel * dt;
    ship.vy += ny * SHIP.accel * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustDrain * dt);
    ship.thrusting = true;
    ship.flame = 1;
    if (Math.random() < dt * 6) onEvent('thrust');
  }
  // drag + speed cap
  const dampF = Math.exp(-SHIP.damp * dt);
  ship.vx *= dampF;
  ship.vy *= dampF;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // world bounds: soft bounce
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 3170) { ship.x = 3170; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 2370) { ship.y = 2370; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // asteroids: move + collide
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.vr * dt;
    if (a.x < 20 || a.x > 3180) a.vx *= -1;
    if (a.y < 20 || a.y > 2380) a.vy *= -1;
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.r + 14 && ship.invuln <= 0) {
      ship.hull = Math.max(0, ship.hull - 8);
      ship.invuln = 1.2;
      // bounce off
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx = nx * 220;
      ship.vy = ny * 220;
      onEvent('damage', 8);
    }
  }
  // planets: gentle push-out so the ship cannot fly through them
  for (const s of world.sites) {
    const d = Math.hypot(ship.x - s.x, ship.y - s.y);
    if (d < s.r + 12 && d > 0.01) {
      const nx = (ship.x - s.x) / d;
      const ny = (ship.y - s.y) / d;
      ship.x = s.x + nx * (s.r + 12);
      ship.y = s.y + ny * (s.r + 12);
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= dot * nx * 1.4;
        ship.vy -= dot * ny * 1.4;
      }
    }
  }
}

export function nearestSite(ship, world) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    if (s.collected) continue;
    const d = Math.hypot(ship.x - s.x, ship.y - s.y) - s.r;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return { site: best, dist: bestD };
}

export function nearHome(ship, world) {
  return Math.hypot(ship.x - world.home.x, ship.y - world.home.y) - world.home.r;
}

export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // engine flame
  if (ship.thrusting && ship.flame > 0) {
    const fl = 16 + Math.random() * 10;
    const g = ctx.createLinearGradient(0, 10, 0, 10 + fl);
    g.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
    g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + fl);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // hull: a salvage tug silhouette
  ctx.fillStyle = '#d8dee9';
  ctx.strokeStyle = '#f0b23e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 8);
  ctx.lineTo(6, 14);
  ctx.lineTo(-6, 14);
  ctx.lineTo(-11, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // cockpit
  ctx.fillStyle = '#39c5d8';
  ctx.beginPath();
  ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // salvage claw
  ctx.strokeStyle = '#e07840';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.lineTo(-13, 20);
  ctx.moveTo(8, 12);
  ctx.lineTo(13, 20);
  ctx.stroke();
  ctx.restore();
  // invulnerability blink
  if (ship.invuln > 0 && Math.floor(time / 120) % 2 === 0) {
    ctx.strokeStyle = 'rgba(255, 80, 80, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  // salvage progress ring
  if (ship.salvage) {
    const p = ship.salvage.progress / SHIP.salvageTime;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7be495';
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 32, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#eafff0';
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SALVAGING…', ship.x, ship.y + 52);
  }
}
