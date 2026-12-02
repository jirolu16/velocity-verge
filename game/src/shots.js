// Velocity Verge: screenshot staging.
// ?shot=<scene>&seed=<n> builds a frozen mid-game frame through the game's
// own systems, so each screenshot is a real render of the game itself.
import { RIVALS } from './config.js';
import { Race } from './modes.js';

function placeCarAt(car, race, sFrac, lane, speed) {
  const s = sFrac * race.track.length;
  const at = race.track.pointAt(s);
  const nx = -Math.sin(at.angle);
  const ny = Math.cos(at.angle);
  car.x = at.x + nx * lane;
  car.y = at.y + ny * lane;
  car.angle = at.angle;
  car.s = s;
  car.d = lane;
  car.speed = speed;
  car.vx = Math.cos(at.angle) * speed;
  car.vy = Math.sin(at.angle) * speed;
  car.progress = (car.lap - 1) * race.track.length + s;
}

function finishRaceState(race, playerPos) {
  // Fabricate a finished race: rivals ordered by pace, player at playerPos.
  race.state = 'results';
  const rows = [];
  const names = RIVALS.map((r) => r.name);
  const order = names.slice();
  order.splice(playerPos - 1, 0, 'J12O');
  const base = 46.4;
  order.forEach((name, i) => {
    const isPlayer = name === 'J12O';
    rows.push({
      name,
      isPlayer,
      bestLap: base + i * 0.9 + (isPlayer ? 0.35 : 0),
      lastLap: base + i * 1.1,
      points: [10, 8, 6, 5, 4, 3, 2][i] || 0,
      total: [10, 8, 6, 5, 4, 3, 2][i] || 0,
    });
  });
  race.standings = rows;
  race.bestLap = 47.1;
  race.lastLap = 48.3;
  race.raceTime = 142.8;
}

export function stageShot(scene, seed) {
  // The seed nudges the pack's spacing so a re-stage never looks identical.
  const jitter = ((seed % 5) - 2) * 0.004;
  if (scene === 'race') {
    const race = new Race(0, 'gp', null);
    race.state = 'racing';
    race.raceTime = 96.4;
    race.lapStart = 48.9;
    race.bestLap = 47.2;
    race.lastLap = 48.1;
    race.player.lap = 2;
    race.player.checkpoint = 2;
    placeCarAt(race.player, race, 0.36, -14, 335);
    race.cars.slice(1).forEach((car, i) => {
      const sFrac = [0.375, 0.355, 0.39, 0.34, 0.365, 0.33][i] + jitter;
      const lane = [18, -30, 26, -8, 30, -22][i];
      car.lap = 2;
      car.checkpoint = 2;
      placeCarAt(car, race, sFrac, lane, 315 - i * 8);
    });
    race.showMessage('', 0);
    return { race, frozen: true };
  }

  if (scene === 'night') {
    const race = new Race(2, 'gp', null);
    race.state = 'racing';
    race.raceTime = 41.2;
    race.lapStart = 0;
    race.bestLap = null;
    race.lastLap = null;
    race.player.lap = 1;
    placeCarAt(race.player, race, 0.55, 8, 268);
    race.cars.slice(1).forEach((car, i) => {
      const sFrac = [0.565, 0.54, 0.58, 0.53, 0.575, 0.52][i];
      const lane = [20, -18, -28, 24, -6, 30][i];
      car.lap = 1;
      placeCarAt(car, race, sFrac, lane, 250 - i * 6);
    });
    return { race, frozen: true };
  }

  if (scene === 'timetrial') {
    const race = new Race(0, 'tt', null);
    race.state = 'racing';
    race.raceTime = 93.6;
    race.lapStart = 46.8;
    race.bestLap = 46.8;
    race.lastLap = 47.5;
    race.player.lap = 2;
    race.player.checkpoint = 1;
    placeCarAt(race.player, race, 0.48, 10, 342);
    // Ghost of the best lap, clearly ahead on the same straight.
    const g = race.track.pointAt(0.497 * race.track.length);
    race.ghost = {
      x: g.x,
      y: g.y,
      angle: g.angle,
      visible: true,
      color: '#ffffff',
      dark: '#8a8f96',
      style: 'stripe',
      isPlayer: false,
      nitroT: 0,
      shieldT: 0,
      shake: 0,
    };
    return { race, frozen: true };
  }

  if (scene === 'results') {
    const race = new Race(0, 'gp', { totals: {}, over: false });
    finishRaceState(race, 2);
    return { race, frozen: true };
  }

  return null;
}
