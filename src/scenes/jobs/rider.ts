import Phaser from 'phaser';
import type { Pedestrian } from '../../entities/Pedestrian';
import type { Vehicle } from '../../entities/Vehicle';
import { carriesPassenger } from '../../story/jobs';
import type { NpcId } from '../../story/npcs';
import type { Point } from '../../systems/combat';
import type { GameScene } from '../GameScene';

/**
 * Postava, která jde s hráčem (Lakatoš, Mini Vesta, Omyx): pěšky v patách, do auta
 * nastoupí, když hráč zastaví vedle ní, a při vystoupení zase vyleze. Když se hráč
 * vzdálí moc daleko na dlouho, ztratí se.
 */
export class Rider {
  ped: Pedestrian | null;
  car: Vehicle | null = null;
  private lostFor = 0;
  private sayAt = 3;

  constructor(
    private g: GameScene,
    readonly id: NpcId,
    at: Point,
    private opts: { speed: number; lostRange?: number; lostAfter?: number; lines?: string[]; color?: number } = { speed: 60 },
  ) {
    this.ped = g.townsfolk.spawn(id, at.x, at.y);
  }

  get pos(): Point | null {
    return this.car ?? this.ped;
  }

  /** Je u hráče (v autě s ním, nebo kousek od něj)? */
  near(range = 60): boolean {
    const g = this.g;
    if (this.car) return g.driving === this.car;
    const p = this.ped;
    const f = g.driving ?? g.player;
    return !!p && Phaser.Math.Distance.Between(p.x, p.y, f.x, f.y) < range;
  }

  say(text: string, ms = 2400): void {
    const at = this.car ?? this.ped;
    if (at) this.g.speech.say(at, text, this.opts.color ?? 0x3a3a3a, ms);
  }

  update(dt: number): 'ok' | 'dead' | 'lost' {
    const g = this.g;
    if (this.car) {
      if (g.driving !== this.car || this.car.wrecked) this.getOut();
      else {
        this.chatter(dt);
        return 'ok';
      }
    }
    const p = this.ped;
    if (!p || !p.alive) return 'dead';
    const f = g.driving ?? g.player;
    const d = Phaser.Math.Distance.Between(p.x, p.y, f.x, f.y);
    const v = g.driving;
    if (v && d < 40 && Math.abs(v.speed) < 25 && carriesPassenger(v.spec.kind)) {
      this.car = v;
      g.tweens.add({ targets: p, x: v.x, y: v.y, alpha: 0, duration: 300, onComplete: () => g.townsfolk.remove(p) });
      this.ped = null;
      return 'ok';
    }
    const body = p.body as Phaser.Physics.Arcade.Body;
    if (d > 22 && !v) g.walkTo(p, f, this.opts.speed);
    else body.setVelocity(0, 0);
    if (d < 120) p.setRotation(Phaser.Math.Angle.Between(p.x, p.y, f.x, f.y));
    this.lostFor = d > (this.opts.lostRange ?? 260) ? this.lostFor + dt : 0;
    if (this.lostFor > (this.opts.lostAfter ?? 14)) return 'lost';
    this.chatter(dt);
    return 'ok';
  }

  private chatter(dt: number): void {
    const lines = this.opts.lines;
    if (!lines?.length) return;
    this.sayAt -= dt;
    if (this.sayAt > 0) return;
    this.sayAt = 7 + this.g.random() * 5;
    this.say(lines[Math.floor(this.g.random() * lines.length)]);
  }

  private getOut(): void {
    const v = this.car!;
    this.car = null;
    const a = v.rotation + Math.PI / 2;
    this.ped = this.g.townsfolk.spawn(this.id, v.x + Math.cos(a) * 14, v.y + Math.sin(a) * 14);
  }

  /** Postava odejde (mise skončila). */
  destroy(): void {
    if (this.ped) this.g.townsfolk.remove(this.ped);
    this.ped = null;
    this.car = null;
  }
}
