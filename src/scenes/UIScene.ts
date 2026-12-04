import Phaser from 'phaser';
import { STAMINA_MAX } from '../systems/movement';
import { T } from '../texts/cs';
import { Tile } from '../world/tiles';
import { pixelFont } from './BootScene';
import { GROUP_IDS, HOSTILE_AT } from '../systems/respect';
import { GROUPS } from '../world/gangs';
import type { RespectHud } from './Gangs';
import type { AnnounceHud } from './Announcer';
import type { MenuHud } from './Economy';
import type { MissionHud } from './Story';
import { fillText } from '../texts/gender';
import { type GameScene, MINIMAP, type PlayerHud, type VehicleHud } from './GameScene';
import { touch } from '../input/touch';

const HP_COLORS: Record<string, number> = { ok: 0x6fd16a, smoke: 0xe0b23a, fire: 0xe0442a };

/** HUD přes hru: minimapa, místo, dech, vozidlo (rychlost, stav), nápovědy a hlášky. */
export class UIScene extends Phaser.Scene {
  private zoneText!: Phaser.GameObjects.Text;
  private staminaBar!: Phaser.GameObjects.Rectangle;
  private toastText!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;
  private controlsText!: Phaser.GameObjects.Text;
  private carPanel!: Phaser.GameObjects.Container;
  private carName!: Phaser.GameObjects.Text;
  private carSpeed!: Phaser.GameObjects.Text;
  private carHp!: Phaser.GameObjects.Rectangle;
  private healthBar!: Phaser.GameObjects.Rectangle;
  private armorBar!: Phaser.GameObjects.Rectangle;
  private moneyText!: Phaser.GameObjects.Text;
  private weaponText!: Phaser.GameObjects.Text;
  private ammoText!: Phaser.GameObjects.Text;
  private crosshair!: Phaser.GameObjects.Graphics;
  private deathText!: Phaser.GameObjects.Text;
  private stars: Phaser.GameObjects.Text[] = [];
  private wantedText!: Phaser.GameObjects.Text;
  private announceText!: Phaser.GameObjects.Text;
  private debugText!: Phaser.GameObjects.Text;
  private stonedTint!: Phaser.GameObjects.Rectangle;
  private respectBars: Phaser.GameObjects.Rectangle[] = [];
  private respectValues: Phaser.GameObjects.Text[] = [];
  private respectNames: Phaser.GameObjects.Text[] = [];
  private clockText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private goalText!: Phaser.GameObjects.Text;
  private boardBox!: Phaser.GameObjects.Container;
  private boardTitle!: Phaser.GameObjects.Text;
  private boardPanel!: Phaser.GameObjects.Rectangle;
  private boardBody!: Phaser.GameObjects.Text;
  private missionTitle!: Phaser.GameObjects.Text;
  private missionObjective!: Phaser.GameObjects.Text;
  /** Filmové pruhy, titulek aktu a nápověda k přeskočení (úvodní scéna). */
  private letterbox!: Phaser.GameObjects.Rectangle[];
  private actTitle!: Phaser.GameObjects.Text;
  private skipHint!: Phaser.GameObjects.Text;
  /** Co bylo schované kvůli úvodní scéně (po ní se to zase ukáže). */
  private cinemaHidden: Set<Phaser.GameObjects.GameObject> | null = null;
  private arrow!: Phaser.GameObjects.Triangle;
  private hintText!: Phaser.GameObjects.Text;
  private lastZone = '';
  private wasExhausted = false;
  private wasInForest = false;
  /** Déšť přes obrazovku (pod HUDem), ADR-039. */
  private rain!: Phaser.GameObjects.Particles.ParticleEmitter;
  /** Řádek s ovládáním je vidět jen chvíli po startu a po nastoupení či vystoupení. */
  private controlsUntil = 0;
  private lastControls = '';

  constructor() {
    super('UI');
  }

