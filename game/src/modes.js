// Velocity Verge: race modes and the race state machine.
// Grand Prix runs all 3 circuits with championship points; Time Trial is a
// solo best-lap chase against a ghost of your best lap. Laps only count
// after the three checkpoint gates, so cutting a corner cannot skip a lap.
import { CIRCUITS, RIVALS, PLAYER, LAPS, POINTS, PICKUP_SPOTS } from './config.js';
import { buildTrack } from './track.js';
import { makeCar, placeOnGrid, stepPlayer } from './cars.js';
import { makeRival, stepRival } from './ai.js';
import { collideCars, checkPickups } from './physics.js';

const CHECKPOINTS = [0.25, 0.5, 0.75];

export class Race {
  constructor(circuitIdx, mode, gp) {
    this.circuitIdx = circuitIdx;
    this.mode = mode; // 'gp' | 'tt'
    this.gp = gp || null;
    this.track = buildTrack(CIRCUITS[circuitIdx]);
    this.state = 'countdown';
    this.countdownT = 3.2;
    this.lastCount = 4;
    this.raceTime = 0;
    this.lapStart = 0;
    this.bestLap = null;
    this.lastLap = null;
    this.message = '';
    this.messageT = 0;
    this.standings = null;
    this.finishDelay = 0;
    this.ghost = null;
    this.ghostSamples = null;
    this.lapSamples = [];
    this.sampleT = 0;

    this.player = makeCar(PLAYER, true);
    this.cars = [this.player];
    this.rivals = [];
    if (mode === 'gp') {
      RIVALS.forEach((spec, i) => {
        const rival = makeRival(spec, i);
        const car = makeCar(spec, false);
        car.lane = rival.lane;
        this.rivals.push(rival);
        this.cars.push(car);
      });
    }
    // Grid: player at the back, rivals ahead.
    const order = this.cars.slice().reverse();
    order.forEach((car, slot) => placeOnGrid(car, this.track, slot, order.length));
    this.rivals.forEach((r, i) => {
      r.s = this.cars[i + 1].s;
    });
    this.buildPickups();
  }

  buildPickups() {
    this.pickups = PICKUP_SPOTS.map((spot, i) => {
      const at = this.track.pointAt(spot.sFrac * this.track.length);
      const nx = -Math.sin(at.angle);
      const ny = Math.cos(at.angle);
      return {
        type: spot.type,
        s: spot.sFrac * this.track.length,
        x: at.x + nx * spot.lane,
        y: at.y + ny * spot.lane,
        taken: false,
        respawn: 0,
        phase: i * 1.3,
      };
    });
  }

  showMessage(text, dur = 2) {
    this.message = text;
    this.messageT = dur;
  }

  update(dt, input, fx, sound) {
    if (this.messageT > 0) this.messageT -= dt;
    if (this.state === 'countdown') {
      const n = Math.ceil(this.countdownT);
      if (n !== this.lastCount) {
        this.lastCount = n;
        if (sound) sound.countBeep(n === 0);
      }
      this.countdownT -= dt;
      if (this.countdownT <= 0) {
        this.state = 'racing';
        this.showMessage('GO!', 1.2);
        if (sound) sound.countBeep(true);
      }
      return;
    }
    if (this.state === 'finished') {
      this.finishDelay -= dt;
      if (this.finishDelay <= 0 && !this.standings) this.finishRace();
      return;
    }
    if (this.state === 'results') return;

    this.raceTime += dt;
    const player = this.player;

    // Player.
    const prevS = player.s;
    stepPlayer(player, input, dt, this.track, fx);
    this.updateLap(player, prevS);
    if (sound) sound.setEngine(Math.min(1, Math.abs(player.speed) / 430), player.drifting);

    // Rivals.
    this.rivals.forEach((r, i) => {
      const car = this.cars[i + 1];
      if (car.finished) return;
      const rPrevS = car.s;
      stepRival(r, car, this.track, dt, player.progress, this.raceTime);
      this.updateLap(car, rPrevS);
    });

    // Car-to-car contact.
    for (let i = 0; i < this.cars.length; i++) {
      for (let j = i + 1; j < this.cars.length; j++) {
        collideCars(this.cars[i], this.cars[j], fx, sound);
      }
    }

    // Pickups.
    for (const car of this.cars) {
      if (car.finished) continue;
      checkPickups(car, this.pickups, fx, sound);
    }
    for (const p of this.pickups) {
      if (p.taken) {
        p.respawn -= dt;
        if (p.respawn <= 0) p.taken = false;
      }
    }

    // Ghost recording in Time Trial.
    if (this.mode === 'tt') this.recordGhost(dt);

    // Player finished: let the field settle, then show results.
    if (player.finished && !this.standings) {
      this.finishDelay -= dt;
      if (this.finishDelay <= 0) this.finishRace();
    }
  }

