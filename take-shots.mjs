// Take the 4 staged screenshots of Sunpatch Garden with Playwright.
// Serves game/ on :8080 (node serve.ts), opens each ?shot= state at 1280x800,
// waits for a few frames, checks for console errors, saves JPEG quality 80.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const shots = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url), 'utf8'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', (err) => errors.push(String(err)));

for (const shot of shots) {
  await page.goto('http://localhost:8080/index.html' + shot.query, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'screenshots/' + shot.name, type: 'jpeg', quality: 80 });
  console.log('shot:', shot.name);
}

// Play-test: load the plain game, click Start, plant, water, end a day.
await page.goto('http://localhost:8080/index.html', { waitUntil: 'load' });
await page.waitForTimeout(600);
await page.mouse.click(640, 429); // Start Gardening button
await page.waitForTimeout(400);
await page.mouse.click(400, 250); // plant a radish in bed 1 plot 1 (approx)
await page.waitForTimeout(300);
await page.mouse.click(400, 250); // water it (context click)
await page.waitForTimeout(300);
await page.keyboard.press('Space'); // end day
await page.waitForTimeout(600);
await page.keyboard.press('Digit3'); // select tomato
await page.mouse.click(1120, 32); // End Day button
await page.waitForTimeout(600);
const state = await page.evaluate(() => ({
  screen: Garden.screen, day: Garden.day, coins: Garden.coins,
  plotsPlanted: Garden.plots.filter((p) => p.crop).length,
}));
console.log('playtest state:', JSON.stringify(state));
console.log(errors.length ? 'CONSOLE ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
