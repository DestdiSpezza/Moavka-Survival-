import Phaser from 'phaser';
import { took } from '../input/touch';
import { PUB_ZOOM, TILE } from '../config';
import { Player } from '../entities/Player';
import { newWalkState, walkFrame, type WalkState } from '../entities/walk';
import { type Color, hash2, Painter, shade } from '../art/painter';
import { createRng } from '../systems/rng';
import { HRAZ_GUESTS, lakatosChat, lojzaChat } from '../story/hraz';
import { lojzaAsleep } from '../story/jobs';
import { NPCS, type NpcId } from '../story/npcs';
import { fillText } from '../texts/gender';
import { pixelFont } from './BootScene';
import type { Story } from './Story';

const W = 24;
const H = 14;
const TALK_RANGE = 24;

type Box = [number, number, number, number];

/** Regál a pult (Lojza stojí mezi nimi). */
const SHELF: Box = [1.5, 2, 9.5, 1.2];
const COUNTER: Box = [1.5, 3.8, 9.5, 0.8];
const TABLES: Box[] = [
  [2.4, 7, 2.6, 1.5],
  [2.4, 10.4, 2.6, 1.5],
  [8.4, 8.4, 2.4, 1.5],
];
/** Sklep vpravo: zeď s dveřmi, sudy v rohu. */
const CELLAR_X = 14;
const CELLAR_WALL: Box[] = [
  [CELLAR_X, 2, 0.5, 3],
  [CELLAR_X, 6.6, 0.5, 4.4],
  [CELLAR_X, 10.5, W - 1 - CELLAR_X, 0.5],
];
const CELLAR_DOOR: Box = [CELLAR_X, 5, 0.5, 1.6];
const BARRELS_AT = { x: 19.5, y: 3.2 };
const STOVE: Box = [11.6, 11.6, 1.4, 1.4];
const DOOR = { x: 5, y: 13, w: 2 };
const TEXTURE = 'hraz-interior-1';

const SOLIDS: Box[] = [SHELF, COUNTER, ...TABLES, ...CELLAR_WALL, STOVE];

/** Kde kdo sedí. */
const SPOTS: Partial<Record<NpcId, { x: number; y: number; face: number }>> = {
  lojza: { x: 6, y: 3.1, face: Math.PI / 2 },
  lakatos: { x: 9.6, y: 10.6, face: -Math.PI / 2 },
};
const GUESTS = [
  { x: 2, y: 7.8, face: 0, sprite: 'ped-1' },
  { x: 1.9, y: 11.2, face: 0, sprite: 'ped-3' },
  { x: 11.2, y: 9.1, face: Math.PI, sprite: 'gang-stamgasti' },
];

interface Person {
  id: NpcId | null;
  line?: string;
  sprite: Phaser.Physics.Arcade.Sprite;
  label: Phaser.GameObjects.Text | null;
  walk: WalkState;
}

/**
 * Interiér Hospůdky u Hráze (ADR-048): konkurence eRka. Lojza za pultem, tři hosté,
 * sklep se sudy (otevře ho jen mise). Uvnitř se nebojuje, jako v eRku (ADR-004).
 * Co se ve sklepě děje (hluk v noci, Kibi a ženské), řídí běžící mise přes Story.job.
 */
export class HrazScene extends Phaser.Scene {
  private story!: Story;
  private player!: Player;
  private people: Person[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private hud!: Phaser.GameObjects.Text;
  private status!: Phaser.GameObjects.Text;
  private eKey!: Phaser.Input.Keyboard.Key;
  private cellarBlock!: Phaser.GameObjects.Rectangle;
  private barrels: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('Hraz');
  }

  init(data: { story: Story }): void {
    this.story = data.story;
    this.people = [];
    this.barrels = [];
  }

