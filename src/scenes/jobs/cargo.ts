import Phaser from 'phaser';
import type { Vehicle } from '../../entities/Vehicle';
import { cargoLoss } from '../../story/jobs';

/** Náklad v autě: stav v procentech klesá nárazy a prudkými zatáčkami (ADR-048). */
export class Cargo {
  pct = 100;
  private hp: number;
  private rot: number;

  constructor(readonly v: Vehicle, private rolls: boolean) {
    this.hp = v.hp;
    this.rot = v.rotation;
  }

  update(dt: number): number {
    const v = this.v;
    const drop = Math.max(0, this.hp - v.hp);
    const turn = dt > 0 ? Phaser.Math.Angle.Wrap(v.rotation - this.rot) / dt : 0;
    this.hp = v.hp;
    this.rot = v.rotation;
    const lost = cargoLoss(drop, v.spec.maxHp, turn, v.speed, dt, this.rolls);
    this.pct = Math.max(0, this.pct - lost);
    return lost;
  }
}
