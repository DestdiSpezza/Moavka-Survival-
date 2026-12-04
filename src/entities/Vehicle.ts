import { resolvePush } from '../systems/push';
import { type Capsule, capsuleOf, closestPoints, pushOutOfTiles } from '../systems/capsule';
import Phaser from 'phaser';
import { damageState, type DamageState, FIRE_BURN_FRACTION, impactDamage } from '../systems/damage';
import { type DriveInput, type DriveState, forwardSpeed, stepDrive, type Surface } from '../systems/vehicleModel';
import type { GroupId } from '../systems/respect';
import { type ColorId, DEFAULT_COLOR, PAINT_COLORS } from '../systems/witness';
import { CAR_PAINT } from '../art/sprites';
import { isPoliceKind, VEHICLE_TYPES, type VehicleKind, type VehicleType } from '../world/vehicles';

export type Driver = 'none' | 'npc' | 'player' | 'police';

/**
 * Vozidlo: sprite s fyzikálním tělem, jízdní model a poškození.
 * Fyzika Phaseru řeší posun a kolize; jízdní model určuje, jakou rychlost
 * má auto mít. Rozdíl mezi rychlostí, kterou jsme autu dali, a tou, kterou
 * má po kolizích, je síla nárazu.
 */
export class Vehicle extends Phaser.Physics.Arcade.Sprite {
  readonly spec: VehicleType;
  driver: Driver = 'none';
  /** Hráč ho už jednou ukradl (krádež se hlásí jen poprvé). */
  stolen = false;
  /** Řídí ho skript (vjezd do garáže): jízdní model ho nechá být. */
  scripted = false;
  /** Skupina, které vozidlo patří. */
  owner: GroupId | null = null;
  /** Kdy ho naposledy poškodil hráč (herní čas v s); podle toho se pozná, kdo ho zničil. */
  playerHitAt = -100;
  /** Barva laku (podle ní svědci popisují auto). */
  paint: ColorId;
  /** Poslední událost, které se auto účastnilo (pro řetězení příčin). */
  lastEventId: number | null = null;
  lastEventAt = -100;
  hp: number;
  state: DamageState = 'ok';
  drive: DriveState;
  /** Nastaví se, když stav přejde do nového (pro hlášky a efekty). */
  onStateChange?: (v: Vehicle, from: DamageState, to: DamageState) => void;