  create(): void {
    const { width, height } = this.scale;
    const { x, y, w, h } = MINIMAP;
    // Po trávě od Omyxe: zelený závoj přes hru (pod HUDem).
    this.stonedTint = this.add.rectangle(0, 0, width, height, 0x5adf5a, 0).setOrigin(0);
    if (!this.textures.exists('raindrop')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xdde8ff, 0.8).fillRect(0, 0, 2, 18);
      g.generateTexture('raindrop', 2, 18);
      g.destroy();
    }
    this.rain = this.add.particles(0, 0, 'raindrop', {
      x: { min: -40, max: width + 160 }, y: -16, lifespan: 900, speedY: { min: 620, max: 760 }, speedX: { min: -150, max: -110 },
      rotate: 11, alpha: { start: 0.7, end: 0.4 }, frequency: 16, quantity: 0, emitting: true,
    });
    // Tmavé panely pod HUDem (čitelnost na pestré mapě).
    const hudPanel = (px: number, py: number, pw: number, ph: number) =>
      this.add.rectangle(px, py, pw, ph, 0x0a0a10, 0.34).setOrigin(0).setStrokeStyle(1, 0x000000, 0.5);
    hudPanel(x - 6, y + h + 6, 262, 108 + GROUP_IDS.length * 20 + 6);
    hudPanel(width - 232, 8, 224, 172);
    // Noc: tmavý závoj pod HUDem (HUD se kreslí až po něm, takže zůstane čitelný).
    this.add.rectangle(x - 2, y - 2, w + 4, h + 4).setOrigin(0).setStrokeStyle(3, 0xf2e9d0);
    this.zoneText = this.add.text(x, y + h + 10, '', pixelFont(18, '#ffd23f')).setStroke('#000', 3);

    this.add.text(x, y + h + 38, T.stamina, pixelFont(14)).setStroke('#000', 3);
    this.add.rectangle(x + 70, y + h + 41, 124, 12, 0x000000, 0.6).setOrigin(0);
    this.staminaBar = this.add.rectangle(x + 72, y + h + 43, 120, 8, 0x6fd16a).setOrigin(0);

    // Zdraví a vesta pod dechem.
    const bar = (label: string, row: number, color: number) => {
      this.add.text(x, y + h + 38 + row * 20, label, pixelFont(14)).setStroke('#000', 3);
      this.add.rectangle(x + 70, y + h + 41 + row * 20, 124, 12, 0x000000, 0.6).setOrigin(0);
      return this.add.rectangle(x + 72, y + h + 43 + row * 20, 120, 8, color).setOrigin(0);
    };
    this.healthBar = bar(T.health, 1, 0xd94040);
    this.armorBar = bar(T.armor, 2, 0x4a7ad9);

    // Peníze a zbraň vpravo nahoře.
    this.moneyText = this.add.text(width - 16, 16, '', pixelFont(24, '#6fd16a')).setOrigin(1, 0).setStroke('#000', 5);
    this.weaponText = this.add.text(width - 16, 50, '', pixelFont(18, '#f2e9d0')).setOrigin(1, 0).setStroke('#000', 3);
    this.ammoText = this.add.text(width - 16, 74, '', pixelFont(16, '#ffd23f')).setOrigin(1, 0).setStroke('#000', 3);
    this.scoreText = this.add.text(width - 16, 96, '', pixelFont(14, '#c8c0a8')).setOrigin(1, 0).setStroke('#000', 3);
    this.goalText = this.add.text(width - 16, 116, '', { ...pixelFont(13, '#c8c0a8'), align: 'right' }).setOrigin(1, 0).setStroke('#000', 3);

    // Zakázka: název a úkol pod hodinami, šipka k cíli na okraji obrazovky.
    this.missionTitle = this.add.text(width / 2, 70, '', pixelFont(16, '#ffd23f')).setOrigin(0.5, 0).setStroke('#000', 3);
    this.missionObjective = this.add.text(width / 2, 92, '', pixelFont(15, '#ffffff')).setOrigin(0.5, 0).setStroke('#000', 3);
    this.letterbox = [this.add.rectangle(0, 0, width, 0, 0x000000).setOrigin(0).setDepth(50), this.add.rectangle(0, height, width, 0, 0x000000).setOrigin(0).setDepth(50)];
    this.actTitle = this.add.text(width / 2, height / 2 - 120, '', pixelFont(44, '#ffd23f')).setOrigin(0.5).setStroke('#2a1d12', 8).setDepth(51).setAlpha(0);
    this.skipHint = this.add.text(width - 20, height - 16, '', pixelFont(14, '#c8c0a8')).setOrigin(1, 1).setDepth(51);
    this.arrow = this.add.triangle(0, 0, 0, -9, 18, 0, 0, 9, 0xffd23f).setStrokeStyle(2, 0x000000).setVisible(false);

