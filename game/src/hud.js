// Velocity Verge: HUD, menus and results.
// Canvas-drawn interface: lap, speed, position, times, minimap, messages,
// the title menu and the results screen.
import { VIEW_W, VIEW_H, LAPS, MODE_NAMES, kmh, formatTime } from './config.js';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(12, 16, 22, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function positionOf(race, car) {
  // Finished cars rank ahead of running ones, by finish time.
  const finished = race.cars.filter((c) => c.finished).sort((a, b) => (a.finishTime || 0) - (b.finishTime || 0));
  const running = race.cars.filter((c) => !c.finished).sort((a, b) => b.progress - a.progress);
  const sorted = [...finished, ...running];
  return sorted.indexOf(car) + 1;
}

export function drawHUD(ctx, race, time) {
  const player = race.player;
  const pos = positionOf(race, player);
  const total = race.cars.length;

  // Top-left: lap, position, circuit.
  panel(ctx, 12, 12, 244, 86);
  text(ctx, race.track.def.name.toUpperCase(), 26, 38, 15, '#ffd23f');
  text(ctx, `LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 26, 64, 22, '#ffffff');
  text(ctx, `POS ${pos}/${total}`, 158, 64, 20, pos === 1 ? '#2fd673' : '#ffffff');
  text(ctx, MODE_NAMES[race.mode], 26, 88, 12, '#b9c2cc');

  // Top-right: speed.
  panel(ctx, VIEW_W - 172, 12, 160, 86);
  text(ctx, String(kmh(player.speed)), VIEW_W - 92, 66, 38, '#ffffff', 'center');
  text(ctx, 'km/h', VIEW_W - 92, 88, 12, '#b9c2cc', 'center');

  // Top-centre: race time, best and last lap.
  panel(ctx, VIEW_W / 2 - 130, 12, 260, 66);
  text(ctx, formatTime(race.raceTime), VIEW_W / 2, 38, 20, '#ffffff', 'center');
  text(ctx, `BEST ${formatTime(race.bestLap)}   LAST ${formatTime(race.lastLap)}`, VIEW_W / 2, 62, 12, '#b9c2cc', 'center');

  // Bottom-left: condition and active effects.
  panel(ctx, 12, VIEW_H - 58, 210, 46);
  text(ctx, 'CONDITION', 26, VIEW_H - 36, 11, '#b9c2cc');
  ctx.fillStyle = '#222a33';
  ctx.beginPath();
  ctx.roundRect(108, VIEW_H - 46, 100, 12, 6);
  ctx.fill();
  ctx.fillStyle = player.condition > 60 ? '#2fd673' : player.condition > 35 ? '#ffd23f' : '#e74c3c';
  ctx.beginPath();
  ctx.roundRect(108, VIEW_H - 46, Math.max(6, 100 * (player.condition / 100)), 12, 6);
  ctx.fill();
  let ex = 26;
  const effects = [];
  if (player.nitroT > 0) effects.push(['NITRO', '#ff9f1c']);
  if (player.shieldT > 0) effects.push(['SHIELD', '#4cc9f0']);
  if (player.gripT > 0) effects.push(['GRIP', '#c77dff']);
  for (const [label, color] of effects) {
    text(ctx, label, 232 + ex, VIEW_H - 30, 12, color);
    ex += 62;
  }

  // Minimap, bottom-right.
  drawMinimap(ctx, race);

  // Centre messages.
  if (race.state === 'countdown') {
    const n = Math.ceil(race.countdownT);
    const label = n > 0 ? String(n) : 'GO!';
    ctx.font = 'bold 92px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(12,16,22,0.85)';
    ctx.strokeText(label, VIEW_W / 2, VIEW_H / 2 - 40);
    ctx.fillStyle = n > 0 ? '#ffd23f' : '#2fd673';
    ctx.fillText(label, VIEW_W / 2, VIEW_H / 2 - 40);
  } else if (race.messageT > 0) {
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(12,16,22,0.85)';
    ctx.strokeText(race.message, VIEW_W / 2, 130);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(race.message, VIEW_W / 2, 130);
  }
  if (race.state === 'finished') {
    text(ctx, 'RACE COMPLETE - press ENTER for results', VIEW_W / 2, VIEW_H - 84, 16, '#ffffff', 'center');
  }
}

function drawMinimap(ctx, race) {
  const track = race.track;
  const dec = track.decorations.bounds;
  const boxX = VIEW_W - 204;
  const boxY = VIEW_H - 148;
  const boxW = 192;
  const boxH = 136;
  panel(ctx, boxX, boxY, boxW, boxH);
  const scale = Math.min((boxW - 24) / (dec.maxX - dec.minX), (boxH - 24) / (dec.maxY - dec.minY));
  const ox = boxX + 12 - dec.minX * scale;
  const oy = boxY + 12 - dec.minY * scale;
  const px = (x) => ox + x * scale;
  const py = (y) => oy + y * scale;
  ctx.beginPath();
  ctx.moveTo(px(track.pts[0][0]), py(track.pts[0][1]));
  for (const p of track.pts) ctx.lineTo(px(p[0]), py(p[1]));
  ctx.closePath();
  ctx.strokeStyle = '#8b939e';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#f5f2e8';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Start line tick.
  const at = track.pointAt(0);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(px(at.x), py(at.y), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const c of race.cars) {
    ctx.fillStyle = c.isPlayer ? '#2fd673' : c.color;
    ctx.beginPath();
    ctx.arc(px(c.x), py(c.y), c.isPlayer ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (c.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  text(ctx, race.track.def.name, boxX + boxW / 2, boxY + boxH - 6, 10, '#b9c2cc', 'center');
}

export function drawMenu(ctx, game, time) {
  const { menu } = game;
  ctx.fillStyle = '#101820';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sky band and title.
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, '#1c2b3a');
  grad.addColorStop(1, '#101820');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, 300);
  text(ctx, 'VELOCITY VERGE', VIEW_W / 2, 92, 58, '#ffd23f', 'center');
  text(ctx, '3 circuits - 6 rivals - 3 laps - 4 pickups - 2 modes', VIEW_W / 2, 128, 18, '#ffffff', 'center');
  text(ctx, 'A top-down circuit racer. Out-brake them, grab the pickups, take the flag.', VIEW_W / 2, 154, 14, '#b9c2cc', 'center');

  // Mode buttons.
  menu.buttons = [];
  const modes = [
    ['gp', 'GRAND PRIX', 'Championship over all 3 circuits - points decide it'],
    ['tt', 'TIME TRIAL', 'Solo best-lap chase against your own ghost'],
  ];
  modes.forEach(([id, label, sub], i) => {
    const x = 150 + i * 340;
    const y = 190;
    const w = 320;
    const h = 78;
    const active = menu.mode === id;
    ctx.fillStyle = active ? '#ffd23f' : 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, label, x + w / 2, y + 32, 22, active ? '#101820' : '#ffffff', 'center');
    text(ctx, sub, x + w / 2, y + 56, 11, active ? '#3a3410' : '#b9c2cc', 'center');
    menu.buttons.push({ id: `mode:${id}`, x, y, w, h });
  });

  // Circuit cards.
  game.circuits.forEach((def, i) => {
    const x = 110 + i * 260;
    const y = 296;
    const w = 240;
    const h = 110;
    const active = menu.circuit === i;
    ctx.fillStyle = active ? 'rgba(255,210,63,0.22)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd23f' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();
    text(ctx, def.name, x + w / 2, y + 34, 20, '#ffffff', 'center');
    text(ctx, def.sub, x + w / 2, y + 58, 12, '#b9c2cc', 'center');
    text(ctx, def.timeOfDay.toUpperCase(), x + w / 2, y + 82, 11, def.accent, 'center');
    menu.buttons.push({ id: `circuit:${i}`, x, y, w, h });
  });

  // Start button.
  const sx = VIEW_W / 2 - 150;
  const sy = 438;
  const pulse = 0.85 + 0.15 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(47, 214, 115, ${pulse})`;
  ctx.beginPath();
  ctx.roundRect(sx, sy, 300, 56, 12);
  ctx.fill();
  text(ctx, 'START RACE  (ENTER)', VIEW_W / 2, sy + 36, 20, '#101820', 'center');
  menu.buttons.push({ id: 'start', x: sx, y: sy, w: 300, h: 56 });

  text(ctx, 'Drive: Arrow keys or WASD - brake into corners, drift with hard steering', VIEW_W / 2, 530, 13, '#b9c2cc', 'center');
  text(ctx, 'Pickups: N nitro - S shield - R repair - G grip   |   O autopilot assist - M mute', VIEW_W / 2, 552, 13, '#b9c2cc', 'center');
}

export function drawResults(ctx, race, gp) {
  panel(ctx, 130, 60, VIEW_W - 260, VIEW_H - 120, 0.92);
  const title = race.mode === 'gp' ? `GRAND PRIX - ${race.track.def.name}` : `TIME TRIAL - ${race.track.def.name}`;
  text(ctx, title, VIEW_W / 2, 108, 24, '#ffd23f', 'center');
  text(ctx, race.mode === 'gp' ? 'STANDINGS - POINTS AFTER THIS RACE' : 'BEST LAPS', VIEW_W / 2, 134, 13, '#b9c2cc', 'center');
  const rows = race.standings;
  const y0 = 168;
  rows.forEach((row, i) => {
    const y = y0 + i * 38;
    const isPlayer = row.isPlayer;
    ctx.fillStyle = isPlayer ? 'rgba(47,214,115,0.18)' : i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.0)';
    ctx.fillRect(150, y - 24, VIEW_W - 300, 34);
    text(ctx, `${i + 1}`, 170, y, 18, isPlayer ? '#2fd673' : '#ffffff');
    text(ctx, row.name, 210, y, 18, isPlayer ? '#2fd673' : '#ffffff');
    text(ctx, `BEST ${formatTime(row.bestLap)}`, 480, y, 14, '#b9c2cc');
    if (race.mode === 'gp') {
      text(ctx, `${row.points} PTS`, 640, y, 16, '#ffd23f');
      text(ctx, `TOTAL ${row.total}`, 730, y, 14, '#ffffff');
    } else {
      text(ctx, `LAST ${formatTime(row.lastLap)}`, 640, y, 14, '#b9c2cc');
    }
  });
  const foot = gp && gp.over
    ? 'CHAMPIONSHIP COMPLETE - press ENTER for the menu'
    : race.mode === 'gp'
      ? 'Press ENTER for the next circuit'
      : 'Press ENTER for the menu';
  text(ctx, foot, VIEW_W / 2, VIEW_H - 84, 15, '#ffffff', 'center');
}
