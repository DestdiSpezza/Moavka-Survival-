import Phaser from 'phaser';
import { SWING_HAND, TOOL_GRIP, TOOL_OF } from '../art/sprites';
import { type AttackKind, startAttack, type WalkState } from './walk';

/** Postava, která umí animaci útoku (hráč, chodec). */
export interface Attacker extends Phaser.GameObjects.Sprite {
  walk: WalkState;
}

/**
 * Animace útoku podle toho, co má postava v ruce: pěst (i hod), švih nástrojem, nebo zpětný ráz zbraně.
 * throwing = hod (láhev, kámen): vždy natažená ruka bez nástroje.
 */
export function playAttack(who: Attacker, throwing = false): AttackKind {
  const tool = TOOL_OF[who.texture.key] ?? 'none';
  const kind: AttackKind = throwing || tool === 'none' ? 'punch' : tool === 'pistol' || tool === 'long' ? 'shot' : 'swing';
  startAttack(who.walk, kind);
  if (kind === 'swing') swingTool(who, `tool-${tool}`);
  return kind;
}

/** Nástroj se otočí kolem ruky zprava doleva (švih přes celé tělo), pak zmizí. */
function swingTool(who: Phaser.GameObjects.Sprite, key: string, duration = 190): void {
  const scene = who.scene;
  if (!scene.textures.exists(key)) return;
  const img = scene.add.image(who.x, who.y, key).setOrigin(TOOL_GRIP.x, TOOL_GRIP.y).setDepth(who.depth + 0.5);
  scene.cameras.getCamera('minimap')?.ignore(img);
  const place = (k: number) => {
    if (!who.active) return;
    const r = who.rotation;
    const c = Math.cos(r);
    const s = Math.sin(r);
    img.setPosition(who.x + c * SWING_HAND.x - s * SWING_HAND.y, who.y + s * SWING_HAND.x + c * SWING_HAND.y);
    img.setRotation(r + Phaser.Math.Linear(1.5, -1.3, k));
  };
  place(0);
  scene.tweens.addCounter({
    from: 0,
    to: 1,
    duration,
    ease: 'Quad.out',
    onUpdate: (tw) => place(tw.getValue() ?? 1),
    onComplete: () => img.destroy(),
  });
}
