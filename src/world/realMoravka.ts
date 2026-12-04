import { TILE } from '../config';
import { createRng } from '../systems/rng';
import { distToPolyline, joinPaths, offsetPath, pointAlong, polylineLength, type Pt, resample, reversed } from './geom';
import type { Building, Crosswalk, Decor, RoadLine, StreamLine, WorldMap, Zone } from './moravka';
import { MAP_W } from './moravka';
import { Tile } from './tiles';

/**
 * Morávka podle mapy.cz (ADR-046): křižovatka u hospody eRko, silnice na sever k Raškovicím
 * (vlevo nahoře), na jihozápad podél Vlaského potoka a hlavní silnice na jih kolem školy
 * a podél řeky Morávky až k hrázi. Na pravém břehu druhá silnice, nahoře se obě spojují.
 * Přehrada pod vesnicí na mapě.cz není, je přidaná zkráceně.
 *
 * Souřadnice jsou v dlaždicích (16 px); body silnic a řek jsou odečtené ze screenshotu mapy.cz.
 */

// ---------- Silnice (osy) ----------
// Body jsou v pixelech screenshotu mapy.cz (1376×1072), převedené na dlaždice (11,47 px = 1 dlaždice).
const S = 11.47;
/** Morávka je vyšší než ostatní oblasti: pod vesnicí je hráz a přehrada. */
export const MORAVKA_H = 110;
const p = (pts: Array<[number, number]>): Pt[] => pts.map(([x, y]) => [x / S, y / S]);

/** Křižovatka u hospody: střed vesnice. */
const CROSS: Pt = [462 / S, 200 / S];
/** Odbočka na pravém břehu: na východ a na jih k hrázi. */
const EAST_JUNCTION: Pt = [1255 / S, 200 / S];
/** Hráz: zeď v řádku DAM_ROW, pod ní nádrž. Po koruně vede silnice. */
const DAM_ROW = 97;
const CREST_W: Pt = [100, DAM_ROW - 0.5];
const CREST_E: Pt = [113, DAM_ROW - 0.5];

/** Horní spojka: silnice od eRka se nahoře stáčí na pravý břeh (žádný výjezd z mapy). */
const TOP: Pt = [72, 1.4];
/** Od horní spojky přes most přes Morávku k eRku. */
const NORTH: Pt[] = [TOP, [67, 2.6], ...p([[745, 40], [715, 78], [670, 118], [600, 145], [540, 165]]), CROSS];
/** Na Raškovice: z křižovatky na sever, výjezd vlevo nahoře. */
const NW: Pt[] = [CROSS, ...p([[420, 150], [370, 95], [300, 0]])];
/** Hlavní silnice na jih: zastávka, škola, podél řeky k hrázi. */
const SOUTH: Pt[] = [CROSS, ...p([[490, 240], [520, 290], [560, 370], [600, 455], [700, 560], [800, 650], [900, 735], [1000, 820], [1060, 880], [1110, 960], [1150, 1040], [1160, 1072]]), [101, 95], CREST_W];
/** Na jihozápad podél Vlaského potoka, dole do lesa. */
const SW: Pt[] = [CROSS, ...p([[400, 245], [345, 290], [300, 335], [290, 400], [270, 460], [220, 520], [160, 590], [115, 660], [92, 730], [80, 850], [72, 1000], [68, 1072]]), [5.6, 100]];
const CREST: Pt[] = [CREST_W, CREST_E];
/** Pravý břeh od horní spojky k odbočce. */
const EAST_N: Pt[] = [TOP, [78.5, 1.8], ...p([[960, 60], [1050, 115], [1150, 160]]), EAST_JUNCTION];
const EAST_E: Pt[] = [EAST_JUNCTION, ...p([[1376, 250]])];
/** Pravý břeh na jih až na hráz. */
const EAST_S: Pt[] = [EAST_JUNCTION, ...p([[1215, 290], [1250, 400], [1300, 500], [1335, 600], [1310, 720], [1275, 850], [1265, 1000], [1270, 1072]]), CREST_E];

