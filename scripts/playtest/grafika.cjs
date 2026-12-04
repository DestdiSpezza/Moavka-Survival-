// Playtest atmosféry (ADR-039): denní doba, déšť, výfuky a prach, HUD.
// Spuštění: npm run build && node scripts/playtest/grafika.cjs ; snímky v playtest-out/grafika/.
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'playtest-out', 'grafika');
require('node:fs').mkdirSync(OUT, { recursive: true });
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', '4191', '--strictPort'], { cwd: ROOT, stdio: 'ignore', shell: true });
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://localhost:4191/')).ok) break; } catch {} await sleep(200); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  const G = (fn, a) => page.evaluate(fn, a);
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
  const press = async (k, ms = 320) => { await page.keyboard.press(k); await sleep(ms); };
  // Hra začíná v 16:00, 1 s = 2 herní minuty, den = 720 s.
  const at = (hour) => G((h) => { const g = window.__game.scene.getScene('Game'); g.gangs.elapsed = ((((h * 60 - 960) / 2) % 720) + 720) % 720; }, hour);
  try {
    await page.goto('http://localhost:4191/');
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    await G(() => localStorage.setItem('survive-moravka-save-v1', JSON.stringify({ version: 2, area: 'moravka', unlocked: ['moravka'], money: 900, score: 0, areaScore: {}, respect: {}, hideouts: [], health: 100, armor: 0, clock: 0, tutorial: [],
      arsenal: { owned: ['fists'], current: 'fists', ammo: { fists: 0, bat: 0, pistol: 0, shotgun: 0, smg: 0, caj: 0 } }, hero: { gender: 'm', name: 'Pepa' },
      story: { act: 1, mission: '', introDone: true, flags: ['enteredPub', 'pubEntryDone'], rel: {}, known: [], counts: { karelSeed: 1 }, job: '' } })));
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    await sleep(300); await press('KeyS', 150); await press('Enter', 150);
    await page.waitForFunction(() => window.__game.scene.getScene('Game')?.sys.isActive() && window.__game.scene.getScene('Game').story);
    await sleep(1500);
    await G(() => { window.__game.scene.getScene('Game').police.update = () => {}; });
    for (const [h, n] of [[12, '01-poledne'], [17, '02-zlata-hodina'], [19, '03-zapad'], [23, '04-noc'], [6, '05-rano']]) {
      await at(h); await sleep(700); await shot(n);
    }
    await at(12);
    await G(() => { window.__game.scene.getScene('Game').rainOverride = 1; });
    await sleep(1500); await shot('06-dest');
    await G(() => { window.__game.scene.getScene('Game').rainOverride = 0; });
    // Jízda: nejbližší auto, plyn, snímek s výfukem a prachem.
    await G(() => { const g = window.__game.scene.getScene('Game'); const v = g.vehicles.find((x) => !x.wrecked && !x.isPolice && x.driver === 'none' && !['skutr', 'kolo'].includes(x.spec.kind) && g.tileAt(x.x, x.y) === 1) ?? g.vehicles[0]; g.player.body.reset(v.x, v.y + 14); });
    await sleep(300); await press('KeyE', 600);
    await page.keyboard.down('KeyS'); await sleep(700); await page.keyboard.up('KeyS'); await page.keyboard.down('KeyW'); await page.keyboard.down('KeyA'); await sleep(900); await shot('07-jizda'); await page.keyboard.up('KeyA'); await sleep(900); await shot('07b-jizda'); await page.keyboard.up('KeyW');
    console.log('speed', await G(() => Math.round(window.__game.scene.getScene('Game').driving?.speed ?? 0)));
    console.log('driving', await G(() => !!window.__game.scene.getScene('Game').driving), 'zoom', await G(() => window.__game.scene.getScene('Game').cameras.main.zoom.toFixed(2)));
    await sleep(30000); await shot('08-hud-po-30s');
    console.log('controls alpha', await G(() => window.__game.scene.getScene('UI').controlsText.alpha));
  } finally {
    console.log('errors', errors.length ? errors : 'none');
    await browser.close();
    server.kill();
  }
})();
