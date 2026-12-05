import { describe, expect, it } from 'vitest';
import { LOOK_LEFT, LOOK_RIGHT, newWalkState, RUN_CYCLE, walkFrame, WALK_CYCLE } from './walk';

const fixed = (v: number) => () => v;

describe('animace chůze', () => {
  it('stojící postava má snímek 0', () => {
    const s = newWalkState(fixed(0.5));
    expect(walkFrame(s, 0, 0.1)).toBe(0);
  });

  it('chůze projde celý cyklus podle ujeté vzdálenosti', () => {
    const s = newWalkState();
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) seen.add(walkFrame(s, 70, 1 / 60));
    expect([...seen].sort()).toEqual([...new Set(WALK_CYCLE)].sort());
  });

  it('sprint používá snímky běhu', () => {
    const s = newWalkState();
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) seen.add(walkFrame(s, 125, 1 / 60));
    expect([...seen].sort()).toEqual([...new Set(RUN_CYCLE)].sort());
  });

  it('rychlejší chůze střídá kroky rychleji', () => {
    const count = (speed: number) => {
      const s = newWalkState();
      let changes = 0;
      let last = -1;
      for (let i = 0; i < 120; i++) {
        const f = walkFrame(s, speed, 1 / 60);
        if (f !== last) changes++;
        last = f;
      }
      return changes;
    };
    expect(count(70)).toBeGreaterThan(count(35));
  });

  it('stojící postava se po chvíli rozhlédne a zase kouká rovně', () => {
    const s = newWalkState(fixed(0));
    const frames: number[] = [];
    for (let i = 0; i < 60 * 6; i++) frames.push(walkFrame(s, 0, 1 / 60, fixed(0)));
    expect(frames.slice(0, 60)).toEqual(new Array(60).fill(0));
    expect(frames).toContain(LOOK_LEFT);
    expect(frames.at(-1)).toBe(0);
    expect(frames).not.toContain(LOOK_RIGHT);
  });

  it('po rozejití se rozhlížení zruší', () => {
    const s = newWalkState(fixed(0));
    for (let i = 0; i < 100; i++) walkFrame(s, 0, 1 / 60, fixed(0));
    expect(walkFrame(s, 70, 1 / 60)).not.toBe(LOOK_LEFT);
    expect(walkFrame(s, 0, 1 / 60, fixed(0))).toBe(0);
  });
});

describe('animace útoku', () => {
  it('útok přebije chůzi a po chvíli skončí', async () => {
    const { startAttack, ATTACK } = await import('./walk');
    const s = newWalkState();
    startAttack(s, 'swing');
    expect(walkFrame(s, 70, 1 / 60)).toBe(ATTACK.swing.frame);
    for (let i = 0; i < 30; i++) walkFrame(s, 70, 1 / 60);
    expect(WALK_CYCLE).toContain(walkFrame(s, 70, 1 / 60));
  });

  it('zpětný ráz trvá kratší dobu než švih', async () => {
    const { ATTACK } = await import('./walk');
    expect(ATTACK.shot.dur).toBeLessThan(ATTACK.punch.dur);
    expect(ATTACK.punch.dur).toBeLessThan(ATTACK.swing.dur);
  });
});
