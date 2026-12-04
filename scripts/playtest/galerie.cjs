// Galerie míst bez HUDu v poledne (grafika, ADR-039/040): před a po úpravách kreslení.
// Spuštění: npm run build && node scripts/playtest/galerie.cjs [složka] ; snímky v playtest-out/galerie[-složka]/.
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'playtest-out', 'galerie' + (process.argv[2] ? '-' + process.argv[2] : ''));
require('node:fs').mkdirSync(OUT, { recursive: true });
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', '4192', '--strictPort'], { cwd: ROOT, stdio: 'ignore', shell: true });
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://localhost:4192/')).ok) break; } catch {} await sleep(200); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  const G = (fn, a) => page.evaluate(fn, a);
  const press = async (k, ms = 320) => { await page.keyboard.press(k); await sleep(ms); };
  try {
    await page.goto('http://localhost:4192/');
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    await G(() => localStorage.setItem('survive-moravka-save-v1', JSON.stringify({ version: 2, area: 'moravka', unlocked: ['moravka'], money: 900, score: 0, areaScore: {}, respect: {}, hideouts: [], health: 100, armor: 0, clock: 0, tutorial: [],
      arsenal: { owned: ['fists'], current: 'fists', ammo: { fists: 0, bat: 0, pistol: 0, shotgun: 0, smg: 0, caj: 0 } }, hero: { gender: 'm', name: 'Pepa' },
      story: { act: 1, mission: '', introDone: true, flags: ['enteredPub', 'pubEntryDone'], rel: {}, known: [], counts: { karelSeed: 1 }, job: '' } })));
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    await sleep(300); await press('KeyS', 150); await press('Enter', 150);
    await page.waitForFunction(() => window.__game.scene.getScene('Game')?.sys.isActive() && window.__game.scene.getScene('Game').story);
    await sleep(1500);
    await G(() => { const gm = window.__game; const g = gm.scene.getScene('Game'); g.police.update = () => {}; g.gangs.elapsed = 600; gm.scene.getScene('UI').cameras.main.setVisible(false); g.rainOverride = 0; });
    const spots = await G(() => {
      const g = window.__game.scene.getScene('Game');
      const out = g.world.buildings.filter((b, i, a) => b.name !== 'Dům' || a.slice(0, i).filter((x) => x.name === 'Dům').length < 3)
        .map((b) => ({ n: b.name, x: (b.x + b.w / 2) * 16, y: (b.y + b.h + 2) * 16 }));
      const forest = []; for (let y = 0; y < g.world.height && forest.length < 1; y += 7) for (let x = 0; x < g.world.width; x += 7) if (g.world.tiles[y][x] === 5 && g.world.tiles[y][x + 3] === 4) { forest.push({ n: 'les', x: x * 16, y: y * 16 }); break; }
      return out.concat(forest);
    });
    let i = 0;
    for (const s of spots) {
      await G((s) => { const g = window.__game.scene.getScene('Game'); g.player.body.reset(s.x, s.y); g.cameras.main.centerOn(s.x, s.y); }, s);
      await sleep(600);
      await page.screenshot({ path: `${OUT}/${String(++i).padStart(2, '0')}-${s.n.replace(/[^a-zA-Z0-9á-žÁ-Ž]+/g, '_')}.png` });
    }
    console.log('spots', spots.map((s) => s.n).join(', '));
  } finally {
    console.log('errors', errors.length ? errors : 'none');
    await browser.close();
    server.kill();
  }
})();