const ROADS: RoadLine[] = [
  { kind: 'main', width: 2.6, pts: NORTH },
  { kind: 'main', width: 2.4, pts: NW },
  { kind: 'main', width: 2.6, pts: SOUTH },
  { kind: 'main', width: 2.4, pts: SW },
  { kind: 'main', width: 2.4, pts: CREST },
  { kind: 'main', width: 2.6, pts: joinPaths(EAST_N, EAST_E) },
  { kind: 'main', width: 2.2, pts: EAST_S },
  // Ulice u úřadu (u Domu u Petra) a pod ní.
  { kind: 'side', width: 2, pts: p([[340, 315], [445, 342]]) },
  { kind: 'side', width: 2, pts: p([[305, 395], [420, 445]]) },
  // Příjezd ke škole.
  { kind: 'side', width: 2, pts: p([[585, 388], [630, 380], [665, 386]]) },
  // Smyčka jihozápadně od školy.
  { kind: 'side', width: 2, pts: p([[592, 463], [500, 505], [490, 530], [555, 708], [640, 655]]) },
  // Ulice na jih až k hrázi (parkoviště).
  { kind: 'side', width: 2, pts: [...p([[800, 650], [780, 700], [778, 850], [790, 1000], [800, 1072]]), [70, 95]] },
  { kind: 'side', width: 2, pts: p([[790, 740], [840, 780]]) },
  // Slepá ulička u silnice k Omyxovi.
  { kind: 'side', width: 2, pts: p([[665, 125], [690, 180]]) },
  // K pile přes Vlaský potok.
  { kind: 'side', width: 2, pts: [...p([[300, 335], [215, 300]]), [12, 25]] },
  { kind: 'side', width: 2, pts: p([[1310, 720], [1376, 760]]) },
  // Silnice po levém břehu (cyklotrasa 6113), napojená nahoře i dole.
  { kind: 'side', width: 2, pts: p([[690, 120], [870, 215], [920, 300], [960, 420], [1010, 500], [1020, 580], [985, 640], [1040, 760], [1075, 870]]) },
  { kind: 'side', width: 2, pts: p([[890, 460], [895, 560]]) },
  // Polní cesty.
  { kind: 'track', width: 1.4, pts: p([[330, 255], [200, 240], [0, 265]]) },
  { kind: 'track', width: 1.4, pts: p([[555, 708], [520, 820], [400, 940], [240, 960]]) },
];

const STREAMS: StreamLine[] = [
  // Vlaský potok (teče k severu).
  { width: 1.6, pts: p([[62, 1072], [70, 900], [78, 760], [98, 680], [135, 610], [195, 540], [245, 470], [262, 400], [268, 335], [255, 270], [240, 170], [255, 80], [270, 0]]) },
  // Řeka Morávka: od hráze na sever k Raškovicím.
  { width: 2.6, pts: [[105.2, DAM_ROW - 1], ...p([[1200, 1072], [1180, 1010], [1155, 920], [1130, 820], [1105, 700], [1090, 580], [1070, 480], [1040, 390], [1000, 300], [950, 225], [890, 170], [830, 115], [760, 65], [700, 30], [640, 0]])] },
  // Potůček vlevo nahoře a přítok z východu.
  { width: 1.2, pts: p([[45, 0], [25, 100], [0, 190]]) },
  { width: 1.2, pts: p([[1376, 315], [1250, 305], [1150, 295], [1060, 272], [985, 262]]) },
];

const LAKE = { cx: 93, top: DAM_ROW + 1, rx: 26, ry: 17 };
/** Kde jsou chodníky: vesnice, ne les a hráz. */
const VILLAGE: Array<[number, number, number, number]> = [[16, 0, 120, 93]];