  updateLap(car, prevS) {
    const L = this.track.length;
    const cp = CHECKPOINTS[car.checkpoint];
    if (cp !== undefined && prevS < cp * L && car.s >= cp * L) car.checkpoint++;
    if (car.s < 120 && prevS > L - 120) {
      // Crossed the start/finish line.
      if (car.checkpoint >= CHECKPOINTS.length) {
        car.lap++;
        car.checkpoint = 0;
        if (car.isPlayer) this.onPlayerLap();
        if (car.lap > LAPS) {
          car.finished = true;
          car.finishTime = this.raceTime;
          car.lap = LAPS;
          if (car.isPlayer) {
            this.state = 'finished';
            this.finishDelay = 1.6;
            this.showMessage('FINISH!', 2.5);
          }
        }
      }
    }
    car.progress = (car.lap - 1) * L + car.s;
  }

  onPlayerLap() {
    const lapTime = this.raceTime - this.lapStart;
    this.lastLap = lapTime;
    if (this.bestLap === null || lapTime < this.bestLap) {
      this.bestLap = lapTime;
      if (this.mode === 'tt') this.ghostSamples = this.lapSamples.slice();
      this.showMessage('BEST LAP!', 2);
    } else {
      this.showMessage(`LAP ${this.player.lap - 1} - ${lapTime.toFixed(2)}s`, 2);
    }
    if (this.player.lap === LAPS) this.showMessage('FINAL LAP!', 2.5);
    this.lapStart = this.raceTime;
    this.lapSamples = [];
    this.sampleT = 0;
  }

  recordGhost(dt) {
    this.sampleT += dt;
    if (this.sampleT >= 0.1) {
      this.sampleT = 0;
      this.lapSamples.push({
        t: this.raceTime - this.lapStart,
        x: this.player.x,
        y: this.player.y,
        angle: this.player.angle,
      });
    }
    if (this.ghostSamples && this.ghostSamples.length > 1) {
      const t = this.raceTime - this.lapStart;
      const samples = this.ghostSamples;
      let g = samples[samples.length - 1];
      for (let i = 0; i < samples.length - 1; i++) {
        if (samples[i].t <= t && samples[i + 1].t >= t) {
          const a = samples[i];
          const b = samples[i + 1];
          const f = (t - a.t) / Math.max(0.001, b.t - a.t);
          g = { t, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle: a.angle };
          break;
        }
      }
      this.ghost = { ...g, visible: true, color: '#ffffff', dark: '#8a8f96', style: 'stripe', isPlayer: false, nitroT: 0, shieldT: 0, shake: 0 };
    } else {
      this.ghost = null;
    }
  }

  finishRace() {
    const L = this.track.length;
    const finished = this.cars.filter((c) => c.finished).sort((a, b) => (a.finishTime || 0) - (b.finishTime || 0));
    const running = this.cars.filter((c) => !c.finished).sort((a, b) => b.progress - a.progress);
    const order = [...finished, ...running];
    this.standings = order.map((car, i) => {
      const points = this.mode === 'gp' ? POINTS[i] || 0 : 0;
      let total = points;
      if (this.mode === 'gp' && this.gp) {
        this.gp.totals[car.name] = (this.gp.totals[car.name] || 0) + points;
        total = this.gp.totals[car.name];
      }
      return {
        name: car.name,
        isPlayer: car.isPlayer,
        bestLap: car.isPlayer ? this.bestLap : this.estimateBestLap(car),
        lastLap: car.isPlayer ? this.lastLap : null,
        points,
        total,
      };
    });
    this.state = 'results';
    void L;
  }

  estimateBestLap(car) {
    // Rivals never recorded lap times; estimate from their pace.
    const pace = this.raceTime / Math.max(1, (car.lap - 1) + car.s / this.track.length);
    return pace > 0 && isFinite(pace) ? pace : null;
  }
}

export function newChampionship() {
  return { circuitIdx: 0, totals: {}, over: false };
}