    // Nápovědy tutoriálu vlevo dole.
    this.hintText = this.add
      .text(16, height - 150, '', { ...pixelFont(15, '#ffffff'), wordWrap: { width: 330 }, backgroundColor: '#1a2a1acc', padding: { x: 10, y: 8 } })
      .setStroke('#000', 3);

    // Nabídka zakázek u zadavatele.
    const panel = this.add.rectangle(0, 0, 520, 250, 0x111111, 0.88).setOrigin(0.5, 0).setStrokeStyle(2, 0xf2e9d0);
    this.boardPanel = panel;
    this.boardTitle = this.add.text(0, 12, '', pixelFont(20, '#ffd23f')).setOrigin(0.5, 0).setStroke('#000', 3);
    this.boardBody = this.add.text(-245, 46, '', { ...pixelFont(14), wordWrap: { width: 490 }, lineSpacing: 4 });
    // Vpravo od panelu respektu, aby ho nezakrývala.
    this.boardBox = this.add.container(width / 2 + 110, 130, [panel, this.boardTitle, this.boardBody]).setVisible(false);

    this.crosshair = this.add.graphics().setDepth(100);
    this.deathText = this.add.text(width / 2, height / 2 - 40, T.died, pixelFont(64, '#d94040')).setOrigin(0.5).setStroke('#000', 8).setVisible(false);

    // Respekt u skupin: středová čárka = 0, doprava plus, doleva mínus.
    this.respectBars = [];
    this.respectValues = [];
    this.respectNames = [];
    const ry = y + h + 108;
    GROUP_IDS.forEach((id, i) => {
      const spec = GROUPS[id];
      const rowY = ry + i * 20;
      this.respectNames.push(this.add.text(x, rowY - 3, spec.name, pixelFont(14, spec.css)).setStroke('#000', 3));
      this.add.rectangle(x + 100, rowY, 124, 12, 0x000000, 0.6).setOrigin(0);
      this.add.rectangle(x + 162, rowY - 1, 2, 14, 0xf2e9d0).setOrigin(0.5, 0);
      this.respectBars.push(this.add.rectangle(x + 162, rowY + 2, 0, 8, spec.color).setOrigin(0, 0));
      this.respectValues.push(this.add.text(x + 230, rowY - 3, '0', pixelFont(14)).setStroke('#000', 3));
    });
    this.clockText = this.add.text(width / 2, 46, '', pixelFont(16, '#f2e9d0')).setOrigin(0.5, 0).setStroke('#000', 3);
    // Co policie ví (vpravo od hvězdiček).
    this.wantedText = this.add.text(width / 2 + 82, 22, '', pixelFont(14, '#9fc4ff')).setOrigin(0, 0.5).setStroke('#000', 3);
    // Obecní rozhlas a rádio: rámeček pod úkolem mise.
    this.announceText = this.add
      .text(width / 2, 122, '', { ...pixelFont(15, '#ffe9a0'), wordWrap: { width: 400 }, align: 'center', backgroundColor: '#1a1408d8', padding: { x: 12, y: 7 } })
      .setOrigin(0.5, 0)
      .setVisible(false);
    // Ladicí překryv F9: řetězce událostí.
    this.debugText = this.add
      .text(width - 16, 190, '', { ...pixelFont(12, '#c8ffc8'), wordWrap: { width: 470 }, backgroundColor: '#000000b0', padding: { x: 8, y: 6 } })
      .setOrigin(1, 0)
      .setVisible(false);

