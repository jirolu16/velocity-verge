// Velocity Verge: collisions between cars and pickup collection.
// Cars are circles for contact; a hit costs speed and condition, and a
// shield turns the hit into a harmless bounce.
import { PICKUP_TYPES, PHYSICS } from './config.js';

const CAR_RADIUS = 17;

export function collideCars(a, b, fx, sound) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.001;
  const min = CAR_RADIUS * 2;
  if (dist >= min) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = min - dist;
  // Push both cars apart, the lighter shove going to the other car.
  a.x -= nx * overlap * 0.5;
  a.y -= ny * overlap * 0.5;
  b.x += nx * overlap * 0.5;
  b.y += ny * overlap * 0.5;
  const relSpeed = Math.abs((a.vx - b.vx) * nx + (a.vy - b.vy) * ny);
  if (relSpeed < 30) return true;
  const aShielded = a.shieldT > 0;
  const bShielded = b.shieldT > 0;
  if (!aShielded) {
    a.speed *= 0.82;
    a.vx *= 0.82;
    a.vy *= 0.82;
    a.condition = Math.max(55, a.condition - 7);
    a.shake = 0.5;
  }
  if (!bShielded) {
    b.speed *= 0.82;
    b.vx *= 0.82;
    b.vy *= 0.82;
    if (!b.isPlayer) b.condition = Math.max(55, b.condition - 7);
    b.shake = 0.5;
  }
  if (fx) fx.sparks((a.x + b.x) / 2, (a.y + b.y) / 2, 6);
  if (sound && (a.isPlayer || b.isPlayer)) sound.thud();
  return true;
}

export function checkPickups(car, pickups, fx, sound) {
  for (const p of pickups) {
    if (p.taken) continue;
    const dx = car.x - p.x;
    const dy = car.y - p.y;
    if (dx * dx + dy * dy < 30 * 30) {
      p.taken = true;
      p.respawn = 8;
      applyPickup(car, p.type);
      if (fx) fx.ring(p.x, p.y, PICKUP_TYPES[p.type].color);
      if (sound && car.isPlayer) sound.chime();
      return p.type;
    }
  }
  return null;
}

export function applyPickup(car, type) {
  if (type === 'nitro') car.nitroT = PHYSICS.nitroTime;
  else if (type === 'shield') car.shieldT = PHYSICS.shieldTime;
  else if (type === 'repair') car.condition = 100;
  else if (type === 'grip') car.gripT = PHYSICS.gripTime;
}

// Centre distance between two cars, for the HUD's gap readout and tests.
export function carGap(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
