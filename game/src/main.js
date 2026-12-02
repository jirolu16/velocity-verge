// Velocity Verge: entry point and game loop.
// Owns the canvas, the frame loop, menus, effects, and the ?shot= staging
// hook the screenshots use. No network requests, ever.
import { VIEW_W, VIEW_H, CIRCUITS } from './config.js';
import { createInput } from './input.js';
import { SoundEngine } from './sound.js';
import { Race, newChampionship } from './modes.js';
import { drawWorld } from './render.js';
import { drawHUD, drawMenu, drawResults } from './hud.js';
import { stageShot } from './shots.js';
import { autopilotInput } from './ai.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const autoParam = params.get('auto') === '1';

const input = createInput(canvas);
const sound = new SoundEngine();

// Visual effects: tyre marks, dust and sparks, all fading with time.
const fx = {
  marks: [],
  particles: [],
  dust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        r: 3 + Math.random() * 5,
        life: 0.7,
        color: 'rgba(190, 175, 140, 0.8)',
      });
    }
  },
  tyreMark(car, rx, ry) {
    const bx = car.x - Math.cos(car.angle) * 12;
    const by = car.y - Math.sin(car.angle) * 12;
    const m = {
      x1: bx + rx * 8,
      y1: by + ry * 8,
      x2: bx + rx * 8 - car.vx * 0.03,
      y2: by + ry * 8 - car.vy * 0.03,
      life: 1,
    };
    this.marks.push(m);
    if (this.marks.length > 420) this.marks.shift();
  },
  sparks(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x,
        y,
        r: 1.5 + Math.random() * 2,
        life: 0.5,
        color: '#ffd23f',
      });
    }
  },
  ring(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.particles.push({
        x: x + Math.cos(a) * 10,
        y: y + Math.sin(a) * 10,
        r: 2.5,
        life: 0.6,
        color,
      });
    }
  },
  update(dt) {
    for (const m of this.marks) m.life -= dt * 0.12;
    this.marks = this.marks.filter((m) => m.life > 0);
    for (const p of this.particles) p.life -= dt * 1.6;
    this.particles = this.particles.filter((p) => p.life > 0);
  },
};

const game = {
  screen: 'menu', // menu | race | results
  menu: { mode: 'gp', circuit: 0, buttons: [] },
  circuits: CIRCUITS,
  race: null,
  gp: null,
  autopilot: autoParam,
  frozen: false,
  muted: false,
  time: 0,
};

function startRace() {
  sound.ensure();
  if (game.menu.mode === 'gp') {
    game.gp = newChampionship();
    game.race = new Race(0, 'gp', game.gp);
  } else {
    game.gp = null;
    game.race = new Race(game.menu.circuit, 'tt', null);
  }
  game.screen = 'race';
}

function nextStep() {
  // ENTER on the results screen: next Grand Prix circuit, or back to menu.
  if (game.race.mode === 'gp' && game.gp) {
    if (game.gp.circuitIdx < 2) {
      game.gp.circuitIdx++;
      game.race = new Race(game.gp.circuitIdx, 'gp', game.gp);
      game.screen = 'race';
      return;
    }
    game.gp.over = true;
  }
  game.screen = 'menu';
}

function handleMenuClick(click) {
  if (!click) return;
  for (const b of game.menu.buttons) {
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      if (b.id === 'start') startRace();
      else if (b.id.startsWith('mode:')) game.menu.mode = b.id.slice(5);
      else if (b.id.startsWith('circuit:')) game.menu.circuit = Number(b.id.slice(8));
      return;
    }
  }
}

function step(dt) {
  game.time += dt;
  fx.update(dt);

  if (input.wasPressed('KeyM')) {
    game.muted = !game.muted;
    sound.muted = game.muted;
    if (game.muted) sound.silence();
  }
  if (input.wasPressed('KeyO')) game.autopilot = !game.autopilot;

  if (game.screen === 'menu') {
    handleMenuClick(input.consumeClick());
    if (input.wasPressed('Enter')) startRace();
    return;
  }

  const race = game.race;
  if (!race) return;

  if (input.wasPressed('Enter') && race.state === 'results') {
    nextStep();
    return;
  }
  if (game.frozen) return;

  let drive = input;
  if (game.autopilot && race.state === 'racing') {
    drive = autopilotInput(race.player, race.track);
  }
  race.update(dt, drive, fx, sound);
  if (race.state === 'results') game.screen = 'results';
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'menu') {
    drawMenu(ctx, game, game.time);
    return;
  }
  const race = game.race;
  if (!race) return;
  drawWorld(ctx, race, fx, game.time);
  if (race.state === 'results') drawResults(ctx, race, game.gp);
  else drawHUD(ctx, race, game.time);
}

// Screenshot staging: freeze a real mid-game frame.
const shotScene = params.get('shot');
if (shotScene) {
  const staged = stageShot(shotScene, seed);
  if (staged) {
    game.race = staged.race;
    game.frozen = staged.frozen;
    game.screen = staged.race.state === 'results' ? 'results' : 'race';
    game.gp = staged.race.gp || null;
  }
}

let last = performance.now();
let readySent = false;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  step(dt);
  render();
  input.endFrame();
  if (!readySent) {
    readySent = true;
    window.__ready = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug handle for the smoke test.
window.__velocity = game;