/** Pojmenované budovy: [jméno, x, y, šířka, výška, střecha]. */
const NAMED: Array<[string, number, number, number, number, number]> = [
  ['Hospoda', 31, 15, 5, 4, Tile.RoofBrown],
  ['Obchod', 37, 22, 4, 3, Tile.RoofRed],
  ['Obecní úřad', 36, 25, 5, 3, Tile.RoofGray],
  ['Vesta', 40, 30, 4, 3, Tile.RoofRed],
  ['Hasiči', 42, 9, 6, 4, Tile.RoofRed],
  ['Zdravotní středisko', 50, 17, 6, 4, Tile.RoofRed],
  ['Školka', 44, 36, 4, 3, Tile.RoofRed],
  ['Škola', 53, 35, 6, 4, Tile.RoofRed],
  ['Pila', 3, 19, 7, 5, Tile.RoofBrown],
  ['Garáž', 26, 20, 4, 4, Tile.RoofGray],
  ['Hospůdka u Hráze', 94, 91, 5, 3, Tile.RoofBrown],
  ['Chata', 112, 87, 3, 3, Tile.RoofBrown],
  ['Dům u Petra', 34, 32, 3, 3, Tile.RoofRed],
  ['Kontejner', 73, 5, 2, 1, Tile.RoofGray],
  ['Kontejner', 76, 5, 2, 1, Tile.RoofGray],
  ['Kontejner', 73, 7, 2, 1, Tile.RoofGray],
];

/** Omyx stojí u sběrného dvora u řeky. */
const OMYX: Pt = [75, 8];

/** Středy domů podle mapy.cz; kam se nevejdou, tam nebudou. */
const HOUSES: Pt[] = [
  [30, 8], [35, 6], [42, 4], [46, 2], [52, 5], [57, 9], [28, 13], [24, 4], [60, 3], [64, 6], [20, 2], [55, 15], [58, 20],
  [88, 6], [95, 9], [100, 12], [108, 11], [113, 14], [97, 23], [108, 24], [115, 30], [105, 40], [110, 33], [117, 40], [112, 52], [102, 58],
  [116, 63], [108, 68], [104, 78], [110, 80], [116, 84], [100, 84], [106, 86], [113, 73], [118, 54], [100, 66], [104, 48],
  [78, 40], [80, 48], [82, 55], [77, 57], [85, 63], [74, 62], [70, 68], [80, 70], [86, 74], [76, 76], [90, 80], [83, 84], [64, 75],
  [65, 85], [74, 86], [90, 70], [72, 50], [68, 56], [74, 30], [80, 32],
  [45, 45], [50, 50], [55, 55], [60, 57], [62, 62], [57, 64], [66, 64], [48, 58], [40, 60], [43, 68], [45, 77], [44, 85], [52, 74],
  [58, 78], [62, 70], [68, 75], [66, 82],
  [25, 30], [28, 34], [32, 36], [35, 38], [30, 40], [26, 48], [30, 52], [22, 60], [18, 66], [20, 30], [16, 50], [33, 22],
];

