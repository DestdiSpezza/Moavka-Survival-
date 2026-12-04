import { TILE } from '../config';
import { createRng } from '../systems/rng';
import type { Building, WorldMap } from '../world/moravka';
import { Tile } from '../world/tiles';
import { type Color, hash2, mix, PAL, Painter, shade } from './painter';
import { buildFields, type Lamp, lampPositions, paintBusStops, paintDecor, paintMarkings, paintRoads, paintStreams, streamTile } from './roads';

/**
 * Statická malba celé mapy shora (styl GTA 2): terén s variacemi, asfalt s
 * prasklinami a pruhy, chodníky z dlaždic s obrubníky, břehy s pěnou, mosty,
 * stíny budov, střechy podle typu budovy, koruny stromů a keře.
 * Voda zůstane průhledná, aby pod ní byla vidět animovaná vrstva dlaždic.
 */
export function paintGround(map: WorldMap, seed: number): { ground: HTMLCanvasElement; lights: HTMLCanvasElement; chimneys: Array<{ x: number; y: number }> } {
  const W = map.width * TILE;
  const H = map.height * TILE;
  const p = new Painter(W, H, createRng(seed * 7 + 3));
  const t = map.tiles;
  const at = (x: number, y: number) => t[y]?.[x] ?? Tile.Rock;
  windows = [];
  chimneys = [];
  sirens = [];
  lanterns = [];

  // Voda potoků se kreslí hladce podle osy; jezero zůstává po dlaždicích.
  const stream: boolean[][] = t.map((row, ty) => row.map((tile, tx) => tile === Tile.Water && streamTile(map, tx, ty)));
  const lake = (tx: number, ty: number) => at(tx, ty) === Tile.Water && !stream[ty]?.[tx];
  const fields = buildFields(map);

  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) paintTile(p, at(tx, ty), tx, ty, at, seed, !!stream[ty][tx]);
  }
  paintEdges(p, map, at, lake);
  paintStreams(p, fields);
  paintRoads(p, map, fields, lake);
  paintMarkings(p, map, fields);
  paintDecor(p, map);
  paintBushes(p, map, at, seed);
  paintGardens(p, map, at, seed);
  paintShores(p, map, at, seed, lake);
  paintForestDetails(p, map, at, seed);
  paintBusStops(p, map);

  // Stíny budov a stromů nejdřív, ať se nekreslí přes střechy a koruny.
  for (const b of map.buildings) {
    const x = b.x * TILE;
    const y = b.y * TILE;
    // Měkký stín doprava dolů (slunce zleva shora): širší světlý pruh, u zdi tmavší.
    p.rect(x + b.w * TILE, y + 8, 11, b.h * TILE + 3, PAL.shadow, 0.16);
    p.rect(x + 8, y + b.h * TILE, b.w * TILE + 3, 11, PAL.shadow, 0.16);
    p.rect(x + b.w * TILE, y + 6, 5, b.h * TILE, PAL.shadow, 0.22);
    p.rect(x + 6, y + b.h * TILE, b.w * TILE, 5, PAL.shadow, 0.22);
  }
  const trees: Array<[number, number]> = [];
  for (let ty = 0; ty < map.height; ty++) for (let tx = 0; tx < map.width; tx++) if (at(tx, ty) === Tile.Tree) trees.push([tx, ty]);
  for (const [tx, ty] of trees) p.ellipse(tx * TILE + 13, ty * TILE + 13, 11, 8, PAL.shadow, 0.16);
  for (const [tx, ty] of trees) p.ellipse(tx * TILE + 11, ty * TILE + 12, 8, 6, PAL.shadow, 0.2);

  for (const b of map.buildings) paintBuilding(p, b, seed);
  const lamps = lampPositions(map, fields);
  for (const l of lamps) paintLamp(p, l);
  for (const [tx, ty] of trees) paintTree(p, tx, ty, seed);

  return { ground: p.toCanvas(), lights: paintNightLights(W, H, lamps), chimneys };
}

// ---------- Noční světla ----------

/** Okna zapsaná při kreslení průčelí (pro noční vrstvu). */
let windows: Array<{ x: number; y: number; w: number; h: number }> = [];
/** Komíny (odtud stoupá kouř). */
let chimneys: Array<{ x: number; y: number }> = [];
/** Majáky na hasičské věži (v noci modře blikají ve vrstvě světel). */
let sirens: Array<{ x: number; y: number }> = [];
/** Lucerny u hospody (v noci teple svítí). */
let lanterns: Array<{ x: number; y: number }> = [];

function paintLamp(p: Painter, l: Lamp): void {
  p.ellipse(l.x + 1, l.y + 1, 2, 2, PAL.shadow, 0.35);
  p.ellipse(l.x, l.y, 1, 1, 0x2a2a2e);
  p.line(l.x, l.y, l.lx, l.ly, 0x3a3a40);
  p.rect(l.lx - 1, l.ly - 1, 3, 3, 0x5a5a60);
  p.px(l.lx, l.ly, 0xe8e0b0);
}

/** Vrstva světel na noc (aditivně přes tmu): kužely lamp a rozsvícená okna. */
function paintNightLights(W: number, H: number, lamps: Lamp[]): HTMLCanvasElement {
  const p = new Painter(W, H, createRng(99));
  for (const l of lamps) {
    for (const [r, a] of [[26, 0.05], [19, 0.07], [12, 0.1], [6, 0.16]] as const) p.ellipse(l.lx, l.ly, r, r * 0.8, 0xffd890, a);
    p.px(l.lx, l.ly, 0xffffff);
  }
  for (const w of windows) {
    if (hash2(w.x, w.y, 3) < 0.35) continue; // někde už spí
    p.rect(w.x - 2, w.y - 2, w.w + 4, w.h + 4, 0xffb850, 0.18);
    p.rect(w.x, w.y, w.w, w.h, 0xffd070, 0.85);
    // Světlo z okna padá na zem před domem.
    p.ellipse(w.x + w.w / 2, w.y + w.h + 7, w.w + 3, 4, 0xffc060, 0.07);
  }
  for (const l of lanterns) for (const [r, a] of [[14, 0.06], [8, 0.1], [3, 0.3]] as const) p.ellipse(l.x, l.y + 2, r, r * 0.8, 0xffb040, a);
  for (const s of sirens) for (const [r, a] of [[16, 0.06], [8, 0.12], [3, 0.4]] as const) p.ellipse(s.x, s.y, r, r, 0x4a8aff, a);
  return p.toCanvas();
}