  /** Narazilo v posledním kroku fyziky do zdi nebo auta (Phaser příznaky dotyku smaže další krok). */
  bumped = false;
  private lastVx = 0;
  private lastVy = 0;
  private smoke?: Phaser.GameObjects.Particles.ParticleEmitter;
  private fire?: Phaser.GameObjects.Particles.ParticleEmitter;
  private sirenTimer = 0;
  private variant: number;
  private shadow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, kind: VehicleKind, x: number, y: number, angle: number, variant = 0) {
    const key = kind === 'osobak' ? `osobak-${variant}` : `${kind}-0`;
    super(scene, x, y, key);
    this.variant = variant;
    this.paint = kind === 'osobak' ? PAINT_COLORS[variant % PAINT_COLORS.length] : DEFAULT_COLOR[kind];
    this.spec = VEHICLE_TYPES[kind];
    this.hp = this.spec.maxHp;
    this.drive = { angle, vx: 0, vy: 0 };
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    // Arcade tělo se neotáčí, takže auto je v kolizích kruh přes jeho střed.
    // Poloměr podle šířky, aby se auta v sousedních pruzích (16 px) nedotýkala.
    const r = Math.floor(this.spec.width / 2);
    body.setCircle(r, this.spec.length / 2 - r, this.spec.width / 2 - r);
    body.setMass(this.spec.maxHp / 50);
    body.setCollideWorldBounds(true);
    body.setDrag(0, 0);
    this.setRotation(angle).setDepth(8);
    // Stín pod autem, posunutý od slunce (zleva shora).
    this.shadow = scene.add.image(x + 2, y + 3, `shadow-${kind}`).setDepth(7.9).setRotation(angle);
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    this.shadow.setPosition(this.x + 2, this.y + 3).setRotation(this.rotation);
  }

  /** Stín pod autem (při vjezdu do garáže se schová). */
  setShadowVisible(on: boolean): void {
    this.shadow.setVisible(on);
  }

  get speed(): number {
    return forwardSpeed(this.drive);
  }

  get isPolice(): boolean {
    return isPoliceKind(this.spec.kind);
  }

  /** Stojí a nikdo nešlape na plyn (zaparkované, stojící fízl): drží na brzdě. */
  get braked(): boolean {
    return Math.abs(this.speed) < 15 && !this.throttling;
  }

  /** Poslední vstup řidiče šlape na plyn (nebo couvá). */
  throttling = false;

  get wrecked(): boolean {
    return this.state === 'wrecked';
  }

  /**
   * Jeden snímek: přečte, co s autem udělaly kolize, spočítá poškození,
   * pak posune jízdní model a předá novou rychlost fyzice.
   */
  tick(input: DriveInput, surface: Surface, dt: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.wrecked) return;

    const touching = this.bumped || !body.blocked.none || !body.touching.none;
    this.bumped = false;
    if (touching) {
      const dv = Math.hypot(body.velocity.x - this.lastVx, body.velocity.y - this.lastVy);
      this.damage(impactDamage(dv));
    }
    if (this.state === 'fire') this.damage(FIRE_BURN_FRACTION * this.spec.maxHp * dt);
    if (this.wrecked) return;

    this.throttling = input.throttle !== 0;
    this.drive = stepDrive({ ...this.drive, vx: body.velocity.x, vy: body.velocity.y }, input, this.spec.params, surface, dt);
    body.setVelocity(this.drive.vx, this.drive.vy);
    this.lastVx = this.drive.vx;
    this.lastVy = this.drive.vy;
    this.setRotation(this.drive.angle);

    if (this.isPolice && (this.driver === 'player' || this.driver === 'police')) {
      this.sirenTimer += dt;
      this.setTexture(`${this.spec.kind}-${Math.floor(this.sirenTimer * 4) % 2}`);
    }
  }

  /** Tvar auta pro srážky: kapsle podél celé délky (tělo Phaseru je jen kruh přes střed). */
  capsule(): Capsule {
    const body = this.body as Phaser.Physics.Arcade.Body;
    return capsuleOf(body.center.x, body.center.y, this.rotation, this.spec.length, this.spec.width);
  }

  /**
   * Čumák a kufr ven ze zdí: Phaser hlídá jen střed auta, takže tady se vytlačí
   * konce kapsle z pevných dlaždic a rychlost do zdi se zastaví (to pak bolí jako náraz).
   */
  pushOutOfWalls(tile: number, solidAt: (tx: number, ty: number) => boolean): void {
    if (this.wrecked || this.scripted) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    const c = this.capsule();
    for (const [x, y] of [[c.bx, c.by], [c.ax, c.ay]]) {
      const push = pushOutOfTiles(x, y, c.r, tile, solidAt);
      if (!push.dx && !push.dy) continue;
      body.position.x += push.dx;
      body.position.y += push.dy;
      body.updateCenter();
      c.ax += push.dx;
      c.ay += push.dy;
      c.bx += push.dx;
      c.by += push.dy;
      const len = Math.hypot(push.dx, push.dy);
      const nx = push.dx / len;
      const ny = push.dy / len;
      const vn = body.velocity.x * nx + body.velocity.y * ny;
      if (vn < 0) body.velocity.set(body.velocity.x - nx * vn, body.velocity.y - ny * vn);
      body.touching.none = false;
      this.bumped = true;
    }
  }

  /** Rychlost, kterou auto mělo před posledními kolizemi (síla nárazu). */
  get lastVelocity(): { x: number; y: number } {
    return { x: this.lastVx, y: this.lastVy };
  }

  /** Přelakování: osobák dostane jiný lak, ostatní jen tónování. */
  repaint(color: ColorId): void {
    this.paint = color;
    if (this.spec.kind === 'osobak') {
      this.variant = PAINT_COLORS.indexOf(color);
      this.resetTexture();
    } else {
      // Ostatní vozy mají jednu kresbu, lak se jen přibarví.
      const i = PAINT_COLORS.indexOf(color);
      this.setTint(i >= 0 ? CAR_PAINT[i] : 0xffffff);
    }
  }

  /** Oprava v garáži: plné životy, pryč kouř i oheň. */
  repair(): void {
    if (this.wrecked) return;
    this.hp = this.spec.maxHp;
    this.state = 'ok';
    this.smoke?.destroy();
    this.fire?.destroy();
    this.smoke = undefined;
    this.fire = undefined;
  }

  damage(amount: number): void {
    if (amount <= 0 || this.wrecked) return;
    this.hp = Math.max(0, this.hp - amount);
    const next = damageState(this.hp, this.spec.maxHp);
    if (next !== this.state) {
      const prev = this.state;
      this.state = next;
      this.updateEffects();
      this.onStateChange?.(this, prev, next);
    }
  }

  private updateEffects(): void {
    const scene = this.scene;
    if ((this.state === 'smoke' || this.state === 'fire') && !this.smoke) {
      this.smoke = scene.add.particles(0, 0, 'puff', {
        follow: this,
        lifespan: 900,
        speed: { min: 5, max: 20 },
        scale: { start: 0.6, end: 1.6 },
        alpha: { start: 0.5, end: 0 },
        tint: 0x555555,
        frequency: 90,
      });
      this.smoke.setDepth(9);
    }
    if (this.state === 'fire' && !this.fire) {
      this.fire = scene.add.particles(0, 0, 'puff', {
        follow: this,
        lifespan: 400,
        speed: { min: 10, max: 30 },
        scale: { start: 0.8, end: 0.1 },
        tint: [0xffd23f, 0xff7a1a, 0xe03a1a],
        blendMode: 'ADD',
        frequency: 40,
      });
      this.fire.setDepth(9);
    }
    if (this.state === 'wrecked') {
      this.fire?.destroy();
      this.fire = undefined;
      this.smoke?.setConfig({
        lifespan: 1600, speed: { min: 3, max: 12 }, scale: { start: 0.8, end: 2 },
        alpha: { start: 0.4, end: 0 }, tint: 0x222222, frequency: 160,
      });
      this.smoke?.startFollow(this);
      this.setTexture(`${this.spec.kind}-wreck`);
      const body = this.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, 0);
      body.setImmovable(true);
      body.pushable = false;
    }
  }

  /** Původní textura (po krádeži policejního auta, když hráč vystoupí). */
  resetTexture(): void {
    if (this.wrecked) return;
    this.setTexture(this.spec.kind === 'osobak' ? `osobak-${this.variant}` : `${this.spec.kind}-0`);
  }

  destroy(fromScene?: boolean): void {
    this.shadow?.destroy();
    this.smoke?.destroy();
    this.fire?.destroy();
    super.destroy(fromScene);
  }
}