  create(): void {
    if (!this.textures.exists(TEXTURE)) this.textures.addCanvas(TEXTURE, paintInterior().toCanvas());
    ensureBarrelTexture(this);
    this.add.image(0, 0, TEXTURE).setOrigin(0).setDepth(0);
    const cam = this.cameras.main;
    cam.setZoom(PUB_ZOOM).setBackgroundColor('#06080a');
    cam.centerOn((W * TILE) / 2, (H * TILE) / 2 + 6);
    this.physics.world.setBounds(TILE, 2 * TILE, (W - 2) * TILE, (H - 2.6) * TILE);

    const solids = this.physics.add.staticGroup();
    for (const [x, y, w, h] of SOLIDS) solids.add(this.add.rectangle((x + w / 2) * TILE, (y + h / 2) * TILE, w * TILE, h * TILE).setVisible(false));
    const [cx, cy, cw, ch] = CELLAR_DOOR;
    this.cellarBlock = this.add.rectangle((cx + cw / 2) * TILE, (cy + ch / 2) * TILE, cw * TILE, ch * TILE, 0x3a2418).setDepth(3);
    this.physics.add.existing(this.cellarBlock, true);

    this.player = new Player(this, (DOOR.x + 1) * TILE, (DOOR.y - 1.2) * TILE);
    this.player.female = this.story.hero.gender === 'f';
    this.player.updateLook();
    this.player.setRotation(-Math.PI / 2);
    this.physics.add.collider(this.player, solids);
    this.physics.add.collider(this.player, this.cellarBlock);

    const night = lojzaAsleep(this.story.minute);
    if (!night) this.addPerson('lojza');
    if (this.story.job?.hrazNpcs().includes('lakatos')) this.addPerson('lakatos');
    // V noci je hospoda prázdná (hráč přišel zadem).
    if (!night) for (const g of GUESTS) this.addGuest(g);

    for (let i = 0; i < 5; i++) {
      const bx = BARRELS_AT.x + (i % 3) * 1.1;
      const by = BARRELS_AT.y + Math.floor(i / 3) * 1.2;
      this.barrels.push(this.add.image(bx * TILE, by * TILE, 'hraz-sud').setDepth(4));
    }
    this.add.text((CELLAR_X + 4.5) * TILE, 9.6 * TILE, 'SKLEP', pixelFont(14, '#c8b890')).setOrigin(0.5).setScale(0.4).setStroke('#000', 3).setDepth(5);

    this.prompt = this.add.text((W * TILE) / 2, (H - 0.4) * TILE, '', pixelFont(14, '#ffd23f')).setOrigin(0.5, 1).setScale(0.5).setStroke('#000', 3).setDepth(30);
    this.hud = this.add.text(1.2 * TILE, 0.3 * TILE, '', pixelFont(14, '#f2e9d0')).setScale(0.5).setStroke('#000', 3).setDepth(30);
    this.status = this.add.text((W - 1.2) * TILE, 0.3 * TILE, '', pixelFont(14, '#ff8a6a')).setOrigin(1, 0).setScale(0.5).setStroke('#000', 3).setDepth(30);
    this.eKey = this.input.keyboard!.addKey('E');
    this.createMood(night);
    this.story.job?.hrazEnter(night);
  }

  private addPerson(id: NpcId): void {
    const s = SPOTS[id]!;
    const sprite = this.physics.add.staticSprite(s.x * TILE, s.y * TILE, NPCS[id].sprite, 0).setOrigin(8 / 24, 0.5).setRotation(s.face).setDepth(9);
    (sprite.body as Phaser.Physics.Arcade.StaticBody).setCircle(6, 2, 2);
    sprite.refreshBody();
    const label = this.add.text(sprite.x, sprite.y - 13, '', pixelFont(14, NPCS[id].css)).setOrigin(0.5).setScale(0.5).setStroke('#000', 3).setDepth(20);
    this.people.push({ id, sprite, label, walk: newWalkState() });
    this.physics.add.collider(this.player, sprite);
  }

  private addGuest(g: { x: number; y: number; face: number; sprite: string }): void {
    const sprite = this.physics.add.staticSprite(g.x * TILE, g.y * TILE, g.sprite, 0).setOrigin(8 / 24, 0.5).setRotation(g.face).setDepth(9);
    (sprite.body as Phaser.Physics.Arcade.StaticBody).setCircle(6, 2, 2);
    sprite.refreshBody();
    const line = HRAZ_GUESTS[this.people.length % HRAZ_GUESTS.length];
    this.people.push({ id: null, line, sprite, label: null, walk: newWalkState() });
    this.physics.add.collider(this.player, sprite);
  }

