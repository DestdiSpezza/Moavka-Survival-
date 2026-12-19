// Playtest aplikace na plochu: manifest, ikony, service worker, hra bez signálu,
// tlačítko „Nainstalovat“ (Android) a rada pro iPhone.
// Spuštění: npm run build && node scripts/playtest/apka.cjs  → playtest-out/apka/
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'playtest-out', 'apka');
require('node:fs').mkdirSync(OUT, { recursive: true });
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const PORT = 4187;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
let failed = false;
const check = (ok, what, extra = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${what}${extra ? ' ' + extra : ''}`); if (!ok) failed = true; };

(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  const url = `http://localhost:${PORT}/`;
  for (let i = 0; i < 100; i++) { try { if ((await fetch(url)).ok) break; } catch {} await sleep(200); }
  const browser = await chromium.launch();
  try {
    // 1) Manifest a ikony.
    const man = await (await fetch(url + 'manifest.webmanifest')).json();
    check(man.icons?.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'), 'manifest má maskovatelnou ikonu 512');
    for (const i of man.icons) check((await fetch(url + i.src)).ok, `ikona ${i.src}`);
    check((await fetch(url + 'icons/apple-touch-icon.png')).ok, 'apple-touch-icon');
    const sw = await (await fetch(url + 'sw.js')).text();
    check(!sw.includes('__PRECACHE__') && !sw.includes('__VERSION__'), 'sw.js má doplněný seznam a verzi');

    // 2) Service worker, pak bez signálu.
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.stack));
    const titleUp = (t = 30000) => page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive(), null, { timeout: t });
    const menu = () => page.evaluate(() => window.__game.scene.getScene('Title').children.list.filter((o) => o.type === 'Text').map((o) => o.text));
    await page.goto(url);
    await titleUp();
    const ready = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
    check(ready, 'service worker běží');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
    const cached = await page.evaluate(async () => { const keys = await caches.keys(); const c = await caches.open(keys.find((k) => k.startsWith('moravka-') && k !== 'moravka-fonts')); return (await c.keys()).map((r) => new URL(r.url).pathname); });
    check(cached.some((p) => p.includes('/assets/') && p.endsWith('.js')), 'v mezipaměti je skript hry', `(${cached.length} souborů)`);
    check(!(await menu()).some((t) => t.includes('plochu')), 'na počítači bez výzvy žádné tlačítko navíc');

    // Android: prohlížeč pošle výzvu k instalaci → v menu přibude tlačítko.
    await page.evaluate(() => {
      const e = new Event('beforeinstallprompt', { cancelable: true });
      e.prompt = async () => { window.__prompted = true; };
      e.userChoice = Promise.resolve({ outcome: 'accepted' });
      window.dispatchEvent(e);
    });
    await sleep(500);
    check((await menu()).some((t) => t.includes('Nainstalovat na plochu')), 'po výzvě je v menu „Nainstalovat na plochu“');
    await page.screenshot({ path: `${OUT}/01-menu-android.png` });
    await page.evaluate(() => { const t = window.__game.scene.getScene('Title').children.list.find((o) => o.type === 'Text' && o.text.includes('Nainstalovat')); t.emit('pointerdown', { x: t.x }); });
    await sleep(500);
    check(await page.evaluate(() => window.__prompted === true), 'ťuk otevře systémové okno instalace');
    check(!(await menu()).some((t) => t.includes('Nainstalovat')), 'po instalaci tlačítko zmizí');

    await ctx.setOffline(true);
    await page.reload();
    await titleUp();
    check(true, 'bez signálu se hra načte až do menu');
    await page.screenshot({ path: `${OUT}/02-offline.png` });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => ['Prolog', 'Hero'].some((k) => window.__game.scene.getScene(k)?.sys.isActive()), null, { timeout: 10000 });
    check(true, 'bez signálu jde začít novou hru');
    check(errors.length === 0, 'žádné chyby na stránce', errors.join('\n'));
    await ctx.close();

    // 3) iPhone: rada „Sdílet → Přidat na plochu“.
    const ios = await browser.newContext({ viewport: { width: 844, height: 390 }, userAgent: IPHONE, hasTouch: true, isMobile: true });
    const ip = await ios.newPage();
    await ip.goto(url);
    await ip.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive(), null, { timeout: 30000 });
    const items = await ip.evaluate(() => window.__game.scene.getScene('Title').children.list.filter((o) => o.type === 'Text').map((o) => o.text));
    check(items.some((t) => t.includes('Přidat na plochu')), 'na iPhonu je v menu „Přidat na plochu“');
    await ip.evaluate(() => { const t = window.__game.scene.getScene('Title').children.list.find((o) => o.type === 'Text' && o.text.includes('Přidat na plochu')); t.emit('pointerdown', { x: t.x }); });
    await sleep(400);
    const hint = await ip.evaluate(() => window.__game.scene.getScene('Title').children.list.some((o) => o.type === 'Container' && o.list.some((c) => c.text?.includes('Sdílet'))));
    check(hint, 'ťuk ukáže radu se Sdílet');
    await ip.screenshot({ path: `${OUT}/03-iphone-rada.png` });
    await ios.close();
  } catch (e) {
    console.log('FAIL', e.message);
    failed = true;
  } finally {
    await browser.close();
    server.kill();
    process.exit(failed ? 1 : 0);
  }
})();
