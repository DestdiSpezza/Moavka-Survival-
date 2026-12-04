import { createRng } from './rng';
import { clamp } from './math';

/** Barevný nádech obrazu podle denní doby (ADR-039): ráno růžové, odpoledne zlaté, noc modrá. */
export interface Grade {
  color: number;
  alpha: number;
}

/** Klíčové body dne: hodina, barva závoje, jeho síla. Mezi nimi se plynule přechází. */
const KEYS: Array<[number, number, number]> = [
  [0, 0x0a1030, 0.5],
  [4.5, 0x0a1030, 0.5],
  [6, 0x6a4a80, 0.26],
  [7, 0xffc080, 0.08],
  [8, 0xffffff, 0],
  [15.5, 0xffffff, 0],
  [17, 0xff9a40, 0.18],
  [18.5, 0xc05060, 0.22],
  [20, 0x2a2060, 0.38],
  [21, 0x0a1030, 0.5],
  [24, 0x0a1030, 0.5],
];

const RAIN_GRAY = 0x34404c;

export function mixColor(a: number, b: number, t: number): number {
  const ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** Závoj přes svět pro danou minutu dne; déšť (0–1) obraz zašedí. */
export function skyGrade(minute: number, rain = 0): Grade {
  const h = (((minute / 60) % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const [h0, c0, a0] = KEYS[i];
  const [h1, c1, a1] = KEYS[i + 1];
  const t = h1 > h0 ? (h - h0) / (h1 - h0) : 0;
  let color = mixColor(c0, c1, t);
  let alpha = a0 + (a1 - a0) * t;
  if (rain > 0) {
    color = mixColor(color, RAIN_GRAY, rain * clamp(1 - alpha / 0.5, 0, 1));
    alpha = Math.max(alpha, 0.2 * rain);
  }
  return { color, alpha };
}

/** Herní den trvá 12 minut (viz clock.ts). */
const DAY_SECONDS = 720;
const FADE = 15;

/** Kdy v daném dni prší: začátek a délka v sekundách od začátku dne, nebo nic. */
export function rainWindow(day: number, seed: number): { start: number; length: number } | null {
  const rng = createRng((seed * 31 + day * 7919) >>> 0);
  if (rng() > 0.4) return null;
  const length = 70 + Math.floor(rng() * 90);
  // První den neprší hned na začátku (hráč se rozkoukává).
  const from = day === 0 ? 300 : 0;
  const start = from + Math.floor(rng() * (DAY_SECONDS - from - length));
  return { start, length };
}

/** Síla deště (0–1) v daném okamžiku hry, s náběhem a doběhem. */
export function rainAt(elapsed: number, seed: number): number {
  const day = Math.floor(elapsed / DAY_SECONDS);
  const w = rainWindow(day, seed);
  if (!w) return 0;
  const t = elapsed - day * DAY_SECONDS - w.start;
  if (t < 0 || t > w.length) return 0;
  return clamp(Math.min(t, w.length - t) / FADE, 0, 1);
}
