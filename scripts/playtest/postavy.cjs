// Arch snímků postav (animace chůze, běhu, rozhlížení) zvětšený 6×, plus hráč ve hře v chůzi a sprintu.
// Spuštění: npm run build && node scripts/playtest/postavy.cjs [složka] ; snímky v playtest-out/postavy[-složka]/.
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'playtest-out', 'postavy' + (process.argv[2] ? '-' + process.argv[2] : ''));
require('node:fs').mkdirSync(OUT, { recursive: true });
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEYS = ['player', 'player-f', 'player-bat', 'player-pistol', 'player-long', 'gang-omladina', 'ped-1', 'npc-vesta', 'npc-ajina', 'gang-hasici', 'cop', 'boar'];
(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', '4193', '--strictPort'], { cwd: ROOT, stdio: 'ignore', shell: true });
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://localhost:4193/')).ok) break; } catch {} await sleep(200); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  try {
    await page.goto('http://localhost:4193/');
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    const data = await page.evaluate((keys) => {
      const tm = window.__game.textures;
      const S = 6;
      const rows = keys.map((k) => {
        const t = tm.get(k);
        const names = t.getFrameNames().filter((n) => n !== '__BASE').sort((a, b) => +a - +b);
        return { k, t, names };
      });
      const cols = Math.max(...rows.map((r) => r.names.length));
      const c = document.createElement('canvas');
      c.width = 120 + cols * 24 * S;
      c.height = rows.length * 16 * S;
      const x = c.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.fillStyle = '#4a6a2a';
      x.fillRect(0, 0, c.width, c.height);
      rows.forEach((r, i) => {
        x.fillStyle = '#fff';
        x.font = '14px monospace';
        x.fillText(r.k, 4, i * 16 * S + 50);
        r.names.forEach((n, j) => {
          const f = r.t.get(n);
          x.fillStyle = j % 2 ? '#56763a' : '#4a6a2a';
          x.fillRect(120 + j * 24 * S, i * 16 * S, 24 * S, 16 * S);
          x.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 120 + j * 24 * S, i * 16 * S, 24 * S, 16 * S);
          x.fillStyle = '#ffd23f';
          x.fillText(n, 122 + j * 24 * S, i * 16 * S + 14);
        });
      });
      return c.toDataURL('image/png');
    }, KEYS);
    require('node:fs').writeFileSync(`${OUT}/arch.png`, Buffer.from(data.split(',')[1], 'base64'));
    console.log('arch ok');

    // Ve hře: hráč jde, sprintuje a stojí; chodci kolem (snímky výřezu kolem hráče).
    const G = (fn, a) => page.evaluate(fn, a);
    await G(() => localStorage.setItem('survive-moravka-save-v1', JSON.stringify({ version: 2, area: 'moravka', unlocked: ['moravka'], money: 900, score: 0, areaScore: {}, respect: {}, hideouts: [], health: 100, armor: 0, clock: 0, tutorial: [],
      arsenal: { owned: ['fists'], current: 'fists', ammo: { fists: 0, bat: 0, pistol: 0, shotgun: 0, smg: 0, caj: 0 } }, hero: { gender: 'm', name: 'Pepa' },
      story: { act: 1, mission: '', introDone: true, flags: ['enteredPub', 'pubEntryDone'], rel: {}, known: [], counts: { karelSeed: 1 }, job: '' } })));
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    await sleep(300); await page.keyboard.press('KeyS'); await sleep(150); await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__game.scene.getScene('Game')?.sys.isActive() && window.__game.scene.getScene('Game').story);
    await sleep(1500);
    await G(() => { const g = window.__game.scene.getScene('Game'); g.police.update = () => {}; g.rainOverride = 0; });
    await page.mouse.move(900, 270);
    const clip = { x: 380, y: 170, width: 200, height: 200 };
    const frames = [];
    const snap = async (tag) => {
      const f = await G(() => window.__game.scene.getScene('Game').player.frame.name);
      frames.push(`${tag}:${f}`);
      await page.screenshot({ path: `${OUT}/hra-${tag}.png`, clip });
    };
    await page.keyboard.down('KeyD');
    for (let i = 0; i < 4; i++) { await sleep(90); await snap(`chuze${i}`); }
    await page.keyboard.down('Shift');
    for (let i = 0; i < 4; i++) { await sleep(70); await snap(`sprint${i}`); }
    await page.keyboard.up('Shift');
    await page.keyboard.up('KeyD');
    await sleep(6000);
    await snap('stoj');
    console.log('snímky hráče', frames.join(' '));

    // Útok: švih pálkou a výstřel z pistole (výřezy těsně po kliknutí).
    const attack = async (weapon, tag, delays) => {
      for (const d of delays) {
        await G((w) => { const g = window.__game.scene.getScene('Game'); const a = g.player.arsenal; if (!a.owned.includes(w)) a.owned.push(w); a.ammo[w] = 50; a.current = w; g.player.updateLook(); g.combat.cooldown = 0; }, weapon);
        await page.mouse.move(700, 270);
        await sleep(250);
        await page.mouse.down();
        await sleep(d);
        // Zastavit herní smyčku, ať je výřez přesně v té chvíli.
        await G(() => window.__game.loop.sleep());
        await snap(`${tag}${d}`);
        await G(() => window.__game.loop.wake());
        await page.mouse.up();
        await sleep(600);
      }
    };
    frames.length = 0;
    await attack('bat', 'palka', [16, 60, 120]);
    await attack('pistol', 'pistole', [10, 40]);
    await attack('fists', 'pest', [16, 80]);
    console.log('snímky útoku', frames.join(' '));
  } finally {
    console.log('errors', errors.length ? errors : 'none');
    await browser.close();
    server.kill();
  }
})();
