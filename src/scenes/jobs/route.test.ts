import { describe, expect, it } from 'vitest';
import { buildMoravka } from '../../world/realMoravka';
import { ajinaHouse, doorOf, roadRoute, routeLength } from './route';

describe('roadRoute', () => {
  it('najde cestu od eRka k Ajině (Zjebal domů), i když jí před dveřmi roste strom', () => {
    const m = buildMoravka();
    const house = ajinaHouse(m)!;
    const pub = m.buildings.find((b) => b.name === 'Hospoda')!;
    const from = doorOf(pub, 2);
    const home = doorOf(house, 1.4);
    const route = roadRoute(m, from, home);
    expect(route.length).toBeGreaterThan(10);
    expect(routeLength(route, from, home)).toBeGreaterThan(Math.hypot(home.x - from.x, home.y - from.y) * 0.9);
  });
});