// ---------- Dlaždice ----------

function paintTile(p: Painter, tile: number, tx: number, ty: number, at: (x: number, y: number) => number, seed: number, stream: boolean): void {
  const x = tx * TILE;
  const y = ty * TILE;
  const h = hash2(tx, ty, seed);
  switch (tile) {
    case Tile.Grass:
      grass(p, x, y, h, seed);
      break;
    case Tile.Dirt:
      p.rect(x, y, TILE, TILE, PAL.dirt[0]);
      mottle(p, tx, ty, seed, 0x5a4430, 0xb09068);
      p.noise(x, y, TILE, TILE, PAL.dirt, 0.45);
      if (h < 0.4) {
        // Kamínky
        const kx = x + Math.floor(h * 37) % 14;
        const ky = y + Math.floor(h * 91) % 14;
        p.px(kx, ky, 0xb0a89a);
        p.px(kx + 1, ky + 1, 0x5a4a32);
      }
      break;
    case Tile.ForestFloor:
    case Tile.Tree:
      p.rect(x, y, TILE, TILE, PAL.forest[0]);
      macro(p, x, y, seed + 40, 0x142a12, 0x56702e, 0x6a5a30);
      p.noise(x, y, TILE, TILE, PAL.forest, 0.5);
      // Jehličí a listí
      for (let i = 0; i < 4; i++) {
        const lx = x + Math.floor(p.rnd() * 14);
        const ly = y + Math.floor(p.rnd() * 15);
        p.rect(lx, ly, 2, 1, p.rnd() < 0.5 ? 0x5a4428 : 0x3f6a30);
      }
      break;
    case Tile.Rock:
      p.rect(x, y, TILE, TILE, PAL.rock[0]);
      p.noise(x, y, TILE, TILE, PAL.rock, 0.5);
      if (h < 0.5) p.line(x + 2, y + Math.floor(h * 20) % 12 + 2, x + 9, y + Math.floor(h * 33) % 12 + 3, 0x4e4a44);
      p.rect(x + 3, y + 3, 3, 1, 0x9a968e);
      break;
    case Tile.Road:
    case Tile.Sidewalk:
    case Tile.Bridge:
      // Pod silnicí a chodníkem tráva: asfalt a dlaždice se kreslí hladce podle osy.
      grass(p, x, y, h, seed);
      break;
    case Tile.Dam:
      p.rect(x, y, TILE, TILE, PAL.concrete[0]);
      p.noise(x, y, TILE, TILE, PAL.concrete, 0.35);
      p.rect(x + TILE - 1, y, 1, TILE, 0x7e7a72);
      if (at(tx, ty + 1) === Tile.Water) {
        p.rect(x, y + TILE - 3, TILE, 1, 0x5e5a54);
        p.rect(x, y + TILE - 2, TILE, 2, 0x8e8a82);
        for (let i = 2; i < TILE; i += 5) p.rect(x + i, y + TILE - 5, 1, 3, 0x3a3834);
      }
      break;
    case Tile.Logs:
      p.rect(x, y, TILE, TILE, PAL.dirt[1]);
      p.noise(x, y, TILE, TILE, PAL.dirt, 0.4);
      for (let i = 0; i < 3; i++) {
        const ly = y + 1 + i * 5;
        p.rect(x, ly, TILE, 4, 0x5e4026);
        p.rect(x, ly, TILE, 1, 0x7a5636);
        p.rect(x, ly + 3, TILE, 1, 0x3e2a18);
        // Čela kmenů s letokruhy
        p.ellipse(x + 2 + (i % 2) * 7, ly + 2, 2, 2, 0xc89a62);
        p.px(x + 2 + (i % 2) * 7, ly + 2, 0x8a6236);
      }
      break;
    case Tile.Water:
      if (stream) grass(p, x, y, h, seed);
      else p.clear(x, y, TILE, TILE);
      break;
    default:
      // Zdi a střechy pokryje kreslení budov.
      p.rect(x, y, TILE, TILE, 0x5a5048);
  }
}

/** Hladký šum 0–1 (hodnoty v mřížce, mezi nimi smoothstep). */
function vnoise(fx: number, fy: number, seed: number): number {
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const sx = fx - ix;
  const sy = fy - iy;
  const u = sx * sx * (3 - 2 * sx);
  const w = sy * sy * (3 - 2 * sy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
}

/** Velké plochy světlejší a tmavší (louka, vyšlapaná, suchá místa) po blocích 2×2 px (ADR-040). */
function macro(p: Painter, x: number, y: number, seed: number, dark: Color, light: Color, dry: Color | null): void {
  for (let j = 0; j < TILE; j += 2) {
    for (let i = 0; i < TILE; i += 2) {
      const n = vnoise((x + i) / 44, (y + j) / 44, seed) * 0.7 + vnoise((x + i) / 13, (y + j) / 13, seed + 1) * 0.3;
      if (n < 0.38) p.rect(x + i, y + j, 2, 2, dark, (0.38 - n) * 0.9);
      else if (n > 0.62) p.rect(x + i, y + j, 2, 2, light, (n - 0.62) * 0.7);
      if (dry) {
        const m = vnoise((x + i) / 70, (y + j) / 70, seed + 5);
        if (m > 0.7) p.rect(x + i, y + j, 2, 2, dry, (m - 0.7) * 0.8);
      }
    }
  }
}

/** Skvrny 4×4 px s nízkou frekvencí: rozbijí opakování dlaždic. */
function mottle(p: Painter, tx: number, ty: number, seed: number, dark: Color, light: Color): void {
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 4; i++) {
      const v = hash2(tx * 4 + i, ty * 4 + j, seed + 3) * 0.5 + hash2(Math.floor((tx * 4 + i) / 3), Math.floor((ty * 4 + j) / 3), seed + 4) * 0.5;
      if (v < 0.3) p.rect(tx * TILE + i * 4, ty * TILE + j * 4, 4, 4, dark, 0.22);
      else if (v > 0.75) p.rect(tx * TILE + i * 4, ty * TILE + j * 4, 4, 4, light, 0.16);
    }
  }
}