/** Mapa Morávky. Pokaždé stejná (semínko 1234 jen pro les a velikost domů). */
export function buildMoravka(): WorldMap {
  const rnd = createRng(1234);
  const W = MAP_W;
  const H = MORAVKA_H;
  const t: number[][] = Array.from({ length: H }, () => Array<number>(W).fill(Tile.Grass));
  /** Místa, kam se nestaví domy (dvory, hřiště, tábor…). */
  const reserved: boolean[][] = Array.from({ length: H }, () => Array<boolean>(W).fill(false));
  const set = (x: number, y: number, v: number) => {
    if (x >= 0 && y >= 0 && x < W && y < H) t[y][x] = v;
  };
  const fill = (x: number, y: number, w: number, h: number, v: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, v);
  };
  const reserve = (x: number, y: number, w: number, h: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (reserved[j]?.[i] !== undefined) reserved[j][i] = true;
  };
  const forest = (x: number, y: number, density: number) => {
    if (x >= 0 && y >= 0 && x < W && y < H) t[y][x] = rnd() < density ? Tile.Tree : Tile.ForestFloor;
  };
  const vlasky = STREAMS[0].pts;
  const moravka = STREAMS[1].pts;

  // ---------- Terén: lesy a skály ----------
  for (let y = 0; y < H; y++) {
    const westOfStream = xAtY(vlasky, y);
    const eastOfRiver = xAtY(moravka, y);
    for (let x = 0; x < W; x++) {
      // Les za Vlaským potokem (kromě pily) a za řekou.
      const pila = x <= 14 && y >= 15 && y <= 28;
      if (westOfStream !== null && x < westOfStream - 2.5 && !pila) forest(x, y, 0.36);
      // Zelený břeh řeky (luka a olše podél Morávky).
      if (eastOfRiver !== null && Math.abs(x - eastOfRiver) < 5 && Math.abs(x - eastOfRiver) > 2 && y < DAM_ROW - 2) forest(x, y, 0.18);
      // Zalesněné svahy na jihozápadě (kóta 500).
      if (y >= 70 + 5 * Math.sin(x / 4) + rnd() * 2 && x < 44 - 4 * Math.cos(y / 5) && y < DAM_ROW) forest(x, y, 0.3);
      if (y >= DAM_ROW - 2 + 3 * Math.sin(x / 3) && (x < 66 || x > 118)) forest(x, y, 0.45);
      // Skalnaté rohy na jihu a okraj mapy.
      const corner = Math.hypot(x, H - y);
      if (corner < 10 + rnd() * 3) t[y][x] = Tile.Rock;
      if (x === 0 || x === W - 1 || y === H - 1) t[y][x] = Tile.Rock;
    }
  }

  // ---------- Přehrada ----------
  for (let y = LAKE.top; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const dx = (x + 0.5 - LAKE.cx) / LAKE.rx;
      const dy = (y + 0.5 - LAKE.top) / LAKE.ry;
      if (dx * dx + dy * dy < 1) t[y][x] = Tile.Water;
    }
  }
  fill(66, DAM_ROW, W - 67, 1, Tile.Dam);

  // ---------- Potoky, silnice, chodníky ----------
  rasterize(W, H, STREAMS, (x, y) => set(x, y, Tile.Water));
  for (const road of ROADS) {
    const hw = road.width / 2;
    // Polní cesty jsou jen namalované (po trávě se chodí i jezdí stejně).
    if (road.kind === 'track') continue;
    forTilesNear(W, H, road.pts, hw + 0.15, (x, y) => set(x, y, t[y][x] === Tile.Water || t[y][x] === Tile.Bridge ? Tile.Bridge : Tile.Road));
  }
  // Křižovatka: větší vydlážděná plocha, ať se auta vejdou do zatáčky.
  forTilesNear(W, H, [CROSS, CROSS], 2.2, (x, y) => set(x, y, Tile.Road));
  for (const road of ROADS) {
    if (road.kind === 'track') continue;
    forTilesNear(W, H, road.pts, road.width / 2 + 1.05, (x, y) => {
      if (t[y][x] === Tile.Grass && inVillage(x, y)) set(x, y, Tile.Sidewalk);
    });
  }

  // ---------- Hřiště, dvory, parkoviště ----------
  const decor: Decor[] = [
    { kind: 'oval', x: 64.1, y: 34.4, rx: 4.6, ry: 5 },
    { kind: 'playground', x: 44, y: 40, w: 4, h: 2 },
    { kind: 'parking', x: 42, y: 26, w: 2, h: 3 },
    // Parkoviště u eRka (vlevo od hospody).
    { kind: 'parking', x: 25, y: 15, w: 5, h: 4 },
    { kind: 'court', x: 61, y: 41, w: 7, h: 4 },
    // Parkoviště a hřiště u řeky na jihu.
    { kind: 'parking', x: 66, y: 93, w: 4, h: 2 },
  ];
  for (const d of decor) {
    if (d.kind === 'oval') {
      for (let y = Math.floor(d.y - d.ry - 1); y <= d.y + d.ry + 1; y++) {
        for (let x = Math.floor(d.x - d.rx - 1); x <= d.x + d.rx + 1; x++) {
          const r = Math.hypot((x + 0.5 - d.x) / d.rx, (y + 0.5 - d.y) / d.ry);
          if (r < 1.12) {
            reserved[y][x] = true;
            set(x, y, Tile.Grass);
          }
        }
      }
    } else {
      fill(d.x, d.y, d.w, d.h, d.kind === 'parking' ? Tile.Dirt : Tile.Grass);
      reserve(d.x - 1, d.y - 1, d.w + 2, d.h + 2);
    }
  }
  // Dvůr pily s klády, sběrný dvůr, dvůr autoúprav, mýtina v lese (hrob pro Pohřeb v lese) s průsekem od silnice.
  fill(1, 17, 12, 10, Tile.Dirt);
  reserve(0, 16, 14, 12);
  fill(72, 4, 7, 5, Tile.Dirt);
  reserve(71, 3, 9, 7);
  fill(24, 20, 2, 4, Tile.Dirt);
  reserve(23, 19, 9, 6);
  const camp = { x: 13, y: 71 };
  for (let y = camp.y - 3; y <= camp.y + 3; y++) for (let x = camp.x - 3; x <= camp.x + 3; x++) if (Math.hypot(x - camp.x, y - camp.y) < 3.2 && t[y][x] !== Tile.Water) set(x, y, Tile.ForestFloor);
  for (let x = 8; x < camp.x; x++) for (let y = camp.y - 1; y <= camp.y + 1; y++) if (t[y][x] === Tile.Tree) set(x, y, Tile.ForestFloor);
  reserve(camp.x - 4, camp.y - 4, 9, 9);

  // ---------- Budovy ----------
  const buildings: Building[] = [];
  const building = (name: string, x: number, y: number, w: number, h: number, roof: number) => {
    fill(x, y, w, h, roof);
    // Kolem veřejných budov zůstane volno (dvůr, parkování), mezi domky stačí ulička.
    const m = name === 'Dům' || name === 'Kontejner' || name === 'Dům u Petra' ? 0 : 2;
    reserve(x - m, y - m, w + 2 * m, h + 2 * m);
    buildings.push({ name, x, y, w, h, roof });
  };
  for (const [name, x, y, w, h, roof] of NAMED) building(name, x, y, w, h, roof);
  fill(1, 25, 5, 1, Tile.Logs);
  fill(7, 25, 4, 1, Tile.Logs);
  fill(11, 18, 1, 3, Tile.Logs);

  // Domy podle mapy obce, pak řady domů podél ulic ve vesnici (s předzahrádkou).
  const candidates: Pt[] = [...HOUSES];
  for (const road of ROADS) {
    if (road.kind === 'track' || road === ROADS[4]) continue;
    const len = polylineLength(road.pts);
    for (let d = 3; d < len - 2; d += 4) {
      const p = pointAlong(road.pts, d);
      for (const side of [1, -1]) {
        const off = road.width / 2 + 3.4;
        const cx = p.x - p.dy * off * side;
        const cy = p.y + p.dx * off * side;
        if (inVillage(Math.floor(cx), Math.floor(cy))) candidates.push([cx, cy]);
      }
    }
  }
  const NUDGE: Array<[number, number]> = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]];
  for (const [cx, cy] of candidates) {
    const w = 3 + Math.floor(rnd() * 2);
    const h = 3;
    const spot = NUDGE.map(([dx, dy]) => [Math.round(cx - w / 2) + dx, Math.round(cy - h / 2) + dy]).find(([x, y]) => canPlaceHouse(t, reserved, x, y, w, h));
    if (spot) building('Dům', spot[0], spot[1], w, h, rnd() < 0.62 ? Tile.RoofRed : Tile.RoofGray);
  }

  // Stromy na zahradách a mezi poli (ne u silnic a domů).
  for (let y = 2; y < DAM_ROW - 1; y++) {
    for (let x = 2; x < W - 2; x++) {
      if (t[y][x] !== Tile.Grass || reserved[y][x]) continue;
      let open = true;
      for (let j = -1; j <= 1 && open; j++) for (let i = -1; i <= 1; i++) if (t[y + j][x + i] !== Tile.Grass && t[y + j][x + i] !== Tile.ForestFloor && t[y + j][x + i] !== Tile.Tree) open = false;
      if (open && rnd() < (inVillage(x, y) ? 0.035 : 0.05)) t[y][x] = Tile.Tree;
    }
  }

  // ---------- Zóny ----------
  const zones: Zone[] = [
    { name: 'Cesta na Raškovice', x: 20, y: 0, w: 14, h: 4 },
    { name: 'Hospůdka u Hráze', x: 90, y: 88, w: 12, h: 7 },
    { name: 'Hospoda', x: 24, y: 12, w: 14, h: 9 },
    { name: 'Škola', x: 52, y: 29, w: 18, h: 17 },
    { name: 'Školka', x: 42, y: 34, w: 9, h: 9 },
    { name: 'Zdravotní středisko', x: 48, y: 15, w: 10, h: 8 },
    { name: 'Garáž', x: 22, y: 18, w: 10, h: 7 },
    { name: 'Chata', x: 108, y: 84, w: 10, h: 9 },
    { name: 'Hasiči', x: 40, y: 7, w: 9, h: 7 },
    { name: 'Omyx', x: 70, y: 2, w: 11, h: 9 },
    { name: 'Náves', x: 34, y: 14, w: 14, h: 22 },
    { name: 'Pila', x: 0, y: 15, w: 14, h: 13 },
    { name: 'Přehrada Morávka', x: 60, y: 94, w: W - 60, h: H - 94 },
    { name: 'Les', x: 0, y: 30, w: 12, h: 60 },
  ];

  // ---------- Provoz ----------
  // První trasa vede od Raškovic (levý horní roh): křižovatka → na jih → po hrázi → pravým břehem
  // nahoru → přes horní spojku a most zpátky ke křižovatce → na Raškovice.
  const loop = joinPaths(reversed(NW), SOUTH, CREST, reversed(EAST_S), reversed(EAST_N), NORTH, NW);
  const westSouth = joinPaths(reversed(NW), SW);
  const westNorth = joinPaths(reversed(NW), reversed(NORTH), EAST_N, EAST_E);
  const southLoop = joinPaths(reversed(SW), SOUTH, CREST, reversed(EAST_S), EAST_E);
  // Pruh vpravo; body u okraje mapy (kde trasa začíná a končí) se oříznou.
  const inside = ([x, y]: Pt) => x > 1.4 && y > 0.8 && x < W - 1.4 && y < H - 1.4;
  const lane = (pts: Pt[]) => offsetPath(resample(pts, 1.5), 0.62).filter(inside).map(([x, y]) => ({ x: x * TILE, y: y * TILE }));
  const traffic = [loop, reversed(loop), westSouth, reversed(westSouth), westNorth, reversed(westNorth), southLoop, reversed(southLoop)].map(lane);

  // ---------- Výjezd, místa, zastávky, přechody ----------
  // Výjezd na Raškovice: silnice na sever od eRka, v levém horním rohu.
  const exitAt = pointAlong(reversed(NW), 2);
  const exitArrive = pointAlong(reversed(NW), 8);
  const crosswalks: Crosswalk[] = [
    { road: 0, along: polylineLength(NORTH) - 4.2 },
    { road: 1, along: 4.2 },
    { road: 2, along: 8 },
    { road: 2, along: 18 },
    { road: 3, along: 4.2 },
  ];

  // Zastávka před eRkem: bod na silnici na jihozápad nejblíž dveřím hospody, autobus stojí v pravém pruhu.
  const pub = buildings.find((b) => b.name === 'Hospoda')!;
  const door: Pt = [pub.x + pub.w / 2, pub.y + pub.h];
  let best = { d: Infinity, along: 0 };
  for (let s = 0; s < polylineLength(SW); s += 0.1) {
    const q = pointAlong(SW, s);
    const d = Math.hypot(q.x - door[0], q.y - door[1]);
    if (d < best.d) best = { d, along: s };
  }
  const stop = pointAlong(SW, best.along);
  // Vpravo ve směru jízdy (osa y dolů): (-dy, dx).
  const rx = -stop.dy;
  const ry = stop.dx;
  const busStop = { x: stop.x + rx * 0.62, y: stop.y + ry * 0.62, dx: stop.dx, dy: stop.dy };
  const shelter = { x: stop.x + rx * 2.1 + stop.dx * 1.4, y: stop.y + ry * 2.1 + stop.dy * 1.4 };
  const kobyla = { x: stop.x + rx * 2.4 - stop.dx * 1.2, y: stop.y + ry * 2.4 - stop.dy * 1.2 };
  const garage = buildings.find((b) => b.name === 'Garáž')!;

  return {
    width: W,
    height: H,
    tiles: t,
    buildings,
    zones,
    spawn: { x: Math.floor(CROSS[0]), y: Math.floor(CROSS[1]) },
    hospital: { x: 53, y: 22 },
    phase: 0,
    roads: ROADS,
    streams: STREAMS,
    traffic,
    exits: {
      next: { at: { x: exitAt.x * TILE, y: exitAt.y * TILE }, arrive: { x: exitArrive.x * TILE, y: exitArrive.y * TILE } },
      prev: null,
    },
    spots: {
      dam: { x: 90, y: DAM_ROW - 1 },
      camp,
      smg: { x: 75, y: DAM_ROW },
      damParking: { x: 67, y: 93 },
      hriste: { x: 64, y: 34 },
      dealer: { x: OMYX[0], y: OMYX[1] },
      busStop,
      kobyla,
      denny: { x: garage.x + garage.w / 2 + 2, y: garage.y + garage.h + 1 },
      pubParking: { x: 25, y: 15, w: 5, h: 4 },
    },
    busStops: [
      { x: 47 * TILE + 3, y: 26 * TILE + 2 },
      { x: 52 * TILE + 3, y: 38 * TILE + 2 },
      { x: Math.round(shelter.x * TILE) - 5, y: Math.round(shelter.y * TILE) - 12 },
    ],
    crosswalks,
    decor,
  };
}