/**
 * Srážka dvou aut podle váhy (ADR-032): posune těla a změní rychlosti.
 * Auta jsou kapsle, takže se nepřekrývají čumákem ani kufrem.
 * `rules = false` pro srážky dvou aut z provozu (kruhy, jen dělení podle váhy).
 * Vrací false, když se nepřekrývají. Vrak se nehne.
 */
export function pushApart(a: Vehicle, b: Vehicle, rules = true): boolean {
  const ba = a.body as Phaser.Physics.Arcade.Body;
  const bb = b.body as Phaser.Physics.Arcade.Body;
  const ca = a.capsule();
  const cb = b.capsule();
  // Rychlé odmítnutí: středy daleko od sebe.
  const reach = a.spec.length / 2 + b.spec.length / 2;
  if (Math.abs(ba.center.x - bb.center.x) > reach || Math.abs(ba.center.y - bb.center.y) > reach) return false;
  // Dvě auta z provozu: jako dřív jen kruhy přes střed. Trasy provozu mají ostré vracáky,
  // kde se protijedoucí auta míjí těsněji než na délku auta (soak: s kapslí 4× víc nehod).
  const near = rules ? closestPoints(ca, cb) : { px: ba.center.x, py: ba.center.y, qx: bb.center.x, qy: bb.center.y };
  const res = resolvePush(
    { x: near.px, y: near.py, r: ca.r, vx: ba.velocity.x, vy: ba.velocity.y, w: a.wrecked ? Infinity : a.spec.weight, braked: a.braked },
    { x: near.qx, y: near.qy, r: cb.r, vx: bb.velocity.x, vy: bb.velocity.y, w: b.wrecked ? Infinity : b.spec.weight, braked: b.braked },
    rules,
  );
  if (!res) return false;
  for (const [v, body, r] of [[a, ba, res.a], [b, bb, res.b]] as const) {
    if (v.wrecked) continue;
    v.bumped = true;
    body.position.x += r.dx;
    body.position.y += r.dy;
    body.updateCenter();
    body.velocity.set(r.vx, r.vy);
    // Pro výpočet poškození v tick(): auto se něčeho dotklo.
    body.touching.none = false;
  }
  return true;
}