function grass(p: Painter, x: number, y: number, h: number, seed: number): void {
  p.rect(x, y, TILE, TILE, PAL.grass[0]);
  macro(p, x, y, seed + 20, 0x2a4a1e, 0x7aa852, 0x9a9a4a);
  mottle(p, x / TILE, y / TILE, seed + 1, 0x355a26, 0x6a9c48);
  p.noise(x, y, TILE, TILE, PAL.grass, 0.42);
  // Trsy trávy: tmavá stopka a světlá špička.
  for (let i = 0; i < 3; i++) {
    const gx = x + 1 + Math.floor(p.rnd() * 13);
    const gy = y + 2 + Math.floor(p.rnd() * 12);
    p.px(gx, gy, PAL.grassDark);
    p.px(gx - 1, gy - 1, 0x6a9c48);
    p.px(gx + 1, gy - 1, 0x6a9c48);
  }
  if (h > 0.93) {
    const c = PAL.flower[Math.floor(h * 1000) % PAL.flower.length];
    for (let i = 0; i < 3; i++) p.px(x + 3 + Math.floor(p.rnd() * 10), y + 3 + Math.floor(p.rnd() * 10), c);
  }
}

// ---------- Okraje: obrubníky, krajnice, břehy, skály ----------

function paintEdges(p: Painter, map: WorldMap, at: (x: number, y: number) => number, lake: (x: number, y: number) => boolean): void {
  const dirs: Array<[number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      const tile = at(tx, ty);
      const x = tx * TILE;
      const y = ty * TILE;
      for (const [dx, dy] of dirs) {
        const n = at(tx + dx, ty + dy);
        // Pruh na okraji dlaždice směrem k sousedovi (šířka w).
        const edge = (w: number, c: Color, a = 1) => {
          if (dy === -1) p.rect(x, y, TILE, w, c, a);
          if (dy === 1) p.rect(x, y + TILE - w, TILE, w, c, a);
          if (dx === -1) p.rect(x, y, w, TILE, c, a);
          if (dx === 1) p.rect(x + TILE - w, y, w, TILE, c, a);
        };
        if (lake(tx, ty) && n !== Tile.Water) {
          // Pěna u břehu jezera (voda je průhledná, kreslí se jen pěna).
          if (dy === -1) p.dither(x, y, TILE, 2, PAL.foam, 0.9);
          if (dy === 1) p.dither(x, y + TILE - 2, TILE, 2, PAL.foam, 0.9);
          if (dx === -1) p.dither(x, y, 2, TILE, PAL.foam, 0.9);
          if (dx === 1) p.dither(x + TILE - 2, y, 2, TILE, PAL.foam, 0.9);
        }
        if ((tile === Tile.Grass || tile === Tile.Dirt || tile === Tile.ForestFloor) && lake(tx + dx, ty + dy)) edge(2, 0x3a3226, 0.5);
        if (tile === Tile.Rock && n !== Tile.Rock) {
          edge(1, 0x46423c);
          if (dy === -1 || dx === -1) edge(2, 0xa5a198, 0.5);
        }
        if (tile === Tile.Grass && (n === Tile.ForestFloor || n === Tile.Tree)) edge(2, PAL.grassDark, 0.5);
      }
    }
  }
}

/** Keře a záhony v zahradách. */
function paintBushes(p: Painter, map: WorldMap, at: (x: number, y: number) => number, seed: number): void {
  // Na hřiště, pískoviště a parkoviště keře nepatří.
  const onDecor = (tx: number, ty: number) =>
    map.decor.some((d) => (d.kind === 'oval' ? Math.hypot((tx + 0.5 - d.x) / d.rx, (ty + 0.5 - d.y) / d.ry) < 1.15 : tx >= d.x - 1 && tx <= d.x + d.w && ty >= d.y - 1 && ty <= d.y + d.h));
  for (let ty = 2; ty < map.height - 2; ty++) {
    for (let tx = 2; tx < map.width - 2; tx++) {
      if (at(tx, ty) !== Tile.Grass || onDecor(tx, ty)) continue;
      const h = hash2(tx, ty, seed + 31);
      if (h > 0.05) continue;
      const cx = tx * TILE + 8;
      const cy = ty * TILE + 8;
      p.ellipse(cx + 2, cy + 3, 5, 4, PAL.shadow, 0.25);
      p.blob(cx, cy, 5, 0x24461c, h * 50);
      p.blob(cx - 1, cy - 1, 4, 0x36652a, h * 50);
      p.blob(cx - 2, cy - 2, 2, 0x4f8a38, h * 50);
      if (h < 0.015) for (let i = 0; i < 4; i++) p.px(cx - 3 + Math.floor(p.rnd() * 6), cy - 3 + Math.floor(p.rnd() * 6), PAL.flower[i % 4]);
    }
  }
}

// ---------- Zahrádky, břehy, les, zastávka ----------

/** Za domky zahrádky: záhony s řádky zeleniny a laťkový plot s brankou. */
function paintGardens(p: Painter, map: WorldMap, at: (x: number, y: number) => number, seed: number): void {
  for (const b of map.buildings) {
    if (b.name !== 'Dům') continue;
    const gx0 = b.x - 1;
    const gy0 = b.y - 3;
    const gw = b.w + 2;
    const gh = 3;
    let free = true;
    for (let y = gy0; y < gy0 + gh; y++) for (let x = gx0; x < gx0 + gw; x++) if (at(x, y) !== Tile.Grass) free = false;
    if (!free) continue;
    const x = gx0 * TILE + 3;
    const y = gy0 * TILE + 3;
    const w = gw * TILE - 6;
    const h = gh * TILE - 3;
    // Záhony: střídavě hlína a řádek rostlin
    const v = hash2(b.x, b.y, seed + 61);
    const crop = v < 0.33 ? 0x4f8a38 : v < 0.66 ? 0x6aa040 : 0x3a7a3a;
    for (let j = 4; j < h - 4; j += 5) {
      p.rect(x + 4, y + j, w - 8, 3, 0x6a4e30);
      p.noise(x + 4, y + j, w - 8, 3, [0x5a4026, 0x7a5a38], 0.3);
      for (let i = x + 5; i < x + w - 5; i += 2) p.px(i, y + j + 1, crop);
      for (let i = x + 6; i < x + w - 5; i += 4) p.px(i, y + j, shade(crop, 1.3));
    }
    // Plot s brankou (mezera vpravo dole)
    const fence = 0xd8c8a0;
    const post = 0x7a6a4a;
    p.rect(x, y, w, 1, fence);
    p.rect(x, y, 1, h, fence);
    p.rect(x + w - 1, y, 1, h, fence);
    p.rect(x, y + h - 1, w - 10, 1, fence);
    for (let i = 0; i < w; i += 4) {
      p.px(x + i, y, post);
      if (i < w - 10) p.px(x + i, y + h - 1, post);
    }
    for (let j = 0; j < h; j += 4) {
      p.px(x, y + j, post);
      p.px(x + w - 1, y + j, post);
    }
    p.rect(x + 2, y + h, w - 2, 1, PAL.shadow, 0.25);
  }
}

