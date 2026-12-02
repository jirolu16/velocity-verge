// Velocity Verge: rival AI.
// Rivals drive the centreline: they look ahead, brake for corners, hold a
// slowly wandering lane, and rubber-band gently toward the player's pace so
// the field stays close for a whole race.
import { PHYSICS } from './config.js';

export function makeRival(spec, index) {
  return {
    spec,
    index,
    s: 0,
    lane: (index % 2 === 0 ? -1 : 1) * (14 + index * 4),
    lanePhase: index * 1.7,
    speed: 0,
    x: 0,
    y: 0,
    angle: 0,
    vx: 0,
    vy: 0,
    condition: 100,
    nitroT: 0,
    shieldT: 0,
    gripT: 0,
    drifting: false,
    offTrack: false,
    shake: 0,
    lap: 1,
    progress: 0,
    finished: false,
    finishTime: null,
    checkpoint: 0,
  };
}

export function stepRival(r, car, track, dt, playerProgress, raceTime) {
  // Corner speed: slow for the bend 120 px ahead, flat-out on straights.
  const corner = track.curvatureAt(car.s, 130);
  const cornerFactor = 1 - Math.min(0.42, corner * 1.15);
  // Rubber band: rivals behind the player gain a little, leaders lose a little.
  const gap = playerProgress - car.progress;
  const band = Math.max(-14, Math.min(16, gap * 0.012));
  let top = PHYSICS.maxSpeed * car.skill * cornerFactor + band;
  top *= 0.72 + 0.28 * (car.condition / 100);
  top = Math.max(150, top);

  const accel = 300;
  if (car.speed < top) car.speed = Math.min(top, car.speed + accel * dt);
  else car.speed = Math.max(top, car.speed - accel * 1.4 * dt);

  car.s += car.speed * dt;
  if (car.s >= track.length) car.s -= track.length;

  // Lane wanders slowly so rivals do not stack on one line.
  const laneTarget = (r.index % 2 === 0 ? -1 : 1) * (16 + 10 * Math.sin(raceTime * 0.35 + r.lanePhase));
  car.lane += (laneTarget - car.lane) * Math.min(1, dt * 0.7);
  const at = track.pointAt(car.s);
  const nx = -Math.sin(at.angle);
  const ny = Math.cos(at.angle);
  const px = at.x + nx * car.lane;
  const py = at.y + ny * car.lane;
  car.vx = (px - car.x) / Math.max(dt, 0.001);
  car.vy = (py - car.y) / Math.max(dt, 0.001);
  car.x = px;
  car.y = py;
  car.angle = at.angle;
  car.d = car.lane;
  if (car.shake > 0) car.shake -= dt * 3;
  return car;
}

// Autopilot for the player car: used by the smoke test (?auto=1) and the
// in-game assist key. Steers toward a point ahead on the centreline.
export function autopilotInput(car, track) {
  const ahead = track.pointAt(car.s + 90);
  const targetAngle = Math.atan2(ahead.y - car.y, ahead.x - car.x);
  let diff = targetAngle - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const corner = track.curvatureAt(car.s, 130);
  return {
    up: () => corner < 0.42 || car.speed < 300,
    down: () => corner >= 0.42 && car.speed > 320,
    left: () => diff < -0.06,
    right: () => diff > 0.06,
  };
}

// A rival's expected top speed on a straight, for the menu's field preview.
export function rivalTopSpeed(spec) {
  return Math.round(PHYSICS.maxSpeed * spec.skill * 0.55);
}
