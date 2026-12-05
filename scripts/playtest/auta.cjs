// Playtest fyziky aut (ADR-045): čumák do zdi, auta za sebou, drift, pěšák u auta.
// Spuštění: npm run build && node scripts/playtest/auta.cjs
// Snímky obrazovky jdou do playtest-out/auta/ (není v gitu).
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'playtest-out', 'auta');
require('node:fs').mkdirSync(OUT, { recursive: true });
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', '4193', '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://localhost:4193/')).ok) break; } catch {} await sleep(200); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  const G = (fn, a) => page.evaluate(fn, a);
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
  const active = (k) => G((k) => window.__game.scene.getScene(k)?.sys.isActive() ?? false, k);
  const press = async (k, ms = 300) => { await page.keyboard.press(k); await sleep(ms); };
  const dlg = () => G(() => { const d = window.__game.scene.getScene('Dialog'); return d.sys.isActive() ? { body: d.bodyText.text, opts: d.optionTexts.map((t) => t.text) } : null; });
  const load = async (flags, money = 2000) => {
    await G(([flags, money]) => localStorage.setItem('survive-moravka-save-v1', JSON.stringify({ version: 2, area: 'moravka', unlocked: ['moravka'], money, score: 0, areaScore: {}, respect: {}, hideouts: [], health: 100, armor: 0, clock: 60, tutorial: [],
      arsenal: { owned: ['fists'], current: 'fists', ammo: { fists: 0, bat: 0, pistol: 0, shotgun: 0, smg: 0, caj: 0 } }, hero: { gender: 'f', name: 'Jarmila' },
      story: { act: 1, mission: '', introDone: true, flags, rel: {}, known: [], counts: {}, job: '' } })), [flags, money]);
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    await sleep(300); await press('KeyS', 150); await press('Enter', 150);
    await page.waitForFunction(() => window.__game.scene.getScene('Game')?.sys.isActive());
    await sleep(1200);
    await G(() => { const g = window.__game.scene.getScene('Game'); g.pals.maybeSocharTagsAlong = () => false; });
  };
  const toPub = async () => { await G(() => { const g = window.__game.scene.getScene('Game'); g.player.body.reset(g.story.pubDoor.x, g.story.pubDoor.y + 4); }); await sleep(300); await press('KeyE', 700); };
  const pubTalk = async (id) => { await G((id) => { const s = window.__game.scene.getScene('Pub'); const n = s.npcs.find((x) => x.id === id); s.player.body.reset(n.sprite.x, n.sprite.y + 15); }, id); await sleep(250); await press('KeyE', 450); };
  const leave = async () => { await G(() => { const s = window.__game.scene.getScene('Pub'); s.player.body.reset(8 * 16, 14.2 * 16); }); await sleep(250); await press('KeyE', 800); };
  const fails = [];
  const check = (ok, msg) => { console.log(ok ? 'OK  ' : 'FAIL', msg); if (!ok) fails.push(msg); };
  try {
    await page.goto('http://localhost:4193/');
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    await load(['enteredPub', 'pubEntryDone']);
    // Najít rovnou zeď domu se silnicí/trávou před ní a postavit auto čelem k ní.
    const setup = await G(() => {
      const g = window.__game.scene.getScene('Game');
      const T = 16;
      const solid = (tx, ty) => g.isSolidAt((tx + 0.5) * T, (ty + 0.5) * T);
      const b = g.world.buildings.find((b) => {
        for (let x = b.x - 4; x < b.x; x++) for (let y = b.y; y < b.y + b.h; y++) if (solid(x, y)) return false;
        return b.h >= 2;
      });
      const y = (b.y + b.h / 2) * T;
      const x = (b.x - 3.5) * T;
      const v = g.addVehicle('osobak', x, y, 0, 1);
      g.player.body.reset(x, y);
      g.enterVehicle(v);
      window.__testCar = v;
      return { wall: b.x * T, x, y };
    });
    // Každý snímek: není čumák ani kufr v pevné dlaždici?
    await G(() => {
      const g = window.__game.scene.getScene('Game');
      window.__inWall = 0;
      g.events.on('update', () => {
        const v = g.driving;
        if (!v) return;
        const c = v.capsule();
        for (const [x, y] of [[c.bx, c.by], [c.ax, c.ay]]) {
          const ex = x + Math.cos(v.rotation) * (x === c.bx ? c.r - 1.5 : -(c.r - 1.5));
          const ey = y + Math.sin(v.rotation) * (x === c.bx ? c.r - 1.5 : -(c.r - 1.5));
          if (g.isSolidAt(ex, ey)) window.__inWall++;
        }
      });
    });
    await page.keyboard.down('KeyW');
    await sleep(1800);
    await page.keyboard.up('KeyW');
    await sleep(300);
    const hit = await G((wall) => { const g = window.__game.scene.getScene('Game'); const v = g.driving; return { nose: v.x + Math.cos(v.rotation) * 12, wall, hp: v.hp }; }, setup.wall);
    await shot('01-cumak-u-zdi');
    console.log('zed', JSON.stringify(hit));
    check(hit.nose <= hit.wall + 1.5, `čumák zůstal před zdí (${hit.nose.toFixed(1)} ≤ ${hit.wall})`);
    // Couvnout, zatočit a zase dopředu podél zdi.
    await page.keyboard.down('KeyS'); await sleep(700); await page.keyboard.down('KeyA'); await sleep(500); await page.keyboard.up('KeyS');
    await page.keyboard.down('KeyW'); await sleep(1200); await page.keyboard.up('KeyA'); await page.keyboard.down('KeyD'); await sleep(1200);
    await page.keyboard.up('KeyD'); await page.keyboard.up('KeyW');
    const inWall = await G(() => window.__inWall);
    check(inWall === 0, `čumák ani kufr nezajel do domu (${inWall} snímků)`);
    // Pěšák u čumáku zaparkovaného auta: odsune se ven z auta.
    const ped = await G(() => {
      const g = window.__game.scene.getScene('Game');
      const v = window.__testCar;
      if (g.driving) g.exitVehicle();
      v.body.setVelocity(0, 0);
      v.drive = { angle: v.rotation, vx: 0, vy: 0 };
      const nx = v.x + Math.cos(v.rotation) * 8;
      const ny = v.y + Math.sin(v.rotation) * 8;
      g.player.body.reset(nx, ny);
      return { carX: v.x, carY: v.y, a: v.rotation };
    });
    await sleep(400);
    const after = await G((p) => { const g = window.__game.scene.getScene('Game'); const v = window.__testCar; return { d: Math.hypot(g.player.x - v.x, g.player.y - v.y), moved: Math.hypot(v.x - p.carX, v.y - p.carY) }; }, ped);
    console.log('pesak', JSON.stringify(after));
    check(after.d >= 10, `pěšák stojí mimo auto (${after.d.toFixed(1)} px od středu)`);
    check(after.moved < 1, 'pěšák zaparkované auto nepostrčil');
    await shot('02-pesak');
  } catch (e) {
    fails.push(String(e));
    console.log('FAIL', e.message);
  }
  console.log('errors', JSON.stringify(errors));
  await browser.close();
  server.kill();
  process.exit(fails.length || errors.length ? 1 : 0);
})();