/** Rákos na břehu a lekníny na klidné vodě. */
function paintShores(p: Painter, map: WorldMap, at: (x: number, y: number) => number, seed: number, lake: (x: number, y: number) => boolean): void {
  for (let ty = 1; ty < map.height - 1; ty++) {
    for (let tx = 1; tx < map.width - 1; tx++) {
      const tile = at(tx, ty);
      const h = hash2(tx, ty, seed + 71);
      const nearWater = [at(tx + 1, ty), at(tx - 1, ty), at(tx, ty + 1), at(tx, ty - 1)].includes(Tile.Water);
      if (tile === Tile.Grass && nearWater && h < 0.45) {
        for (let i = 0; i < 9; i++) {
          const rx = tx * TILE + 2 + Math.floor(p.rnd() * 12);
          const ry = ty * TILE + 2 + Math.floor(p.rnd() * 12);
          p.px(rx, ry, 0x5a7a2a);
          p.px(rx + 1, ry - 1, 0x7a9a3a);
          if (p.rnd() < 0.3) p.rect(rx, ry - 2, 1, 2, 0x6a4024);
        }
      }
      if (lake(tx, ty) && lake(tx, ty - 1) && h < 0.07) {
        // Leknín: zelený list se zářezem, občas květ
        const cx = tx * TILE + 8;
        const cy = ty * TILE + 8;
        p.ellipse(cx, cy, 3, 2, 0x3a7a3a);
        p.px(cx + 2, cy, 0x2a5f93);
        p.px(cx - 1, cy - 1, 0x5a9a4a);
        if (h < 0.025) p.px(cx, cy, 0xf0c0d8);
      }
    }
  }
}

/** Les: padlé kmeny, muchomůrky a kapradí. */
function paintForestDetails(p: Painter, map: WorldMap, at: (x: number, y: number) => number, seed: number): void {
  for (let ty = 0; ty < map.height; ty++) {
    for (let tx = 0; tx < map.width; tx++) {
      if (at(tx, ty) !== Tile.ForestFloor) continue;
      const h = hash2(tx, ty, seed + 83);
      const x = tx * TILE;
      const y = ty * TILE;
      if (h < 0.03) {
        p.rect(x + 2, y + 7, 12, 3, 0x5a3e24);
        p.rect(x + 2, y + 7, 12, 1, 0x7a5636);
        p.ellipse(x + 13, y + 8, 1, 1, 0xb08a5a);
        p.px(x + 6, y + 6, 0x3f6a30);
      } else if (h < 0.06) {
        for (const [mx, my] of [[5, 6], [9, 9], [6, 11]]) {
          p.rect(x + mx, y + my, 2, 2, 0xd02a1a);
          p.px(x + mx, y + my, 0xffffff);
        }
      } else if (h < 0.14) {
        const cx = x + 8;
        const cy = y + 8;
        for (let a = 0; a < 6; a++) {
          const ang = (a / 6) * Math.PI * 2 + h * 10;
          p.line(cx, cy, cx + Math.cos(ang) * 4, cy + Math.sin(ang) * 4, 0x4a8a3a);
        }
      }
    }
  }
}

// ---------- Stromy ----------

function paintTree(p: Painter, tx: number, ty: number, seed: number): void {
  const h = hash2(tx, ty, seed + 77);
  const cx = tx * TILE + 8 + Math.round((h - 0.5) * 4);
  const cy = ty * TILE + 8 + Math.round((hash2(ty, tx, seed) - 0.5) * 4);
  if (h < 0.62) {
    // Smrk (ADR-040): patra zubatých větví od okraje ke špičce, osvětlené zleva shora.
    const r = 9 + Math.floor(h * 13) % 3;
    const teeth = 8 + Math.floor(h * 7) % 3;
    const phase = h * 20;
    const tiers: Array<[number, Color, Color]> = [
      [1, 0x10241a, 0x10241a],
      [0.94, 0x1a3a28, 0x245034],
      [0.7, 0x22492f, 0x2f6040],
      [0.45, 0x2c5a3a, 0x3d7650],
      [0.22, 0x3a7048, 0x5a9a64],
    ];
    for (let j = -r - 1; j <= r + 1; j++) {
      for (let i = -r - 1; i <= r + 1; i++) {
        const d = Math.hypot(i, j);
        const ang = Math.atan2(j, i);
        const jag = 0.74 + 0.26 * Math.abs(Math.cos((teeth * ang) / 2 + phase));
        let c: Color | null = null;
        for (const [k, dark, light] of tiers) {
          const tierPhase = phase + k * 3;
          const jg = 0.74 + 0.26 * Math.abs(Math.cos((teeth * ang) / 2 + tierPhase));
          if (d <= r * k * (k === 1 ? jag : jg)) c = i + j < -1 ? light : i + j > 2 ? dark : mix(dark, light, 0.5);
        }
        if (c !== null) p.px(cx + i, cy + j, c);
      }
    }
    p.px(cx, cy, 0x7ab884);
    p.px(cx - 1, cy - 1, 0x5a9a64);
  } else {
    // Listnáč (buk, javor): shluk kulatých chomáčů, každý s vlastním světlem a stínem.
    const r = 9 + Math.floor(h * 10) % 3;
    const lobes: Array<[number, number, number]> = [[0, 0, r * 0.62]];
    const n = 5;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + h * 9;
      lobes.push([Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * (0.5 + hash2(k, tx, ty) * 0.12)]);
    }
    for (const [ox, oy, lr] of lobes) p.blob(cx + ox, cy + oy, lr + 1, 0x16301a, h * 30);
    // Spodní chomáče nejdřív (tmavší), horní a levé poslední (světlejší).
    const order = [...lobes].sort((a, b) => b[0] + b[1] - (a[0] + a[1]));
    for (const [ox, oy, lr] of order) {
      const lit = ox + oy < 0;
      p.blob(cx + ox, cy + oy, lr, lit ? 0x3a6e2e : 0x2c5824, h * 30);
      p.blob(cx + ox - 1, cy + oy - 1, lr * 0.62, lit ? 0x4e8a3a : 0x3a6e2e, h * 30);
      p.blob(cx + ox - 2, cy + oy - 2, lr * 0.28, lit ? 0x78b052 : 0x4e8a3a, h * 30);
    }
    p.noise(cx - r + 2, cy - r + 2, r, r, [0x8ac060, 0x6aa048], 0.06);
  }
}

