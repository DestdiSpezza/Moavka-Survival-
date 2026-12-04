import { describe, expect, it } from 'vitest';
import { capsuleOf, closestPoints, pushOutOfCapsule, pushOutOfTiles } from './capsule';
import { resolvePush } from './push';

describe('kapsle aut', () => {
  it('čumák narazí do zdi, i když střed auta je volný', () => {
    // Osobák 24×12 čelem doprava, střed 10 px před zdí (dlaždice od x = 32): čumák v ní je 2 px.
    const c = capsuleOf(22, 8, 0, 24, 12);
    const wall = (tx: number) => tx === 2;
    const push = pushOutOfTiles(c.bx, c.by, c.r, 16, wall);
    expect(push.dx).toBeCloseTo(-2);
    expect(push.dy).toBeCloseTo(0);
    // Samotný kruh přes střed (staré tělo) by zeď nepoznal.
    expect(pushOutOfTiles(22, 8, 6, 16, wall).dx).toBe(0);
  });

  it('auta za sebou se srazí čumákem do kufru', () => {
    // Středy 20 px od sebe, délka 24: překryv 4 px. Kruhy o poloměru 6 by se nedotkly.
    const a = capsuleOf(0, 0, 0, 24, 12);
    const b = capsuleOf(20, 0, 0, 24, 12);
    const near = closestPoints(a, b);
    const r = resolvePush({ x: near.px, y: near.py, r: 6, vx: 80, vy: 0, w: 1 }, { x: near.qx, y: near.qy, r: 6, vx: 0, vy: 0, w: 1 }, false)!;
    expect(r).not.toBeNull();
    expect(r.a.dx).toBeCloseTo(-2);
    expect(r.b.dx).toBeCloseTo(2);
    expect(r.b.vx).toBeGreaterThan(30);
  });

  it('auta v sousedních pruzích (16 px) se nedotknou', () => {
    const near = closestPoints(capsuleOf(0, 0, 0, 24, 12), capsuleOf(5, 16, Math.PI, 24, 12));
    expect(Math.hypot(near.px - near.qx, near.py - near.qy)).toBeGreaterThanOrEqual(12);
  });

  it('auto napříč autem (T-bone) najde dotyk uprostřed', () => {
    const near = closestPoints(capsuleOf(0, 0, 0, 24, 12), capsuleOf(0, 10, Math.PI / 2, 24, 12));
    expect(Math.hypot(near.px - near.qx, near.py - near.qy)).toBeLessThan(12);
  });
});

describe('pěšák a auto', () => {
  it('postava před čumákem se odsune, vedle auta ne', () => {
    const car = capsuleOf(0, 0, 0, 24, 12);
    const front = pushOutOfCapsule(14, 0, 5, car)!;
    expect(front.dx).toBeCloseTo(3);
    expect(pushOutOfCapsule(0, 12, 5, car)).toBeNull();
  });
});