/** Je dlaždice ve vesnici (chodníky, lampy)? */
function inVillage(x: number, y: number): boolean {
  return VILLAGE.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);
}

/** Dům stojí na trávě; kolem něj je tráva nebo chodník (ne silnice, potok, jiný dům ani dvůr). */
function canPlaceHouse(t: number[][], reserved: boolean[][], x: number, y: number, w: number, h: number): boolean {
  for (let j = y - 1; j <= y + h; j++) {
    for (let i = x - 1; i <= x + w; i++) {
      const inside = i >= x && i < x + w && j >= y && j < y + h;
      const tile = t[j]?.[i];
      if (reserved[j]?.[i] !== false) return false;
      if (inside ? tile !== Tile.Grass : tile !== Tile.Grass && tile !== Tile.Sidewalk) return false;
    }
  }
  return true;
}

/** x osy čáry v daném řádku (pro čáry, které vedou shora dolů), nebo null. */
function xAtY(pts: readonly Pt[], y: number): number | null {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    if ((y >= ay && y <= by) || (y >= by && y <= ay)) {
      const k = by === ay ? 0 : (y - ay) / (by - ay);
      return ax + (bx - ax) * k;
    }
  }
  return null;
}

/** Projde dlaždice, jejichž střed je od osy blíž než `r`. */
function forTilesNear(W: number, H: number, pts: readonly Pt[], r: number, fn: (x: number, y: number) => void): void {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  for (let y = Math.max(0, Math.floor(y0 - r - 1)); y <= Math.min(H - 1, Math.ceil(y1 + r + 1)); y++) {
    for (let x = Math.max(0, Math.floor(x0 - r - 1)); x <= Math.min(W - 1, Math.ceil(x1 + r + 1)); x++) {
      if (distToPolyline(x + 0.5, y + 0.5, pts) < r) fn(x, y);
    }
  }
}

function rasterize(W: number, H: number, streams: readonly StreamLine[], fn: (x: number, y: number) => void): void {
  for (const s of streams) forTilesNear(W, H, s.pts, s.width / 2, fn);
}