// ---------- Budovy ----------

const ROOF_COLORS: Record<number, Color> = {
  [Tile.RoofRed]: 0xa8432e,
  [Tile.RoofGray]: 0x60646e,
  [Tile.RoofBrown]: 0x7a5236,
};
const WALLS: Color[] = [0xd8cbb0, 0xe2dccc, 0xd6c28e, 0xc8b8a0, 0xe0c8b8];

export function paintBuilding(p: Painter, b: Building, seed: number): void {
  const x = b.x * TILE;
  const y = b.y * TILE;
  const w = b.w * TILE;
  const h = b.h * TILE;
  const v = hash2(b.x, b.y, seed + 5);
  const wall = WALLS[Math.floor(v * WALLS.length)];
  const roof = ROOF_COLORS[b.roof] ?? 0x7a5236;
  const face = 8;
  const tall = Math.min(10, h - 16);

  switch (b.name) {
    case 'Kostel':
      church(p, x, y, w, h);
      return;
    case 'Obchod':
      flat(p, x, y, w, h - face, 0xa49a88, v);
      facade(p, x, y + h - face, w, face, 0xe8e2d0, 'shop', v);
      awning(p, x + 4, y + h, w - 8);
      return;
    case 'Obecní úřad':
      flat(p, x, y, w, h - face, 0x8e8e94, v);
      skylights(p, x + 8, y + 8, w - 16, 3);
      facade(p, x, y + h - face, w, face, 0xd8d0b8, 'office', v);
      flag(p, x + w - 6, y + h + 2);
      return;
    case 'Zdravotní středisko':
      flat(p, x, y, w, h - face, 0xd8d8d4, v, false);
      p.rect(x + w / 2 - 6, y + (h - face) / 2 - 2, 12, 4, 0xd02020);
      p.rect(x + w / 2 - 2, y + (h - face) / 2 - 6, 4, 12, 0xd02020);
      facade(p, x, y + h - face, w, face, 0xf2f2ee, 'office', v);
      return;
    case 'Škola':
      flat(p, x, y, w, h - face, 0xa8a08e, v);
      skylights(p, x + 10, y + 10, w - 20, 4);
      facade(p, x, y + h - face, w, face, 0xd6b878, 'office', v);
      return;
    case 'Pila':
      corrugated(p, x, y, w, h - face, 0x8a6a4a, true);
      facade(p, x, y + h - face, w, face, 0x6a4a2e, 'barn', v);
      return;
    case 'Garáž':
      corrugated(p, x, y, w, h - face, 0x6a7a86, false);
      facade(p, x, y + h - face, w, face, 0x8a8a88, 'garage', v);
      p.ellipse(x + w / 2, y + h + 6, 6, 3, 0x1a1a1e, 0.45);
      return;
    case 'Chata':
      pitched(p, x, y, w, h - tall, 0x4e3624, v, true);
      facade(p, x, y + h - tall, w, tall, 0x7a5632, 'house', v);
      return;
    case 'Hasiči':
      firehouse(p, x, y, w, h, 8, v);
      return;
    case 'Vesta':
      pitched(p, x, y, w, h - face, roof, v, false);
      facade(p, x, y + h - face, w, face, 0xe0d4b8, 'shop', v);
      awning(p, x + 3, y + h, w - 6);
      return;
    case 'Omyx':
      // Plechová bouda u řeky.
      corrugated(p, x, y, w, h - face, 0x6a6a5a, true);
      facade(p, x, y + h - face, w, face, 0x8a7a5a, 'barn', v);
      return;
    case 'Školka':
      pitched(p, x, y, w, h - face, roof, v, false);
      facade(p, x, y + h - face, w, face, 0xf0d870, 'office', v);
      return;
    case 'Tělocvična':
      flat(p, x, y, w, h - face, 0x9a968e, v);
      skylights(p, x + 8, y + 8, w - 16, 4);
      facade(p, x, y + h - face, w, face, 0xd6b878, 'office', v);
      return;
    case 'Kontejner':
      container(p, x, y, w, h, v);
      return;
    case 'Hospůdka u Hráze':
      pitched(p, x, y, w, h - tall, roof, v, true);
      facade(p, x, y + h - tall, w, tall, 0xd8c098, 'pub', v);
      p.rect(x + 4, y + h + 3, 10, 2, 0x7a5636);
      return;
    case 'Hospoda':
      pitched(p, x, y, w, h - tall, roof, v, false);
      facade(p, x, y + h - tall, w, tall, 0xe8d8b0, 'pub', v);
      // Sudy a lavice před hospodou.
      for (let i = 0; i < 2; i++) {
        p.ellipse(x + 5 + i * 6, y + h + 5, 2, 2, 0x6a4424);
        p.px(x + 5 + i * 6, y + h + 5, 0x3a2414);
      }
      p.rect(x + w - 18, y + h + 3, 12, 2, 0x7a5636);
      return;
    default:
      pitched(p, x, y, w, h - tall, roof, v, true);
      facade(p, x, y + h - tall, w, tall, wall, 'house', v);
  }
}

/**
 * Šikmá střecha (ADR-040): sedlová, nebo valbová u skoro čtvercových domů. Každá plocha má
 * přechod od hřebene k okapu, řady tašek s polodrážkou, opotřebení a mech, okap, komín se stínem;
 * některé domy mají solární panely, satelit nebo střešní okno. Světlo zleva shora.
 */