    // Hvězdičky hledanosti nahoře uprostřed.
    this.stars = [];
    for (let i = 0; i < 5; i++) {
      this.stars.push(this.add.text(width / 2 + (i - 2) * 30, 22, '★', pixelFont(26, '#ffd23f')).setOrigin(0.5).setStroke('#000', 3));
    }

    // Panel vozidla vpravo dole.
    // Na mobilu je vpravo dole ÚTOK a E: panel auta jde doprostřed dolů.
    const px = touch.enabled ? width / 2 - 100 : width - 220;
    const py = touch.enabled ? height - 78 : height - 110;
    this.carName = this.add.text(0, 0, '', pixelFont(16, '#ffd23f')).setStroke('#000', 3);
    this.carSpeed = this.add.text(0, 22, '', pixelFont(28)).setStroke('#000', 5);
    const hpBack = this.add.rectangle(0, 62, 204, 12, 0x000000, 0.6).setOrigin(0);
    this.carHp = this.add.rectangle(2, 64, 200, 8, 0x6fd16a).setOrigin(0);
    this.carPanel = this.add.container(px, py, [this.carName, this.carSpeed, hpBack, this.carHp]).setVisible(false);

    this.controlsText = this.add.text(width - 12, height - 12, T.controls, pixelFont(14, '#f2e9d0')).setOrigin(1).setStroke('#000', 3).setAlpha(0.8);
    this.promptText = this.add.text(width / 2, height / 2 + 40, '', pixelFont(16, '#ffffff')).setOrigin(0.5).setStroke('#000', 3);
    this.toastText = this.add.text(width / 2, height - 60, '', pixelFont(18, '#ffffff')).setOrigin(0.5).setStroke('#000', 3);

