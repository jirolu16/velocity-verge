// Velocity Verge: world rendering.
// Everything is drawn from the game's own state: track, dressing, cars,
// pickups, tyre marks and particles, then the time-of-day light.
import { VIEW_W, VIEW_H, PICKUP_TYPES } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawCar(ctx, car, time) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  if (car.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  roundRect(ctx, -17, -9 + 3, 36, 20, 7);
  ctx.fill();
  // Body: nose to the right, silhouette varies by style.
  ctx.fillStyle = car.dark;
  roundRect(ctx, -18, -10, 38, 20, 7);
  ctx.fill();
  ctx.fillStyle = car.color;
  roundRect(ctx, -17, -9, 36, 18, 6);
  ctx.fill();
  // Nose and tail details.
  ctx.fillStyle = car.dark;
  ctx.fillRect(14, -8, 4, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(16, -6, 2, 4);
  ctx.fillRect(16, 2, 2, 4);
  // Windshield and roof.
  ctx.fillStyle = '#10151c';
  roundRect(ctx, -4, -7, 12, 14, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,200,255,0.55)';
  roundRect(ctx, -2, -6, 8, 12, 2);
  ctx.fill();
  // Style: wing, spoiler, or centre stripe.
  if (car.style === 'wing' || car.style === 'spoiler') {
    ctx.fillStyle = car.dark;
    ctx.fillRect(-19, -11, 4, 22);
    ctx.fillStyle = car.color;
    ctx.fillRect(-18, -10, 2, 20);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(-14, -1.5, 30, 3);
  }
  // Wheels.
  ctx.fillStyle = '#0c0e10';
  ctx.fillRect(-12, -12, 8, 4);
  ctx.fillRect(-12, 8, 8, 4);
  ctx.fillRect(8, -12, 8, 4);
  ctx.fillRect(8, 8, 8, 4);
  // Nitro flame.
  if (car.nitroT > 0) {
    ctx.fillStyle = time % 0.2 < 0.1 ? '#ffb703' : '#fb8500';
    ctx.beginPath();
    ctx.moveTo(-18, -5);
    ctx.lineTo(-30 - Math.random() * 8, 0);
    ctx.lineTo(-18, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Shield bubble.
  if (car.shieldT > 0) {
    ctx.strokeStyle = 'rgba(76,201,240,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTrack(ctx, track, time) {
  const def = track.def;
  const pts = track.pts;
  const n = pts.length;

  // Asphalt.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.strokeStyle = def.asphaltEdge;
  ctx.lineWidth = track.width + 8;
  ctx.stroke();
  ctx.strokeStyle = def.asphalt;
  ctx.lineWidth = track.width;
  ctx.stroke();

  // Kerbs: alternating red/white dashes along both edges.
  const half = track.width / 2;
  for (let i = 0; i < n; i += 3) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const red = Math.floor(i / 3) % 2 === 0;
    ctx.fillStyle = red ? def.kerbA || '#e33e2b' : def.kerbB || '#f5f2e8';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(p[0] + nx * side * (half - 2), p[1] + ny * side * (half - 2));
      ctx.rotate(ang);
      ctx.fillRect(-7, -4, 14, 8);
      ctx.restore();
    }
  }

  // Centre dashes.
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.strokeStyle = def.centreLine;
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 26]);
  ctx.globalAlpha = 0.55;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Start / finish: a chequered band across the track at s = 0.
  const at = track.pointAt(0);
  const nx = -Math.sin(at.angle);
  const ny = Math.cos(at.angle);
  const cols = 8;
  const rows = 2;
  const cellW = track.width / cols;
  const cellH = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const along = (r - 0.5) * cellH;
      const across = -track.width / 2 + c * cellW;
      const cx = at.x + Math.cos(at.angle) * along + nx * across;
      const cy = at.y + Math.sin(at.angle) * along + ny * across;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f2e8' : '#14161a';
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(at.angle);
      ctx.fillRect(0, 0, cellH + 1, cellW + 1);
      ctx.restore();
    }
  }
}

function drawDecorations(ctx, track, time) {
  const def = track.def;
  const dec = track.decorations;
  // Grass patches.
  ctx.fillStyle = def.grassDark;
  for (const p of dec.patches) {
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Grandstands: stepped rows with a crowd of dots.
  for (const s of dec.stands) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.fillStyle = '#5d4a33';
    roundRect(ctx, -s.w / 2, -s.h / 2, s.w, s.h, 6);
    ctx.fill();
    ctx.fillStyle = '#e8e2d0';
    roundRect(ctx, -s.w / 2 + 6, -s.h / 2 + 6, s.w - 12, s.h - 12, 4);
    ctx.fill();
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = r % 2 ? '#c94f42' : '#3f6fb5';
      for (let c = 0; c < 12; c++) {
        ctx.beginPath();
        ctx.arc(-s.w / 2 + 14 + c * 11, -s.h / 2 + 14 + r * 13, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  // Trees.
  for (const t of dec.trees) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(t.x + 3, t.y + 4, t.r, t.r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = t.shade > 0.5 ? '#2f7a2a' : '#3c8f33';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.3, t.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickups(ctx, pickups, time) {
  for (const p of pickups) {
    if (p.taken) continue;
    const type = PICKUP_TYPES[p.type];
    const bob = Math.sin(time * 3 + p.phase) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 14 - bob, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = type.dark;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = type.color;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10151c';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type.key, 0, 1);
    ctx.restore();
  }
}

function drawMarksAndParticles(ctx, fx) {
  for (const m of fx.marks) {
    ctx.strokeStyle = `rgba(20, 20, 22, ${0.5 * m.life})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
    ctx.stroke();
  }
  for (const p of fx.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, race, fx, time) {
  const track = race.track;
  const def = track.def;
  const player = race.player;
  const camX = player.x - VIEW_W / 2;
  const camY = player.y - VIEW_H / 2;

  ctx.fillStyle = def.grass;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  if (player.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
  }
  ctx.translate(-camX, -camY);
  drawDecorations(ctx, track, time);
  drawTrack(ctx, track, time);
  drawPickups(ctx, race.pickups, time);
  drawMarksAndParticles(ctx, fx);

  // Ghost of the best lap in Time Trial.
  if (race.ghost && race.ghost.visible) {
    ctx.globalAlpha = 0.45;
    drawCar(ctx, race.ghost, time);
    ctx.globalAlpha = 1;
  }
  // Rivals behind the player first, then the player on top.
  const cars = race.cars.filter((c) => !c.isPlayer);
  for (const c of cars) drawCar(ctx, c, time);
  drawCar(ctx, player, time);
  ctx.restore();

  // Time-of-day light.
  if (def.tint) {
    ctx.fillStyle = def.tint;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Soft vignette so the road reads at the centre of the frame.
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (def.timeOfDay === 'night') {
    // Headlight pool around the player, then the dark beyond it.
    const px = VIEW_W / 2;
    const py = VIEW_H / 2;
    const g = ctx.createRadialGradient(px, py, 60, px, py, 340);
    g.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
    g.addColorStop(0.55, 'rgba(255, 244, 200, 0.05)');
    g.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Headlight beam ahead of the car.
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(player.angle);
    const beam = ctx.createLinearGradient(0, 0, 260, 0);
    beam.addColorStop(0, 'rgba(255, 246, 200, 0.28)');
    beam.addColorStop(1, 'rgba(255, 246, 200, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(260, -70);
    ctx.lineTo(260, 70);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