  /** Šero a lampy; v noci skoro tma, jen baterka u hráče. */
  private createMood(night: boolean): void {
    if (!this.textures.exists('glow')) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.4, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      this.textures.addCanvas('glow', c);
    }
    this.add.rectangle(0, 0, W * TILE, H * TILE, night ? 0x020410 : 0x0a1418, night ? 0.72 : 0.3).setOrigin(0).setDepth(15);
    if (night) {
      const torch = this.add.image(0, 0, 'glow').setScale(2.2).setTint(0xfff0c0).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
      this.events.on('update', () => torch.setPosition(this.player.x, this.player.y));
      return;
    }
    for (const [x, y, w, h] of TABLES) this.add.image((x + w / 2) * TILE, (y + h / 2) * TILE, 'glow').setScale(1.5).setTint(0xffc070).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
    for (let bx = 3; bx < 11; bx += 3.5) this.add.image(bx * TILE, 4.2 * TILE, 'glow').setScale(1.4).setTint(0xffd080).setAlpha(0.24).setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
    this.add.image((CELLAR_X + 4.5) * TILE, 6 * TILE, 'glow').setScale(2).setTint(0x80a0c0).setAlpha(0.12).setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
  }

  /** Je hráč ve sklepě? */
  private inCellar(): boolean {
    return this.player.x > (CELLAR_X + 0.5) * TILE && this.player.y < 10.5 * TILE;
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.player.tick(dt, 1, this.input.activePointer);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const job = this.story.job;
    const open = !!job?.cellarOpen();
    this.cellarBlock.setVisible(!open);
    (this.cellarBlock.body as Phaser.Physics.Arcade.StaticBody).enable = !open;
    const stock = this.story.state.counts['hraz:sudy'] ?? 5;
    this.barrels.forEach((b, i) => b.setVisible(i < stock));

    this.hud.setText(`Hospůdka u Hráze · ${this.story.hero.name} · ${this.story.money.toLocaleString('cs-CZ')} Kč`);
    if (!this.story.dialogOpen && job) {
      const r = job.hrazTick(dt, body.velocity.length(), this.inCellar());
      this.status.setText(r.status);
      if (r.kick) {
        this.story.exitHraz();
        return;
      }
    } else this.status.setText('');

    let nearest: Person | null = null;
    let best = 0;
    for (const n of this.people) {
      const frame = walkFrame(n.walk, 0, dt);
      if (n.sprite.texture.has(String(frame)) && n.sprite.frame.name !== String(frame)) n.sprite.setFrame(frame);
      if (n.label && n.id) n.label.setText(this.story.knows(n.id) ? NPCS[n.id].name : '???').setPosition(Math.round(n.sprite.x), Math.round(n.sprite.y - 13));
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, n.sprite.x, n.sprite.y);
      if (d < 60 && n.id !== 'lojza') n.sprite.setRotation(Phaser.Math.Angle.Between(n.sprite.x, n.sprite.y, this.player.x, this.player.y));
      const range = n.id === 'lojza' ? 36 : TALK_RANGE;
      if (d - range < best) {
        best = d - range;
        nearest = n;
      }
    }
    const atDoor = this.player.y > (DOOR.y - 1.6) * TILE && Math.abs(this.player.x - (DOOR.x + 1) * TILE) < 1.6 * TILE;
    const atBarrels = open && stock > 0 && Phaser.Math.Distance.Between(this.player.x, this.player.y, (BARRELS_AT.x + 1) * TILE, (BARRELS_AT.y + 0.6) * TILE) < 40;
    if (this.story.dialogOpen) {
      this.prompt.setText('');
      return;
    }
    if (nearest) this.prompt.setText(fillText(nearest.id ? `E: promluvit${this.story.knows(nearest.id) ? ` (${NPCS[nearest.id].name})` : ''}` : 'E: promluvit (host)'));
    else if (atBarrels) this.prompt.setText(`E: vykutálet sud ven (zbývá ${stock})`);
    else if (atDoor) this.prompt.setText('E: odejít ven');
    else this.prompt.setText('WASD chůze · E u postavy = promluvit · dveře dole = ven');

    if (Phaser.Input.Keyboard.JustDown(this.eKey) || took('action')) {
      if (nearest) this.talkTo(nearest);
      else if (atBarrels) job?.takeBarrel();
      else if (atDoor) this.story.exitHraz();
    }
  }

  private talkTo(n: Person): void {
    if (!n.id) {
      this.showBubble(n.sprite, n.line ?? '…');
      return;
    }
    this.story.talkNpc(n.id, 'Hraz', n.id === 'lojza' ? lojzaChat() : lakatosChat());
  }

  private showBubble(at: Phaser.GameObjects.Sprite, text: string): void {
    const t = this.add.text(at.x, at.y - 18, text, { ...pixelFont(14, '#f2e9d0'), wordWrap: { width: 300 } }).setOrigin(0.5, 1).setScale(0.45).setStroke('#000', 3).setDepth(40);
    this.tweens.add({ targets: t, alpha: 0, delay: 2600, duration: 500, onComplete: () => t.destroy() });
  }
}