    const game = this.scene.get('Game');
    game.events.on('toast', (text: string) => this.say(text));
    game.events.on('banner', (text: string) => {
      this.deathText.setText(fillText(text)).setColor(text === T.died ? '#d94040' : text === T.busted ? '#6a9aff' : '#ffd23f');
      this.deathText.setVisible(true).setAlpha(0);
      this.tweens.add({ targets: this.deathText, alpha: 1, duration: 500, hold: 900, yoyo: true, onComplete: () => this.deathText.setVisible(false) });
    });
    this.events.once('shutdown', () => {
      game.events.off('toast');
      game.events.off('banner');
    });
  }

  update(): void {
    const stoned = (this.registry.get('stoned') as number | undefined) ?? 0;
    this.stonedTint.setAlpha(stoned * (0.16 + 0.08 * Math.sin(this.time.now / 700)));
    const game = this.scene.get('Game') as GameScene;
    const p = game.player;
    if (!p) return;

    const zone = (this.registry.get('zone') as string) ?? '';
    if (zone !== this.lastZone) {
      this.lastZone = zone;
      this.zoneText.setText(zone);
    }

    this.staminaBar.width = 120 * (p.move.stamina / STAMINA_MAX);
    this.staminaBar.fillColor = p.move.exhausted ? 0xd9534f : 0x6fd16a;
    if (p.move.exhausted && !this.wasExhausted) this.say(T.exhausted);
    this.wasExhausted = p.move.exhausted;

    const inForest = this.registry.get('tile') === Tile.ForestFloor;
    if (inForest && !this.wasInForest) this.say(T.forest);
    this.wasInForest = inForest;

    const car = this.registry.get('vehicle') as VehicleHud | null;
    this.carPanel.setVisible(!!car);
    // Na mobilu jsou ovladače popsané přímo na tlačítkách (a tutoriál mluví o klávesách).
    const controls = car ? T.controlsCar : T.controls;
    const now = this.time.now;
    if (controls !== this.lastControls) {
      this.controlsUntil = now + (this.lastControls ? 8000 : 30000);
      this.lastControls = controls;
    }
    const left = this.controlsUntil - now;
    this.controlsText.setText(controls).setVisible(!touch.enabled && left > -1000).setAlpha(0.8 * Math.min(1, Math.max(0, (left + 1000) / 1000)));
    const rain = (this.registry.get('rain') as number | undefined) ?? 0;
    this.rain.setQuantity(Math.round(rain * 9));
    if (car) {
      this.carName.setText(car.name);
      this.carSpeed.setText(`${car.kmh} ${T.kmh}`);
      this.carHp.width = 200 * car.hp;
      this.carHp.fillColor = HP_COLORS[car.state] ?? 0x6fd16a;
    }
    this.promptText.setText((this.registry.get('prompt') as string) ?? '');

    const me = this.registry.get('player') as PlayerHud | undefined;
    if (me) {
      this.healthBar.width = 120 * (me.health / 100);
      this.armorBar.width = 120 * (me.armor / 100);
      this.moneyText.setText(`${me.money.toLocaleString('cs-CZ')} ${T.currency}`);
      this.weaponText.setText(me.weapon);
      this.ammoText.setText(me.ammo === null ? '' : String(me.ammo));
    }

    if (me) this.scoreText.setText(`Skóre ${me.score.toLocaleString('cs-CZ')}`);
    this.updateMissionHud();
    const hint = this.registry.get('hint') as string | null;
    this.hintText.setVisible(!!hint && !this.boardBox.visible && !touch.enabled);
    if (hint) this.hintText.setText(`💡 ${hint}`).setY(this.scale.height - 95 - this.hintText.height);

    const gangs = this.registry.get('gangs') as RespectHud | undefined;
    if (gangs) {
      GROUP_IDS.forEach((id, i) => {
        const r = gangs.respect[id];
        this.respectNames[i].setText(gangs.names[id]);
        const bar = this.respectBars[i];
        // Záporný respekt roste doleva od středu.
        bar.width = Math.abs(r) * 0.6;
        bar.x = r >= 0 ? MINIMAP.x + 163 : MINIMAP.x + 162 - bar.width;
        this.respectValues[i].setText(`${r > 0 ? '+' : ''}${Math.round(r)}`).setColor(r <= HOSTILE_AT ? '#ff7a6a' : r <= -40 ? '#ffb86a' : r >= 50 ? '#9fffa0' : '#f2e9d0');
      });
      this.clockText.setText(gangs.clock);
    }

    const wanted = this.registry.get('wanted') as { level: number; searching: boolean; desc?: string } | undefined;
    this.wantedText.setText(wanted?.desc ? fillText(`Hledají: ${wanted.desc}`) : '');
    const ann = this.registry.get('announce') as AnnounceHud | null | undefined;
    const gameNow = (this.scene.get('Game') as GameScene).time.now / 1000;
    // Když je otevřená nabídka (obchod, garáž, Omyx), hlášení ji nepřekrývá.
    if (ann && gameNow < ann.until && !this.registry.get('menu')) {
      const prefix = ann.channel === 'rozhlas' ? '📢 Obecní rozhlas: ' : '📻 Rádio: ';
      this.announceText.setText(prefix + ann.text).setVisible(true).setColor(ann.channel === 'rozhlas' ? '#ffe9a0' : '#a0e4ff');
    } else {
      this.announceText.setVisible(false);
    }
    const dbg = this.registry.get('eventChains') as { lines: string[]; chains3: number; total: number } | undefined;
    const showDbg = !!this.registry.get('debugEvents') && !!dbg;
    this.debugText.setVisible(showDbg);
    if (showDbg && dbg) {
      this.debugText.setText(`UDÁLOSTI (F9) · záznamů ${dbg.total} · řetězců se 3+ systémy bez hráče: ${dbg.chains3}\n\n${dbg.lines.join('\n')}`);
    }
    const level = wanted?.level ?? 0;
    // Když tě policie zrovna nevidí, hvězdy blikají.
    const blink = wanted?.searching && Math.floor(this.time.now / 300) % 2 === 0;
    this.stars.forEach((s, i) => {
      const on = i < level;
      s.setColor(on ? '#ffd23f' : '#3a3a3a').setAlpha(on ? (blink ? 0.35 : 1) : level > 0 ? 0.7 : 0.25);
    });

    // Zaměřovač místo kurzoru.
    const ptr = this.input.activePointer;
    this.crosshair.clear().lineStyle(2, 0x000000, 0.8);
    this.crosshair.strokeCircle(ptr.x, ptr.y, 7);
    this.crosshair.lineStyle(1, 0xffffff, 1).strokeCircle(ptr.x, ptr.y, 7);
    this.crosshair.fillStyle(0xffffff).fillRect(ptr.x - 1, ptr.y - 1, 2, 2);
    this.cinema(!!this.registry.get('cutscene'));
  }

  /** Během úvodní scény je vidět jen obraz, pruhy a titulek, žádné HUD ani minimapa. */
  private cinema(on: boolean): void {
    (this.scene.get('Game') as GameScene).cameras.getCamera('minimap')?.setVisible(!on);
    if (on) {
      const keep = new Set<Phaser.GameObjects.GameObject>([...this.letterbox, this.actTitle, this.skipHint]);
      this.cinemaHidden ??= new Set();
      for (const o of this.children.list) {
        const v = o as unknown as Phaser.GameObjects.Components.Visible;
        if (keep.has(o) || !v.visible) continue;
        v.setVisible(false);
        this.cinemaHidden.add(o);
      }
    } else if (this.cinemaHidden) {
      for (const o of this.cinemaHidden) if (o.active) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(true);
      this.cinemaHidden = null;
    }
  }

  private updateMissionHud(): void {
    const act = this.registry.get('act') as string | undefined;
    this.goalText.setText(act ?? '').setColor('#ffd23f');

    const menu = this.registry.get('menu') as MenuHud | null;
    this.boardBox.setVisible(!!menu);
    if (menu) {
      this.boardTitle.setText(menu.title).setColor(menu.css);
      this.boardBody.setText(`${menu.lines.join('\n')}${menu.lines.length ? '\n\n' : ''}${menu.hint}`);
    }

    // Úvodní scéna: pruhy nahoře a dole, titulek aktu.
    const cut = this.registry.get('cutscene') as { title: string; hint: string } | null | undefined;
    const bar = cut ? 56 : 0;
    for (const r of this.letterbox) r.setSize(this.scale.width, Phaser.Math.Linear(r.height, bar, 0.12));
    this.letterbox[1].setY(this.scale.height - this.letterbox[1].height);
    this.actTitle.setText(cut?.title ?? '').setAlpha(Phaser.Math.Linear(this.actTitle.alpha, cut?.title ? 1 : 0, 0.08));
    this.skipHint.setText(cut?.hint ?? '');

    // Výška panelu podle textu (ať nezakrývá panel auta dole).
    if (this.boardBox.visible) this.boardPanel.setSize(520, this.boardBody.height + 64);

    const m = cut ? null : (this.registry.get('mission') as MissionHud | null);
    this.missionTitle.setText(m ? m.title : '').setColor('#ffd23f');
    this.missionObjective.setText(m ? fillText(m.objective) : '');

    // Šipka na okraji obrazovky, když je cíl mimo záběr.
    const game = this.scene.get('Game') as GameScene;
    const cam = game.cameras.main;
    if (!m?.target) {
      this.arrow.setVisible(false);
      return;
    }
    const sx = (m.target.x - cam.worldView.x) * cam.zoom;
    const sy = (m.target.y - cam.worldView.y) * cam.zoom;
    const { width, height } = this.scale;
    const margin = 40;
    const inside = sx > margin && sx < width - margin && sy > margin && sy < height - margin;
    this.arrow.setVisible(!inside);
    if (!inside) {
      const cx = width / 2;
      const cy = height / 2;
      const angle = Math.atan2(sy - cy, sx - cx);
      const t = Math.min((width / 2 - margin) / Math.abs(Math.cos(angle) || 1e-6), (height / 2 - margin) / Math.abs(Math.sin(angle) || 1e-6));
      this.arrow.setPosition(cx + Math.cos(angle) * t, cy + Math.sin(angle) * t).setRotation(angle);
    }
  }

  private say(text: string): void {
    this.toastText.setText(text).setAlpha(1);
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: 2200, duration: 600 });
  }
}
