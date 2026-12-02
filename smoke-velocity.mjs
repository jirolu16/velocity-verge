// Smoke test Velocity Verge: menu, start Grand Prix, autopilot a full lap,
// cross the finish line, and confirm zero page errors.
// Usage: node smoke-velocity.mjs <baseUrl>
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://localhost:8080';
const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell',
});
const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});

await page.goto(`${base}/?auto=1&seed=7`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
await page.waitForTimeout(500);
const menuState = await page.evaluate(() => window.__velocity.screen);
console.log('menu screen:', menuState);
await page.locator('#game').screenshot({ path: 'smoke-title.png' });

// Start the Grand Prix with ENTER.
await page.keyboard.press('Enter');
await page.waitForTimeout(500);
let state = await page.evaluate(() => {
  const g = window.__velocity;
  return { screen: g.screen, raceState: g.race && g.race.state, circuit: g.race && g.race.track.def.name };
});
console.log('after start:', JSON.stringify(state));

// Countdown is ~3.2s; then drive. Poll for lap 2 (one lap done) up to 120s.
let lapDone = false;
let finishSeen = false;
for (let i = 0; i < 120; i++) {
  await page.waitForTimeout(1000);
  state = await page.evaluate(() => {
    const g = window.__velocity;
    const r = g.race;
    return {
      screen: g.screen,
      raceState: r && r.state,
      lap: r && r.player.lap,
      s: r && Math.round(r.player.s),
      speed: r && Math.round(r.player.speed),
      raceTime: r && r.raceTime.toFixed(1),
      pos: r && r.cars.slice().sort((a, b) => b.progress - a.progress).indexOf(r.player) + 1,
    };
  });
  if (i % 10 === 0 || state.lap >= 2) console.log(`t+${i + 1}s:`, JSON.stringify(state));
  if (state.lap >= 2 && !lapDone) {
    lapDone = true;
    console.log('LAP 1 COMPLETE');
    await page.locator('#game').screenshot({ path: 'smoke-play.png' });
  }
  if (state.raceState === 'results' || state.screen === 'results') {
    finishSeen = true;
    break;
  }
}
const final = await page.evaluate(() => {
  const g = window.__velocity;
  const r = g.race;
  return {
    screen: g.screen,
    raceState: r && r.state,
    lap: r && r.player.lap,
    bestLap: r && r.bestLap,
    lastLap: r && r.lastLap,
    standings: r && r.standings && r.standings.map((s) => `${s.name}:${s.points}`),
  };
});
console.log('final:', JSON.stringify(final));
console.log('lapDone:', lapDone, 'finishSeen:', finishSeen);
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
if (errors.length) process.exitCode = 1;
if (!lapDone) process.exitCode = 1;