/** Sud (sklep Hospůdky, korba při převozu). */
export function ensureBarrelTexture(scene: Phaser.Scene): void {
  if (!scene.textures.exists('hraz-sud')) scene.textures.addCanvas('hraz-sud', paintBarrel().toCanvas());
}

// ---------- Malba interiéru ----------

const WALL: Color = 0x2e3a34;

function paintBarrel(): Painter {
  const p = new Painter(16, 16, createRng(9));
  p.ellipse(9, 10, 7, 6, 0x000000, 0.3);
  p.ellipse(8, 8, 7, 7, 0x8a6040);
  p.ellipse(8, 8, 5, 5, 0x6a4a30);
  p.ellipse(8, 8, 1.5, 1.5, 0xc8c8c0);
  return p;
}

function paintInterior(): Painter {
  const p = new Painter(W * TILE, H * TILE, createRng(77));
  const T = TILE;
  // Podlaha: dlaždičky po babičce v lokálu, beton ve sklepě.
  for (let y = 2 * T; y < (H - 1) * T; y++) {
    for (let x = T; x < (W - 1) * T; x++) {
      const cellar = x >= CELLAR_X * T && y < 10.5 * T;
      const h = hash2(x >> 2, y >> 2, 9);
      let c: Color;
      if (cellar) c = h < 0.3 ? 0x4a4a48 : 0x52524e;
      else {
        const check = ((x >> 3) + (y >> 3)) % 2 === 0;
        c = check ? 0x8a7a5a : 0x6a5a40;
        if (h < 0.15) c = shade(c, 0.9);
        if (x % 8 === 0 || y % 8 === 0) c = 0x4a3e2a;
      }
      p.px(x, y, c);
    }
  }
  // Louže pod sudy a rybářské skvrny.
  for (const [sx, sy] of [[7, 9], [4, 12], [20, 8]]) p.ellipse(sx * T, sy * T, 7, 3, 0x2a3a3a, 0.4);
  // Obvodové zdi (zelenkavá omítka), okna na přehradu.
  p.rect(0, 0, W * T, 2 * T, WALL);
  p.rect(0, 2 * T - 3, W * T, 3, 0x1a2420);
  p.rect(0, 0, T, H * T, WALL);
  p.rect((W - 1) * T, 0, T, H * T, WALL);
  p.rect(0, (H - 1) * T, W * T, T, WALL);
  for (const wx of [3, 8.5]) {
    p.rect(wx * T, 4, 2 * T, 18, 0x3a6a8a);
    p.rect(wx * T, 14, 2 * T, 8, 0x2a5a7a);
    p.frame(wx * T, 4, 2 * T, 18, 0x6a6a5a);
  }
  // Rybářská síť a vycpaná štika nad pultem.
  p.rect(12 * T, 0.5 * T, 1.6 * T, 6, 0x7a8a6a);
  p.ellipse(12.8 * T, 0.6 * T, 12, 3, 0x6a7a5a);
  p.rect(12 * T + 20, 0.5 * T - 1, 2, 2, 0x1a1a1a);
  for (let i = 0; i < 6; i++) p.line((0.3 + i * 0.12) * T, 3 * T, (0.6 + i * 0.12) * T, 6 * T, 0x8a8a6a);
  // Cedule HOSPŮDKA U HRÁZE.
  p.rect(15 * T, 3, 6 * T, 18, 0x1a3a2a);
  p.frame(15 * T, 3, 6 * T, 18, 0xd8c070);
  for (let i = 0; i < 12; i++) p.rect(15 * T + 6 + i * 7, 9, 4, 6, 0xd8c070);

  // Regál s lahvemi a pult.
  {
    const [x, y, w, h] = SHELF;
    p.rect(x * T, y * T, w * T, h * T, 0x4a3a28);
    for (let i = 0; i < 26; i++) p.rect(x * T + 4 + i * 5.6, y * T + 3, 3, 9, [0x3a8a3a, 0x6a8aa8, 0xd8b030, 0xe8e0c8][i % 4]);
    const [cx, cy, cw, ch] = COUNTER;
    p.rect(cx * T, cy * T, cw * T, ch * T, 0x3a5a4a);
    p.rect(cx * T, cy * T, cw * T, 3, 0x5a8a6a);
    p.rect(cx * T, (cy + ch) * T - 2, cw * T, 2, 0x1a2a20);
    for (const tx of [4, 5]) p.rect(tx * T, cy * T + 2, 4, 8, 0xc8c8c0);
    for (const sx of [2.5, 4.5, 6.5, 8.5, 10]) p.ellipse(sx * T, (cy + ch + 0.6) * T, 4, 4, 0x2a1a10);
  }
  // Stoly s ubrusy (kostka) a pivy.
  for (const [x, y, w, h] of TABLES) {
    p.rect(x * T + 2, y * T + 3, w * T, h * T, 0x000000, 0.3);
    p.rect(x * T, y * T, w * T, h * T, 0xd8d8d0);
    for (let i = 0; i < w * 2; i++) for (let j = 0; j < h * 2; j++) if ((i + j) % 2 === 0) p.rect((x + i / 2) * T, (y + j / 2) * T, T / 2, T / 2, 0xc84a3a, 0.7);
    p.frame(x * T, y * T, w * T, h * T, 0x6a3a2a);
    p.rect((x + 0.5) * T, (y + 0.4) * T, 4, 6, 0xe8c040);
    for (let k = 0; k + 0.5 < w; k++) {
      p.rect((x + k) * T + 4, (y - 0.7) * T, 8, 6, 0x3a2a1a);
      p.rect((x + k) * T + 4, (y + h) * T + 5, 8, 6, 0x3a2a1a);
    }
  }
  // Kamna v rohu.
  {
    const [x, y, w, h] = STOVE;
    p.rect(x * T, y * T, w * T, h * T, 0x2a2a2a);
    p.rect(x * T + 3, y * T + 3, w * T - 6, h * T - 8, 0xd86a2a);
    p.rect(x * T + 5, y * T + 5, w * T - 10, 4, 0xffc040);
  }
  // Sklep: zeď s dveřmi, regály s prázdnými lahvemi, bedny.
  for (const [x, y, w, h] of CELLAR_WALL) {
    p.rect(x * T, y * T, w * T, h * T, 0x3a3a34);
    p.rect(x * T + 2, (y + h) * T, w * T, 3, 0x000000, 0.25);
  }
  p.rect((CELLAR_X + 1) * T, 8.4 * T, 2.4 * T, 1.6 * T, 0xd8b030);
  p.frame((CELLAR_X + 1) * T, 8.4 * T, 2.4 * T, 1.6 * T, 0x8a6a20);
  for (let i = 0; i < 6; i++) p.ellipse((CELLAR_X + 1.3 + i * 0.36) * T, 9.1 * T, 1.5, 1.5, 0x3a6a2a);
  p.rect((W - 2) * T, 2.4 * T, 0.8 * T, 6 * T, 0x4a3a28);
  for (let i = 0; i < 10; i++) p.rect((W - 1.9) * T, (2.6 + i * 0.55) * T, 4, 6, 0x6a8a5a);

  // Dveře ven dole.
  p.rect(DOOR.x * T, (H - 1) * T, DOOR.w * T, T, 0x4a3a2a);
  p.rect(DOOR.x * T + 2, (H - 1) * T + 2, DOOR.w * T - 4, T - 2, 0x6a5a3a);
  p.rect(DOOR.x * T, (H - 1) * T - 1, DOOR.w * T, 1, 0xffd23f);
  return p;
}
