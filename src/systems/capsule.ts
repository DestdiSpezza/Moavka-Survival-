/**
 * Tvar auta pro srážky: kapsle (úsečka podél auta s poloměrem půl šířky).
 * Arcade tělo Phaseru se neotáčí, takže samo je jen kruh přes střed auta
 * a čumák s kufrem vjížděly do domů i do jiných aut. Kapsle pokryje celou délku
 * a přitom je pořád jen tak široká jako auto (sousední pruhy se nedotýkají).
 */

export interface Capsule {
  /** Zadní a přední konec osy. */
  ax: number;
  ay: number;
  bx: number;
  by: number;
  r: number;
}

export function capsuleOf(x: number, y: number, angle: number, length: number, width: number): Capsule {
  const r = width / 2;
  const half = Math.max(0, length / 2 - r);
  const cx = Math.cos(angle) * half;
  const cy = Math.sin(angle) * half;
  return { ax: x - cx, ay: y - cy, bx: x + cx, by: y + cy, r };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Nejbližší bod úsečky a–b k bodu p (parametr 0..1). */
function closestT(ax: number, ay: number, bx: number, by: number, px: number, py: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  return len2 < 1e-9 ? 0 : clamp01(((px - ax) * dx + (py - ay) * dy) / len2);
}

/**
 * Nejbližší body dvou úseček (osy dvou aut). Stačí přibližně: zkusí oba konce
 * každé úsečky proti té druhé a jedno zpřesnění, což pro krátká auta bohatě stačí.
 */
export function closestPoints(p: Capsule, q: Capsule): { px: number; py: number; qx: number; qy: number } {
  let best = { px: p.ax, py: p.ay, qx: q.ax, qy: q.ay };
  let bestD = Infinity;
  const tryPair = (t: number, s: number) => {
    const px = p.ax + (p.bx - p.ax) * t;
    const py = p.ay + (p.by - p.ay) * t;
    const qx = q.ax + (q.bx - q.ax) * s;
    const qy = q.ay + (q.by - q.ay) * s;
    const d = (px - qx) ** 2 + (py - qy) ** 2;
    if (d < bestD) {
      bestD = d;
      best = { px, py, qx, qy };
    }
  };
  // Konce p proti q a konce q proti p.
  for (const t of [0, 1]) {
    const px = p.ax + (p.bx - p.ax) * t;
    const py = p.ay + (p.by - p.ay) * t;
    tryPair(t, closestT(q.ax, q.ay, q.bx, q.by, px, py));
  }
  for (const s of [0, 1]) {
    const qx = q.ax + (q.bx - q.ax) * s;
    const qy = q.ay + (q.by - q.ay) * s;
    tryPair(closestT(p.ax, p.ay, p.bx, p.by, qx, qy), s);
  }
  // Úsečky se kříží (auto napříč autem): střídavě zpřesnit.
  let t = closestT(p.ax, p.ay, p.bx, p.by, (q.ax + q.bx) / 2, (q.ay + q.by) / 2);
  for (let i = 0; i < 4; i++) {
    const s = closestT(q.ax, q.ay, q.bx, q.by, p.ax + (p.bx - p.ax) * t, p.ay + (p.by - p.ay) * t);
    t = closestT(p.ax, p.ay, p.bx, p.by, q.ax + (q.bx - q.ax) * s, q.ay + (q.by - q.ay) * s);
    tryPair(t, s);
  }
  return best;
}

/**
 * Vytlačí kruh z pevných dlaždic. Vrací posun (0, 0 = nic) a normálu posledního dotyku.
 * Dlaždice se berou postupně a kruh se po každé posune, aby se nezasekl o hranu mezi dvěma.
 */
export function pushOutOfTiles(
  cx: number,
  cy: number,
  r: number,
  tile: number,
  solidAt: (tx: number, ty: number) => boolean,
): { dx: number; dy: number; nx: number; ny: number } {
  let x = cx;
  let y = cy;
  let nx = 0;
  let ny = 0;
  const x0 = Math.floor((cx - r) / tile);
  const x1 = Math.floor((cx + r) / tile);
  const y0 = Math.floor((cy - r) / tile);
  const y1 = Math.floor((cy + r) / tile);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (!solidAt(tx, ty)) continue;
      const l = tx * tile;
      const t = ty * tile;
      const qx = Math.max(l, Math.min(x, l + tile));
      const qy = Math.max(t, Math.min(y, t + tile));
      let ox = x - qx;
      let oy = y - qy;
      const d = Math.hypot(ox, oy);
      if (d >= r) continue;
      let depth: number;
      if (d > 1e-6) {
        ox /= d;
        oy /= d;
        depth = r - d;
      } else {
        // Střed kruhu je uvnitř dlaždice: ven nejkratší cestou.
        const exits = [
          { d: x - l, x: -1, y: 0 },
          { d: l + tile - x, x: 1, y: 0 },
          { d: y - t, x: 0, y: -1 },
          { d: t + tile - y, x: 0, y: 1 },
        ].sort((a, b) => a.d - b.d);
        ox = exits[0].x;
        oy = exits[0].y;
        depth = exits[0].d + r;
      }
      x += ox * depth;
      y += oy * depth;
      nx = ox;
      ny = oy;
    }
  }
  return { dx: x - cx, dy: y - cy, nx, ny };
}

/** Vytlačí kruh (postavu) z kapsle auta; null, když se nedotýkají. */
export function pushOutOfCapsule(x: number, y: number, r: number, c: Capsule): { dx: number; dy: number } | null {
  const t = closestT(c.ax, c.ay, c.bx, c.by, x, y);
  const qx = c.ax + (c.bx - c.ax) * t;
  const qy = c.ay + (c.by - c.ay) * t;
  let nx = x - qx;
  let ny = y - qy;
  const d = Math.hypot(nx, ny);
  const depth = c.r + r - d;
  if (depth <= 0) return null;
  if (d < 1e-6) {
    // Přesně na ose: ven do boku auta.
    const len = Math.hypot(c.bx - c.ax, c.by - c.ay);
    nx = len > 1e-6 ? -(c.by - c.ay) / len : 0;
    ny = len > 1e-6 ? (c.bx - c.ax) / len : 1;
  } else {
    nx /= d;
    ny /= d;
  }
  return { dx: nx * depth, dy: ny * depth };
}
