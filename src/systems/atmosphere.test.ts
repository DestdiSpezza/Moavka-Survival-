import { describe, expect, it } from 'vitest';
import { mixColor, rainAt, rainWindow, skyGrade } from './atmosphere';

describe('skyGrade', () => {
  it('ve dne je obraz čistý, v noci modrý', () => {
    expect(skyGrade(12 * 60).alpha).toBe(0);
    expect(skyGrade(23 * 60)).toEqual({ color: 0x0a1030, alpha: 0.5 });
  });
  it('odpoledne zlatí, plynule', () => {
    const g = skyGrade(17 * 60);
    expect(g.color).toBe(0xff9a40);
    expect(g.alpha).toBeCloseTo(0.18);
    expect(skyGrade(16 * 60).alpha).toBeGreaterThan(0);
    expect(skyGrade(16 * 60).alpha).toBeLessThan(0.18);
  });
  it('déšť ve dne zašedí, v noci nic nezesvětlí', () => {
    const wet = skyGrade(12 * 60, 1);
    expect(wet.alpha).toBeCloseTo(0.2);
    expect(wet.color).toBe(0x34404c);
    expect(skyGrade(23 * 60, 1).alpha).toBe(0.5);
  });
  it('míchá barvy po kanálech', () => {
    expect(mixColor(0x000000, 0xffffff, 0.5)).toBe(0x808080);
    expect(mixColor(0xff0000, 0x0000ff, 1)).toBe(0x0000ff);
  });
});

describe('rainAt', () => {
  it('prší jen někdy a ne první minuty hry', () => {
    let rainy = 0;
    for (let d = 0; d < 200; d++) if (rainWindow(d, 42)) rainy++;
    expect(rainy).toBeGreaterThan(40);
    expect(rainy).toBeLessThan(120);
    for (let s = 0; s < 300; s += 5) expect(rainAt(s, 42)).toBe(0);
  });
  it('déšť nabíhá a dobíhá plynule', () => {
    let day = 1;
    while (!rainWindow(day, 7)) day++;
    const w = rainWindow(day, 7)!;
    const t0 = day * 720 + w.start;
    expect(rainAt(t0, 7)).toBe(0);
    expect(rainAt(t0 + 5, 7)).toBeCloseTo(1 / 3);
    expect(rainAt(t0 + w.length / 2, 7)).toBe(1);
    expect(rainAt(t0 + w.length + 1, 7)).toBe(0);
  });
});