function pitched(p: Painter, x: number, y: number, w: number, h: number, base: Color, v: number, chimney: boolean): void {
  const horizontal = w >= h;
  const hip = Math.max(w, h) / Math.min(w, h) < 1.6 && v < 0.7;
  const half = Math.min(w, h) / 2;
  const old = v > 0.55;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      // Vzdálenost k okapu na každé straně; plocha = nejbližší okap (valba), jinak jen dvě plochy.
      const top = j;
      const bottom = h - 1 - j;
      const left = i;
      const right = w - 1 - i;
      let face: 'n' | 's' | 'w' | 'e';
      let d: number;
      if (hip) {
        d = Math.min(top, bottom, left, right);
        face = d === top ? 'n' : d === left ? 'w' : d === bottom ? 's' : 'e';
      } else if (horizontal) {
        face = top <= bottom ? 'n' : 's';
        d = Math.min(top, bottom);
      } else {
        face = left <= right ? 'w' : 'e';
        d = Math.min(left, right);
      }
      const t = 1 - Math.min(1, d / half); // 0 u okapu, 1 u hřebene
      const lit = { n: 1.12, w: 1.0, s: 0.8, e: 0.68 }[face];
      let f = lit + 0.16 * t;
      // Tašky: řady po 3 px ve směru spádu, spáry po 4 px s posunem o půl tašky.
      const along = face === 'n' || face === 's' ? i : j;
      const course = Math.floor(d / 3);
      const k = d % 3;
      const col = (along + (course % 2) * 2) % 4;
      if (k === 0) f *= 0.86;
      else if (k === 2) f *= 1.05;
      if (col === 0 && k !== 0) f *= 0.93;
      const tileNo = Math.floor((along + (course % 2) * 2) / 4);
      const n = hash2(tileNo, course * 7 + (face === 'n' || face === 'w' ? 0 : 3), Math.floor(v * 1000));
      f *= 0.95 + n * 0.1;
      let c = shade(base, f);
      if (old && n > 0.9 && (face === 's' || face === 'e')) c = mix(c, 0x5a6a2a, 0.35);
      // Nároží valby a hřeben: světlá hrana na osvětlené straně.
      const ridge = hip ? Math.abs(d - Math.min(...[top, bottom, left, right].filter((q) => q !== d))) < 1 : false;
      if (ridge || (!hip && Math.abs((horizontal ? top - bottom : left - right)) <= 1)) c = shade(base, face === 'n' || face === 'w' ? 1.45 : 0.62);
      p.px(x + i, y + j, c);
    }
  }
  // Okap: tmavý obrys a světlý žlab dole.
  p.frame(x, y, w, h, shade(base, 0.42));
  p.rect(x + 1, y + h - 1, w - 2, 1, 0xa8acb0);
  p.rect(x + 1, y + h - 1, w - 2, 1, 0x6e7276, 0.3);
  if (chimney) {
    const cx = x + 4 + Math.floor(v * (w - 12));
    const cy = y + 3 + Math.floor(v * 7) % Math.max(1, Math.floor(h / 2) - 4);
    p.rect(cx + 2, cy + 2, 6, 6, PAL.shadow, 0.3);
    p.rect(cx, cy, 6, 6, 0x8a4a34);
    p.rect(cx, cy, 6, 1, 0xb87a5a);
    p.rect(cx, cy, 1, 6, 0xa86a50);
    p.rect(cx + 1, cy + 3, 5, 1, 0x6a3424);
    p.rect(cx + 1, cy + 1, 4, 2, 0x1a1412);
    chimneys.push({ x: cx + 3, y: cy + 2 });
  }
  const sx = x + Math.floor(w * 0.62);
  if (v > 0.3 && v < 0.5 && w >= 40) {
    // Solární panely na jižní ploše.
    const py = y + Math.floor(h / 2) + 2;
    const pw = Math.min(18, w - (sx - x) - 4);
    const ph = Math.max(4, Math.min(8, Math.floor(h / 2) - 4));
    p.rect(sx + 1, py + 1, pw, ph, PAL.shadow, 0.3);
    p.rect(sx, py, pw, ph, 0x1e2a4a);
    for (let q = 3; q < pw; q += 4) p.rect(sx + q, py, 1, ph, 0x3a5080);
    p.rect(sx, py + Math.floor(ph / 2), pw, 1, 0x3a5080);
    p.frame(sx, py, pw, ph, 0xb8c0c8);
    p.px(sx + 1, py + 1, 0x8ab0e0);
  } else if (v > 0.55 && w > 40) {
    // Střešní okno
    const sy = y + 3;
    p.rect(sx + 1, sy + 1, 7, 5, PAL.shadow, 0.3);
    p.rect(sx, sy, 7, 5, 0x2a3a4a);
    p.frame(sx, sy, 7, 5, 0xe8e4d8);
    p.px(sx + 2, sy + 2, 0xc8e0f0);
  }
  if (v > 0.8) {
    // Satelit
    const dx = x + w - 7;
    const dy = y + h - 7;
    p.ellipse(dx + 1, dy + 1, 3, 2, PAL.shadow, 0.35);
    p.ellipse(dx, dy, 3, 2, 0xe8e8e4);
    p.px(dx - 1, dy - 1, 0xffffff);
    p.px(dx, dy, 0x8a8a8a);
  }
}

/** Hasičská zbrojnice: červená střecha, sušicí věž s majákem, dvoje vrata. */
function firehouse(p: Painter, x: number, y: number, w: number, h: number, face: number, v: number): void {
  const s = Math.min(18, h - face);
  pitched(p, x, y, w, h - face, 0xa83a2a, 0.2, false);
  facade(p, x, y + h - face, w, face, 0xe8e0d0, 'firehouse', v);
  // Věž: čtvercový jehlan, světlá severní a západní plocha.
  const tx = x + w - s;
  const ty = y;
  p.rect(tx + 3, ty + 3, s, s, PAL.shadow, 0.3);
  for (let j = 0; j < s; j++) {
    for (let i = 0; i < s; i++) {
      const dx = i - s / 2 + 0.5;
      const dy = j - s / 2 + 0.5;
      const c = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0xb04a36 : 0x7a2a1e) : dy < 0 ? 0xc85a42 : 0x8e3424;
      p.px(tx + i, ty + j, c);
    }
  }
  p.frame(tx, ty, s, s, 0x4a1a12);
  p.line(tx, ty, tx + s - 1, ty + s - 1, 0x5a2016);
  p.line(tx + s - 1, ty, tx, ty + s - 1, 0x5a2016);
  // Maják a siréna na špičce.
  const cx = tx + Math.floor(s / 2);
  const cy = ty + Math.floor(s / 2);
  p.rect(cx - 2, cy - 2, 4, 4, 0x3a3a40);
  p.rect(cx - 1, cy - 1, 2, 2, 0x4a9aff);
  p.px(cx - 1, cy - 1, 0xd0e8ff);
  sirens.push({ x: cx, y: cy });
}

