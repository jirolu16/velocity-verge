// Velocity Verge: car entities and the player's arcade physics.
// A velocity model: forward drive with lateral grip, so hard steering at
// speed slides the tail out and leaves tyre marks instead of snapping.
import { PHYSICS } from './config.js';

export function makeCar(spec, isPlayer) {
  return {
    name: spec.name,
    color: spec.color,
    dark: spec.dark,
    style: spec.style || 'spoiler',
    skill: spec.skill || 1,
    isPlayer: !!isPlayer,
    x: 0,
    y: 0,
    angle: 0,
    vx: 0,
    vy: 0,
    speed: 0, // forward speed along the car's heading
    s: 0, // distance along the track
    d: 0, // lateral offset from the centreline
    lap: 1,
    progress: 0, // (lap - 1) * length + s
    finished: false,
    finishTime: null,
    condition: 100,
    nitroT: 0,
    shieldT: 0,
    gripT: 0,
    drifting: false,
    offTrack: false,
    shake: 0,
    lane: 0,
    checkpoint: 0,
  };
}

export function placeOnGrid(car, track, slot, totalSlots) {
  // Grid: two columns behind the start line, player at the back.
  const row = Math.floor(slot / 2);
  const col = slot % 2;
  const s = track.length - 26 - row * 34;
  const at = track.pointAt(s);
  const nx = -Math.sin(at.angle);
  const ny = Math.cos(at.angle);
  const lane = col === 0 ? -22 : 22;
  car.x = at.x + nx * lane;
  car.y = at.y + ny * lane;
  car.angle = at.angle;
  car.vx = 0;
  car.vy = 0;
  car.speed = 0;
  car.s = s;
  car.d = lane;
  car.lap = 1;
  car.progress = s;
  car.finished = false;
  car.finishTime = null;
  car.condition = 100;
  car.checkpoint = 0;
  return car;
}

export function stepPlayer(car, input, dt, track, fx) {
  const P = PHYSICS;
  const fwdX = Math.cos(car.angle);
  const fwdY = Math.sin(car.angle);
  const rightX = -fwdY;
  const rightY = fwdX;

  let vF = car.vx * fwdX + car.vy * fwdY;
  let vL = car.vx * rightX + car.vy * rightY;

  const gripNow = car.gripT > 0 ? P.grip * 1.55 : P.grip;
  const steering = (input.left() ? -1 : 0) + (input.right() ? 1 : 0);
  const speed01 = Math.min(1, Math.abs(vF) / P.maxSpeed);
  const wantDrift = steering !== 0 && Math.abs(vF) > 250;
  const grip = car.offTrack ? P.offTrackGrip : wantDrift ? P.driftGrip : gripNow;
  car.drifting = wantDrift && Math.abs(vL) > 30;

  // Steering: sharper at low speed, gentler flat-out.
  const steerAuthority = (1.25 - 0.75 * speed01) * (vF < 0 ? -1 : 1);
  car.angle += steering * P.steerRate * steerAuthority * dt * Math.min(1, Math.abs(vF) / 90 + 0.15);

  // Throttle / brake / reverse.
  let top = P.maxSpeed * (0.72 + 0.28 * (car.condition / 100));
  if (car.nitroT > 0) top += P.nitroBoost;
  if (car.offTrack) top = Math.min(top, P.offTrackMax);
  if (input.up()) {
    vF += P.accel * dt * (car.offTrack ? 0.55 : 1);
    if (vF > top) vF = Math.max(top, vF - P.accel * 2 * dt);
  } else if (input.down()) {
    if (vF > 12) vF -= P.brake * dt;
    else vF = Math.max(-P.reverseMax, vF - P.accel * 0.7 * dt);
  } else {
    // Coast: rolling drag.
    vF -= vF * 0.35 * dt;
  }
  // Air drag near the top end.
  vF -= vF * Math.abs(vF) * 0.00012 * dt;

  // Lateral grip bleeds the slide away; drifting keeps some of it.
  const bleed = Math.exp(-grip * dt);
  vL *= bleed;
  if (wantDrift && Math.abs(vL) < 120) {
    vL += steering * 46 * dt * speed01;
  }

  // Recompose velocity in world space.
  const nFwdX = Math.cos(car.angle);
  const nFwdY = Math.sin(car.angle);
  const nRightX = -nFwdY;
  const nRightY = nFwdX;
  car.vx = nFwdX * vF + nRightX * vL;
  car.vy = nFwdY * vF + nRightY * vL;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = vF;

  // Track position, off-track state, dust and tyre marks.
  const proj = track.project(car.x, car.y);
  car.s = proj.s;
  car.d = proj.d;
  car.offTrack = Math.abs(proj.d) > track.width / 2 + 6;
  if (car.offTrack && Math.abs(vF) > 120 && fx) {
    fx.dust(car.x, car.y, 1);
  }
  if (car.drifting && fx) {
    fx.tyreMark(car, nRightX, nRightY);
  }

  if (car.nitroT > 0) car.nitroT -= dt;
  if (car.shieldT > 0) car.shieldT -= dt;
  if (car.gripT > 0) car.gripT -= dt;
  if (car.shake > 0) car.shake -= dt * 3;

  return car;
}

// Put a car back on the centreline at its current progress, facing forward.
// Used after a hard shunt off the circuit.
export function resetToCentreline(car, track) {
  const at = track.pointAt(car.s);
  car.x = at.x;
  car.y = at.y;
  car.angle = at.angle;
  car.vx = 0;
  car.vy = 0;
  car.speed = 0;
  car.d = 0;
  return car;
}
