// Playtest komplikovaných misí (ADR-048): Lakatoš, Pivo od konkurence, Obchod do eRka, finále Zavřou eRko.
// Spuštění: npm run build && node scripts/playtest/mise-p5.cjs. Snímky do playtest-out/mise-p5/.
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'playtest-out', 'mise-p5');
require('node:fs').mkdirSync(OUT, { recursive: true });
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const PORT = 4194;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await sleep(200); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  const G = (fn, a) => page.evaluate(fn, a);
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
  const active = (k) => G((k) => window.__game.scene.getScene(k)?.sys.isActive() ?? false, k);
  const press = async (k, ms = 320) => { await page.keyboard.press(k); await sleep(ms); };
  const dlg = () => G(() => { const d = window.__game.scene.getScene('Dialog'); return d.sys.isActive() ? { body: d.bodyText.text, opts: d.optionTexts.map((t) => t.text) } : null; });
  const st = () => G(() => { const g = window.__game.scene.getScene('Game'); return { act: g.story.state.act, job: g.story.state.job, phase: g.story.job?.phase, done: g.story.state.flags.filter((f) => f.startsWith('job:')).length, money: g.player.money, obj: window.__game.registry.get('mission')?.objective }; });
  const setClock = (minute) => G((m) => { const g = window.__game.scene.getScene('Game'); g.gangs.elapsed = (((m - 960) % 1440) + 1440) % 1440 / 2; }, minute);
  const goTo = (p) => G((p) => { const g = window.__game.scene.getScene('Game'); if (g.driving) g.exitVehicle(); g.player.body.reset(p.x, p.y); }, p);
  const toNpc = async (id, dy = 12) => { const p = await G(([id, dy]) => { const f = window.__game.scene.getScene('Game').townsfolk.ped(id); return { x: f.x, y: f.y + dy }; }, [id, dy]); await goTo(p); await sleep(300); };
  const toPub = async () => { await G(() => { const g = window.__game.scene.getScene('Game'); if (g.driving) g.exitVehicle(); g.player.body.reset(g.story.pubDoor.x, g.story.pubDoor.y + 4); }); await sleep(300); await press('KeyE', 700); };
  const pubTalk = async (id) => { await G((id) => { const s = window.__game.scene.getScene('Pub'); const n = s.npcs.find((x) => x.id === id); s.player.body.reset(n.sprite.x, n.sprite.y + 15); }, id); await sleep(250); await press('KeyE', 450); };
  const leave = async () => { await G(() => { const s = window.__game.scene.getScene('Pub'); s.player.body.reset(8 * 16, 14.2 * 16); }); await sleep(250); await press('KeyE', 900); };
  const toHraz = async () => { await G(() => { const g = window.__game.scene.getScene('Game'); if (g.driving) g.exitVehicle(); g.player.body.reset(g.story.hrazDoor.x, g.story.hrazDoor.y + 4); }); await sleep(300); await press('KeyE', 800); };
  const hrazAt = (x, y) => G(([x, y]) => window.__game.scene.getScene('Hraz').player.body.reset(x * 16, y * 16), [x, y]);
  const hrazLeave = async () => { await hrazAt(6, 12.2); await sleep(250); await press('KeyE', 900); };
  const close = async (k = 'Digit1') => { for (let i = 0; i < 12 && (await active('Dialog')); i++) await press(k); };
  const answer = async (...keys) => { for (const k of keys) { const d = await dlg(); console.log('  dlg', JSON.stringify(d?.body?.slice(0, 90)), JSON.stringify(d?.opts)); await press(k, 380); } };
  /** Auto (kind) vedle bodu, hráč v něm. */
  const drive = (kind, p) => G(([kind, p]) => { const g = window.__game.scene.getScene('Game'); if (g.driving) g.exitVehicle(); const v = g.addVehicle(kind, p.x, p.y, 0, 0); g.player.body.reset(p.x, p.y); g.enterVehicle(v); return true; }, [kind, p]);
  const moveCar = (p) => G((p) => { const g = window.__game.scene.getScene('Game'); const v = g.driving; v.body.reset(p.x, p.y); v.drive = { ...v.drive, vx: 0, vy: 0 }; }, p);
  try {
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    const old = ['omyx-caj', 'zjebal-domu', 'denny-auto', 'sochar-leseni', 'metejka-kulecnik', 'vesta-jerab', 'kibi-schovej', 'plotkova-flasky', 'minivesta-babeta'].map((j) => `job:${j}`);
    await G((old) => localStorage.setItem('survive-moravka-save-v1', JSON.stringify({ version: 2, area: 'moravka', unlocked: ['moravka', 'raskovice'], money: 5000, score: 0, areaScore: {}, respect: {}, hideouts: [], health: 100, armor: 0, clock: 660, tutorial: [],
      arsenal: { owned: ['fists'], current: 'fists', ammo: { fists: 0, bat: 0, pistol: 0, shotgun: 0, smg: 0, caj: 0 } }, hero: { gender: 'f', name: 'Jarmila' },
      story: { act: 1, mission: '', introDone: true, flags: ['enteredPub', 'pubEntryDone', 'open:raskovice', ...old], rel: {}, known: [], counts: {}, job: '' } })), old);
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.getScene('Title')?.sys.isActive());
    await sleep(300); await press('KeyS', 150); await press('Enter', 150);
    await page.waitForFunction(() => window.__game.scene.getScene('Game')?.sys.isActive());
    await sleep(1200);
    await G(() => { const g = window.__game.scene.getScene('Game'); g.pals.maybeSocharTagsAlong = () => false; g.police.update = () => {}; });

    // ---- 1. Najdi Lakatoše ----
    console.log('== Lakatoš');
    await setClock(14 * 60);
    await toNpc('pepa'); await shot('01-pepa');
    await press('KeyE', 500); await answer('Digit1'); await close();
    console.log(JSON.stringify(await st()));
    const avie = await G(() => { const j = window.__game.scene.getScene('Game').story.job; return { x: j.avie.x + 20, y: j.avie.y }; });
    await goTo(avie); await press('KeyE', 500);
    console.log('avie', JSON.stringify(await st()), await G(() => window.__game.registry.get('prompt')));
    await toNpc('kobyla', -12);
    console.log('kobyla prompt', await G(() => window.__game.registry.get('prompt')), await G(() => { const g = window.__game.scene.getScene('Game'); const k = g.townsfolk.kobyla; return [k.x, k.y, g.player.x, g.player.y, g.story.inputBlocked]; }));
    await press('KeyE', 500); await answer('Digit1'); await close();
    await toPub(); await pubTalk('prchard'); await answer('Digit1'); await close(); await leave();
    console.log(JSON.stringify(await st()));
    await toHraz(); await sleep(500); await shot('02-hospudka-u-hraze');
    console.log('hraz active', await active('Hraz'));
    await hrazAt(6, 5.2); await press('KeyE', 500);
    await answer('Digit2', 'Digit1', 'Digit2', 'Digit3'); await shot('03-lojza-ukecany'); await answer('Digit1');
    await sleep(800);
    console.log('after lojza', JSON.stringify(await st()), 'game', await active('Game'));
    // Lakatoš jde s hráčem; daleko od Hráze se přizná.
    const far = await G(() => { const g = window.__game.scene.getScene('Game'); const p = g.townsfolk.ped('pepa'); return { x: p.x + 40, y: p.y + 30 }; });
    await G((p) => { const g = window.__game.scene.getScene('Game'); g.player.body.reset(p.x, p.y); g.story.job.rider.ped.body.reset(p.x + 12, p.y); }, far);
    await sleep(800); await shot('04-lakatos-priznani');
    await answer('Digit2', 'Digit1');
    await toNpc('pepa'); await G(() => { const g = window.__game.scene.getScene('Game'); const r = g.story.job.rider.ped; r.body.reset(g.player.x + 10, g.player.y); });
    await press('KeyE', 500); await answer('Digit1');
    await sleep(800);
    console.log('lakatos', JSON.stringify(await st()), await G(() => window.__game.scene.getScene('Game').story.has('lakatos:dluzi')));

    // ---- 2. Pivo od konkurence (v noci zadem) ----
    console.log('== Pivo');
    await toPub(); await pubTalk('prchard'); await answer('Digit1'); await close(); await leave();
    await setClock(23 * 60 + 30);
    await toHraz(); await sleep(400);
    console.log('night hraz', JSON.stringify(await st()));
    await hrazAt(20.5, 6); await sleep(300); await shot('05-sklep-v-noci');
    for (let i = 0; i < 3; i++) { await press('KeyE', 200); await sleep(4200); }
    console.log('carried', await G(() => window.__game.scene.getScene('Game').story.job.carried));
    await hrazLeave();
    const hd = await G(() => { const d = window.__game.scene.getScene('Game').story.hrazDoor; return { x: d.x + 24, y: d.y + 24 }; });
    await drive('dodavka', hd); await sleep(600);
    console.log('loaded', JSON.stringify(await st()));
    const pd = await G(() => { const d = window.__game.scene.getScene('Game').story.pubDoor; return { x: d.x, y: d.y + 30 }; });
    await moveCar(pd); await sleep(2200); await shot('06-sudy-u-erka');
    await answer('Digit2', 'Digit1');
    console.log('pivo omyx', JSON.stringify(await st()));
    await toPub(); await pubTalk('omyx'); await answer('Digit1'); await close(); await leave();
    console.log('pivo', JSON.stringify(await st()));

    // ---- 3. Obchod do eRka (se Zjebalem) ----
    console.log('== Obchod');
    await setClock(14 * 60);
    await toPub(); await pubTalk('vesta'); await answer('Digit1'); await close();
    await pubTalk('zjebal'); await answer('Digit1', 'Digit1'); await close(); await leave(); await sleep(500);
    console.log('helper', JSON.stringify(await st()));
    const shop = await G(() => { const g = window.__game.scene.getScene('Game'); const b = g.world.buildings.find((x) => x.name === 'Vesta'); return { x: (b.x + b.w / 2) * 16, y: (b.y + b.h + 1.8) * 16 }; });
    await drive('dodavka', shop); await sleep(2600);
    console.log('loaded', JSON.stringify(await st()));
    await moveCar(pd); await sleep(2600); await shot('07-prchard-proti-obchodu');
    await answer('Digit1', 'Digit1');
    await sleep(2000); await shot('08-vesta-venku');
    await answer('Digit1');
    await sleep(800);
    console.log('obchod', JSON.stringify(await st()));

    // ---- 4. Finále: Zavřou eRko ----
    console.log('== Kontrola');
    await setClock(10 * 60);
    await toPub(); await pubTalk('prchard'); await answer('Digit1'); await close(); await leave();
    console.log(JSON.stringify(await st()));
    await G(() => { const g = window.__game.scene.getScene('Game'); const t = g.story.trailer.tractor; t.body.reset(t.x + 400, t.y + 200); });
    await sleep(500);
    await toHraz(); await hrazAt(6, 5.2); await press('KeyE', 500); await answer('Digit1'); await hrazLeave();
    await toPub();
    console.log('pub', await active('Pub'), await active('Hraz'), await G(() => window.__game.scene.getScene('Pub').npcs?.map((n) => n.id)), JSON.stringify(await st()));
    await pubTalk('plotkova'); await answer('Digit1'); await leave();
    const car = await G(() => { const j = window.__game.scene.getScene('Game').story.job; return { x: j.car.x, y: j.car.y }; });
    await G(() => { const g = window.__game.scene.getScene('Game'); const v = g.story.job.car; g.player.body.reset(v.x, v.y); g.enterVehicle(v); });
    const gar = await G(() => { const s = window.__game.scene.getScene('Game').world.spots.denny; return { x: s.x * 16, y: s.y * 16 + 10 }; });
    await moveCar(gar); await sleep(1200); await shot('09-denny-lakuje');
    console.log('prep', JSON.stringify(await st()), JSON.stringify(car));
    await G(() => { const g = window.__game.scene.getScene('Game'); if (g.driving) g.exitVehicle(); g.player.body.reset(g.story.pubDoor.x, g.story.pubDoor.y + 4); }); await sleep(400);
    console.log('dlg?', JSON.stringify(await dlg()));
    console.log('before pub', await G(() => { const g = window.__game.scene.getScene('Game'); return [window.__game.registry.get('prompt'), g.story.inputBlocked, g.story.cutscene, g.story.dialogOpen, !!g.driving]; }));
    await press('KeyE', 700); await pubTalk('prchard'); await answer('Digit1'); await leave(); await sleep(1500);
    await shot('10-kontrolor');
    const k = await G(() => { const j = window.__game.scene.getScene('Game').story.job; return { x: j.kontrolor.x + 12, y: j.kontrolor.y }; });
    await goTo(k); await press('KeyE', 600);
    await answer('Digit1', 'Digit1', 'Digit1', 'Digit2', 'Digit1', 'Digit3', 'Digit1'); await shot('11-bratranec'); await answer('Digit3');
    await shot('12-verdikt'); await answer('Digit1');
    await sleep(1500); await shot('13-akt2');
    console.log('final', JSON.stringify(await st()));
  } catch (e) {
    console.log('ERROR', e.message);
    await shot('99-error');
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join('\n---\n'));
  await browser.close();
  server.kill();
})();