/** Plochá střecha: atika, štěrk, klimatizace, větrání, skvrny. */
function flat(p: Painter, x: number, y: number, w: number, h: number, base: Color, v: number, units = true): void {
  p.rect(x, y, w, h, base);
  p.noise(x, y, w, h, [shade(base, 0.9), shade(base, 1.08), shade(base, 0.82)], 0.45);
  p.frame(x, y, w, h, shade(base, 0.55));
  p.frame(x + 1, y + 1, w - 2, h - 2, shade(base, 1.3));
  p.frame(x + 2, y + 2, w - 4, h - 4, shade(base, 0.75));
  // Louže / skvrna
  p.ellipse(x + w * 0.3, y + h * 0.6, 4, 2, shade(base, 0.8), 0.6);
  if (!units) return;
  const n = Math.max(1, Math.floor(w / 40));
  for (let i = 0; i < n; i++) {
    const ax = x + 6 + Math.floor(((i + v) * w) / (n + 1)) % (w - 14);
    const ay = y + h - 12;
    p.rect(ax + 1, ay + 1, 8, 6, PAL.shadow, 0.35);
    p.rect(ax, ay, 8, 6, 0xb8bcc0);
    p.frame(ax, ay, 8, 6, 0x6e7276);
    p.ellipse(ax + 4, ay + 3, 2, 2, 0x4a4e52);
    p.px(ax + 4, ay + 3, 0x9aa0a4);
  }
  // Odvětrání
  p.ellipse(x + w - 8, y + 7, 2, 2, 0x3a3a3e);
  p.px(x + w - 9, y + 6, 0x8a8a8e);
}

function skylights(p: Painter, x: number, y: number, w: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const sx = x + Math.floor((i * w) / n);
    p.rect(sx, y, 7, 5, 0x3a4e62);
    p.rect(sx, y, 7, 1, 0x9ac0d8);
    p.rect(sx, y, 1, 5, 0x6a8aa2);
    p.px(sx + 2, y + 2, 0xd0e8f4);
  }
}

/** Vlnitý plech: střídavé světlé a tmavé pruhy, rez. */
/** Velkoobjemový kontejner na sběrném dvoře (ADR-046): plechová vana s žebry, nahoře otevřená, uvnitř odpad. */
function container(p: Painter, x: number, y: number, w: number, h: number, v: number): void {
  const body = v < 0.33 ? 0x3e6a3a : v < 0.66 ? 0x2e5a8a : 0x8a5a2a;
  p.rect(x + 2, y + 3, w - 2, h - 1, 0x000000, 0.3);
  p.rect(x, y + 1, w - 1, h - 2, body);
  p.outline(x, y + 1, w - 1, h - 2);
  p.rect(x + 2, y + 3, w - 5, h - 7, 0x2a2a26);
  p.noise(x + 2, y + 3, w - 5, h - 7, [0x6a5a48, 0x8a8a80, 0x4a6a3a, 0xa89a70], 0.45);
  for (let i = x + 3; i < x + w - 3; i += 5) p.rect(i, y + h - 4, 1, 2, 0x000000, 0.25);
  p.rect(x, y + 1, w - 1, 1, 0xffffff, 0.18);
}

function corrugated(p: Painter, x: number, y: number, w: number, h: number, base: Color, rusty: boolean): void {
  for (let i = 0; i < w; i++) p.rect(x + i, y, 1, h, i % 3 === 0 ? shade(base, 1.25) : i % 3 === 1 ? base : shade(base, 0.72));
  if (rusty) p.noise(x, y, w, h, [0x8a4a22, 0x6a3a1a, 0x9a5a2a], 0.08);
  p.frame(x, y, w, h, shade(base, 0.45));
  p.rect(x, y + Math.floor(h / 2), w, 1, shade(base, 0.6));
}

/** Kostel: loď se sedlovou střechou a věž s jehlanem a křížem. */
function church(p: Painter, x: number, y: number, w: number, h: number): void {
  const slate = 0x52565e;
  pitched(p, x, y + w, w, h - w - 8, slate, 0.52, false);
  facade(p, x, y + h - 8, w, 8, 0xe8e0cc, 'church', 0.5);
  // Věž: jehlan ze čtyř trojúhelníků (sever a západ osvětlené).
  const s = w;
  const cx = x + s / 2;
  const cy = y + s / 2;
  for (let j = 0; j < s; j++) {
    for (let i = 0; i < s; i++) {
      const dx = i - s / 2 + 0.5;
      const dy = j - s / 2 + 0.5;
      const c = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0x6a7078 : 0x3e424a) : dy < 0 ? 0x767c84 : 0x464a52;
      p.px(x + i, y + j, c);
    }
  }
  p.frame(x, y, s, s, 0x2a2c30);
  p.line(x, y, x + s - 1, y + s - 1, 0x2e3036);
  p.line(x + s - 1, y, x, y + s - 1, 0x2e3036);
  // Zlatý kříž na špičce
  p.rect(cx - 1, cy - 4, 2, 8, 0xe8c040);
  p.rect(cx - 3, cy - 2, 6, 2, 0xe8c040);
}

type FacadeKind = 'house' | 'shop' | 'office' | 'pub' | 'barn' | 'garage' | 'church' | 'firehouse';

/**
 * Průčelí (jižní stěna) pod střechou (ADR-040): stín pod okapem, sokl, okna s rámy,
 * u domů okenice a truhlíky s kytkami, dveře se schodkem; výloha, vrata, zbrojnice.
 */
