import type Phaser from 'phaser';

/**
 * Animace postav podle rychlosti (snímky kreslí `human()` v art/sprites.ts):
 * 0 stoj, 1–4 chůze, 5–7 běh, 8–9 rozhlížení, 10–12 útok (švih, pěst, zpětný ráz).
 */
export const WALK_CYCLE = [1, 2, 1, 0, 3, 4, 3, 0];
export const RUN_CYCLE = [5, 7, 6, 7];
/** Ujetá vzdálenost na jeden snímek (rychlejší pohyb = rychlejší kroky). */
export const WALK_STEP_PX = 3.5;
export const RUN_STEP_PX = 8;
/** Pod touhle rychlostí postava stojí, nad tou druhou běží (chůze hráče 70, sprint 125). */
export const STAND_SPEED = 6;
export const RUN_SPEED = 95;
/** Jak rychle se postava otáčí (rad/s): půlobrat za ~0,2 s. */
export const TURN_RATE = 15;
export const LOOK_LEFT = 8;
export const LOOK_RIGHT = 9;

/** Náhradní snímky pro starší listy se třemi snímky (divočák). */
const LEGACY: Record<number, number> = { 3: 2, 4: 2, 5: 1, 6: 2, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0 };

export type AttackKind = 'swing' | 'punch' | 'shot';
/** Snímek a délka (s) útoku: švih a pěst drží pózu, zpětný ráz jen cukne. */
export const ATTACK: Record<AttackKind, { frame: number; dur: number }> = {
  swing: { frame: 10, dur: 0.2 },
  punch: { frame: 11, dur: 0.14 },
  shot: { frame: 12, dur: 0.07 },
};

export interface WalkState {
  /** Ujetá vzdálenost v aktuálním cyklu (px). */
  phase: number;
  /** Jak dlouho postava stojí (s). */
  idle: number;
  /** Kdy se rozhlédne a kdy se zase podívá rovně (s od zastavení). */
  lookAt: number;
  lookEnd: number;
  lookFrame: number;
  /** Útok má přednost před chůzí: snímek a kolik zbývá (s). */
  action: number;
  actionLeft: number;
}

export function newWalkState(rand: () => number = Math.random): WalkState {
  return { phase: 0, idle: 0, lookAt: 1.5 + rand() * 3, lookEnd: 0, lookFrame: LOOK_LEFT, action: 0, actionLeft: 0 };
}

/** Spustí útok (snímek přebije chůzi na dobu útoku). */
export function startAttack(s: WalkState, kind: AttackKind): void {
  s.action = ATTACK[kind].frame;
  s.actionLeft = ATTACK[kind].dur;
}

/** Další snímek animace; mění stav. */
export function walkFrame(s: WalkState, speed: number, dt: number, rand: () => number = Math.random): number {
  if (s.actionLeft > 0) {
    s.actionLeft -= dt;
    return s.action;
  }
  if (speed < STAND_SPEED) {
    s.phase = 0;
    s.idle += dt;
    // Stojící postava se občas rozhlédne (doleva nebo doprava) a zase kouká před sebe.
    if (s.idle >= s.lookAt) {
      s.lookFrame = rand() < 0.5 ? LOOK_LEFT : LOOK_RIGHT;
      s.lookEnd = s.idle + 0.5 + rand() * 0.6;
      s.lookAt = s.lookEnd + 2 + rand() * 4;
    }
    return s.idle < s.lookEnd ? s.lookFrame : 0;
  }
  if (s.idle > 0) {
    s.idle = 0;
    s.lookEnd = 0;
    s.lookAt = 1.5 + rand() * 3;
  }
  s.phase += speed * dt;
  const run = speed > RUN_SPEED;
  const cycle = run ? RUN_CYCLE : WALK_CYCLE;
  const step = run ? RUN_STEP_PX : WALK_STEP_PX;
  return cycle[Math.floor(s.phase / step) % cycle.length];
}

/** Nastaví snímek spritu podle rychlosti jeho těla. Sprite musí mít snímky 0–9 (nebo aspoň 0–2). */
export function animateWalk(sprite: Phaser.Physics.Arcade.Sprite, s: WalkState, dt: number): void {
  const body = sprite.body as Phaser.Physics.Arcade.Body | null;
  if (!body || !body.enable) return;
  let f = walkFrame(s, body.speed, dt);
  if (!sprite.texture.has(String(f))) f = LEGACY[f] ?? 0;
  if (sprite.frame.name !== String(f) && sprite.texture.has(String(f))) sprite.setFrame(f);
}
