// Capture Velocity Verge's staged scenes as JPEG screenshots for the entry.
// Usage: node shoot-velocity.mjs <baseUrl> <outDir>
// Scenes come from shots.json; each is a real render of the game's own code.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:8080';
const outDir = process.argv[3] ?? 'screenshots';
mkdirSync(outDir, { recursive: true });
const shots = JSON.parse(readFileSync('shots.json', 'utf8'));

const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell',
});
const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
page.on('pageerror', (err) => console.error('PAGE ERROR:', err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('CONSOLE:', msg.text());
});
for (const shot of shots) {
  await page.goto(`${base}/${shot.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
  await page.waitForTimeout(400);
  const png = `${outDir}/${shot.name}.png`;
  await page.locator('#game').screenshot({ path: png });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', `${outDir}/${shot.name}`]);
  console.log('shot', shot.name);
}
await browser.close();