function facade(p: Painter, x: number, y: number, w: number, h: number, wall: Color, kind: FacadeKind, v: number): void {
  p.rect(x, y, w, h, wall);
  p.noise(x, y, w, h, [shade(wall, 0.92), shade(wall, 1.05)], 0.25);
  // Stín přesahu střechy a sokl.
  p.rect(x, y, w, 1, shade(wall, 0.5));
  p.rect(x, y + 1, w, 1, shade(wall, 0.75));
  const plinth = h >= 9 ? 2 : 1;
  p.rect(x, y + h - plinth, w, plinth, shade(wall, 0.68));
  p.noise(x, y + h - plinth, w, plinth, [shade(wall, 0.6), shade(wall, 0.76)], 0.4);
  p.rect(x, y, 1, h, shade(wall, 1.12));
  p.rect(x + w - 1, y, 1, h, shade(wall, 0.72));
  const glass = 0x34485e;
  const glassHi = 0x9ac0d8;
  const frameC = 0xf2efe6;
  const top = y + 2;
  const bottom = y + h - plinth;
  const door = Math.floor(w / 2) - 2 + (v > 0.5 ? 7 : -7);
  if (kind === 'shop') {
    // Výloha s rámy a barevný pás s nápisem nahoře.
    p.rect(x + 2, top, w - 4, 2, v > 0.5 ? 0xd83a2a : 0x2a7ad8);
    for (let i = x + 4; i < x + w - 6; i += 5) p.rect(i, top, 3, 1, 0xf2efe6, 0.8);
    const gy = top + 3;
    const gh = bottom - gy;
    windows.push({ x: x + 3, y: gy, w: w - 6, h: gh });
    p.rect(x + 3, gy, w - 6, gh, glass);
    p.rect(x + 3, gy, w - 6, 1, glassHi);
    for (let i = x + 3; i < x + w - 3; i += 9) p.rect(i, gy, 1, gh, 0x8a8680);
    p.line(x + 6, gy + gh - 1, x + 6 + gh, gy, 0xc8e0f0, 0.35);
    return;
  }
  if (kind === 'garage' || kind === 'firehouse') {
    const n = kind === 'firehouse' ? Math.max(2, Math.floor(w / 26)) : 2;
    const dw = Math.floor((w - 6) / n) - 4;
    for (let k = 0; k < n; k++) {
      const gx = x + 4 + k * (dw + 4);
      const col = kind === 'firehouse' ? 0xc8302a : 0x9a9e9e;
      p.rect(gx - 1, top - 1, dw + 2, bottom - top + 1, kind === 'firehouse' ? frameC : shade(wall, 0.6));
      p.rect(gx, top, dw, bottom - top, col);
      for (let j = top + 1; j < bottom; j += 2) p.rect(gx, j, dw, 1, shade(col, 0.78));
      if (kind === 'firehouse') {
        // Prosklený pás ve vratech.
        p.rect(gx + 2, top + 1, dw - 4, 1, glass);
        p.px(gx + 2, top + 1, glassHi);
        windows.push({ x: gx + 2, y: top + 1, w: dw - 4, h: 1 });
      }
    }
    return;
  }
  if (kind === 'barn') {
    p.rect(x + w / 2 - 8, top, 16, bottom - top, 0x3e2a18);
    p.line(x + w / 2 - 8, top, x + w / 2 + 7, bottom - 1, 0x5e4026);
    p.line(x + w / 2 + 7, top, x + w / 2 - 8, bottom - 1, 0x5e4026);
    return;
  }
  const church = kind === 'church';
  const ww = church ? 3 : kind === 'office' ? 6 : 5;
  const step = church ? 8 : kind === 'office' ? 9 : 10;
  const flowers = kind === 'house' && v > 0.25;
  const shutters = kind === 'house' && v > 0.6;
  const flowerC = [0xe8405a, 0xf0c040, 0xd860c0][Math.floor(v * 30) % 3];
  for (let i = x + 4; i < x + w - ww - 2; i += step) {
    if (Math.abs(i - (x + door)) < ww + 2) continue;
    const gh = bottom - top - 1;
    if (church) {
      p.rect(i, top, ww, gh, glass);
      p.px(i + 1, top, glassHi);
      windows.push({ x: i, y: top, w: ww, h: gh });
      continue;
    }
    p.rect(i, top, ww, gh, frameC);
    p.rect(i + 1, top + 1, ww - 2, gh - 2, glass);
    p.px(i + 1, top + 1, glassHi);
    if (ww >= 6) p.rect(i + Math.floor(ww / 2), top + 1, 1, gh - 2, frameC);
    windows.push({ x: i + 1, y: top + 1, w: ww - 2, h: gh - 2 });
    if (shutters) {
      p.rect(i - 1, top, 1, gh, 0x2e5a3a);
      p.rect(i + ww, top, 1, gh, 0x2e5a3a);
    }
    if (flowers && hash2(i, y, 9) > 0.3) {
      p.rect(i, bottom - 1, ww, 1, 0x6a4424);
      for (let q = 0; q < ww; q += 2) p.px(i + q, bottom - 2, q % 4 ? flowerC : 0x4a8a3a);
    }
  }
  // Dveře se schodkem (hospoda dvoukřídlé).
  const dw = kind === 'pub' ? 7 : 5;
  p.rect(x + door - 1, top - 1, dw + 2, bottom - top + 1, shade(wall, 0.6));
  p.rect(x + door, top, dw, bottom - top, kind === 'pub' ? 0x5a3418 : 0x6a4424);
  p.rect(x + door + 1, top + 1, dw - 2, 2, kind === 'pub' ? 0x7a4a24 : 0x8a5a34);
  if (kind === 'pub') p.rect(x + door + 3, top, 1, bottom - top, 0x3a2010);
  p.px(x + door + dw - 2, top + 3, 0xd8b040);
  p.rect(x + door - 1, y + h, dw + 2, 1, 0xb8b4ac);
  if (kind === 'pub') {
    // Vývěsní štít s pivem a lucerny u dveří.
    p.rect(x + door - 8, top, 5, 4, 0xd8a020);
    p.rect(x + door - 7, top + 1, 3, 2, 0xf0e0a0);
    p.px(x + door - 6, top, 0xffffff);
    lanterns.push({ x: x + door - 2, y: top + 1 }, { x: x + door + dw + 1, y: top + 1 });
    p.px(x + door - 2, top + 1, 0xf0d070);
    p.px(x + door + dw + 1, top + 1, 0xf0d070);
  }
}

/** Pruhovaná markýza přes chodník před obchodem. */
function awning(p: Painter, x: number, y: number, w: number): void {
  p.rect(x + 2, y + 5, w, 2, PAL.shadow, 0.3);
  for (let i = 0; i < w; i++) p.rect(x + i, y, 1, 5, Math.floor(i / 3) % 2 ? 0xd83a2a : 0xf0ece0);
  p.rect(x, y + 4, w, 1, 0x8a2a1a);
}

/** Stožár s českou vlajkou. */
function flag(p: Painter, x: number, y: number): void {
  p.rect(x + 1, y + 1, 2, 2, PAL.shadow, 0.4);
  p.px(x, y, 0x3a3a3a);
  p.rect(x + 1, y - 6, 7, 2, 0xf2f2f2);
  p.rect(x + 1, y - 4, 7, 2, 0xd02020);
  for (let i = 0; i < 3; i++) p.rect(x + 1, y - 6 + i, 3 - i, 1, 0x2050c0);
  p.rect(x + 1, y - 3, 1, 1, 0x2050c0);
  void mix;
}
