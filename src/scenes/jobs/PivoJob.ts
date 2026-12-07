import Phaser from 'phaser';
import { Sound } from '../../audio/Sound';
import type { Pedestrian } from '../../entities/Pedestrian';
import type { Dialog, DialogCtx, DialogOption } from '../../story/dialog';
import { BARRELS, barrelsLeft, carriesCargo, NOISE, noiseStep } from '../../story/jobs';
import type { NpcId } from '../../story/npcs';
import type { Point } from '../../systems/combat';
import { Cargo } from './cargo';
import { ensureBarrelTexture } from '../HrazScene';
import { Job, type JobResult } from './Job';

type Phase = 'scout' | 'plan' | 'load' | 'ride' | 'arrive' | 'omyx' | 'end';
type Mode = 'none' | 'night' | 'kibi';

const end = (text: string, fn?: (c: DialogCtx) => void): DialogOption => ({ text, do: fn });
const STOCK = 'hraz:sudy';
const KIBI_TIME = 60;

/**
 * Pivo od konkurence (ADR-048, Prchard): pivovar nepřivezl, sudy má Lojza v Hospůdce u Hráze.
 * Nejdřív průzkum (rozhovor s Lojzou), pak tři cesty: v noci zadem a potichu (hluk budí Lojzu),
 * ve dne s Kibim jako rozptýlením (60 s, než se ženské pohádají), nebo koupit (Prchard se urazí).
 * Sudy se v zatáčkách kutálejí; dovézt aspoň tři. V jednom sudu je Omyxova skrýš.
 */
export class PivoJob extends Job {
  readonly id = 'prchard-pivo' as const;
  private phase: Phase = 'scout';
  private mode: Mode = 'none';
  private noise = 0;
  private kibiLeft = 0;
  private carried = 0;
  private loaded = 0;
  private bought = false;
  private haggled = false;
  private cargo: Cargo | null = null;
  private props: Phaser.GameObjects.Image[] = [];
  private caught = false;
  private result: JobResult = 'run';
  private warnedAt = -100;
  private prchard: Pedestrian | null = null;
  private timer = 0;

  start(): void {
    this.story.state.counts[STOCK] = BARRELS.stock;
    ensureBarrelTexture(this.g);
  }

  private get stock(): number {
    return this.story.state.counts[STOCK] ?? BARRELS.stock;
  }

  objective(): string {
    switch (this.phase) {
      case 'scout':
        return 'Zajdi do Hospůdky u Hráze a vyzvídej u Lojzy';
      case 'plan':
        return this.carried
          ? `Sudy u Hráze: ${this.carried}. Přijeď pro ně dodávkou (nebo vezmi další)`
          : 'Sudy ze sklepa u Hráze: v noci (23–5) zadem potichu, ve dne s Kibim jako parťákem, nebo je kup od Lojzy';
      case 'load':
        return `Přijeď k Hospůdce dodávkou, teréňákem nebo traktorem a nalož ${this.carried} sudů`;
      case 'ride':
        return `Dovez sudy do eRka (sudy ${this.left}/${this.loaded}, potřeba ${BARRELS.need}; v zatáčkách se kutálejí)`;
      case 'omyx':
        return 'Vrať Omyxovi jeho „heřmánek“ ze sudu';
      default:
        return 'Pivo teče. Konkurence brečí.';
    }
  }

  private get left(): number {
    return this.cargo ? barrelsLeft(this.loaded, this.cargo.pct) : this.loaded;
  }

  target(): Point | null {
    const g = this.g;
    if (g.area.id !== 'moravka') return null;
    if (this.phase === 'ride') return this.story.pubDoor;
    if (this.phase === 'omyx') return this.story.inPub('omyx') ? this.story.pubDoor : g.dealer.ped;
    return this.story.hrazDoor;
  }

  // ---------- Hospůdka ----------

  cellarOpen(): boolean {
    return this.phase === 'plan' && (this.mode === 'night' || this.mode === 'kibi');
  }

  hrazEnter(night: boolean): void {
    const g = this.g;
    // V noci není koho vyzvídat: sklep pod schody najdeš sám.
    if (this.phase === 'scout' && night) this.phase = 'plan';
    if (this.phase !== 'plan') return;
    if (night) {
      this.mode = 'night';
      this.noise = 0;
      g.toast('Zadní vchod, pajcrem. Lojza spí nahoře. Potichu: neběhej a nekutálej sudy hned po sobě.');
    } else if (g.pals.id === 'kibi') {
      this.mode = 'kibi';
      this.kibiLeft = KIBI_TIME;
      g.toast('Kibi si sedl k Lojzovi na bar. Za chvíli tu budou jeho ženský. Máš minutu, sklep je volný.');
    } else this.mode = 'none';
  }

  hrazTick(dt: number, speed: number, inCellar: boolean): { status: string; kick: boolean } {
    if (this.caught) return { status: '', kick: true };
    if (this.mode === 'night') {
      this.noise = noiseStep(this.noise, dt, speed);
      if (this.noise >= NOISE.wake) return this.catch('Nahoře zavrzala postel. Lojza s brokovnicí: „Kdo je tam?!“ Utekl{|a} jsi. Bez sudů.');
      const bars = Math.round(this.noise / 10);
      return { status: `Hluk [${'#'.repeat(bars)}${'.'.repeat(Math.max(0, 10 - bars))}]  Sudy venku: ${this.carried}`, kick: false };
    }
    if (this.mode === 'kibi') {
      this.kibiLeft -= dt;
      if (this.kibiLeft <= 0) {
        this.mode = 'none';
        if (inCellar) return this.catch('Ženský odešly, Lojza se vrátil k pultu a našel tě ve sklepě. Vyhodil tě. I s Kibim.');
        this.g.toast('Hádka skončila, Lojza je zpátky u pultu. Sklep je zavřený.');
      }
      return { status: this.mode === 'kibi' ? `Kibiho ženský: ${Math.ceil(this.kibiLeft)} s  Sudy venku: ${this.carried}` : '', kick: false };
    }
    return { status: '', kick: false };
  }

  private catch(reason: string): { status: string; kick: boolean } {
    this.caught = true;
    this.failReason = reason;
    this.result = 'fail';
    return { status: '', kick: true };
  }

  takeBarrel(): void {
    if (!this.cellarOpen() || this.stock <= 0) return;
    this.story.state.counts[STOCK] = this.stock - 1;
    this.carried++;
    if (this.mode === 'night') this.noise += NOISE.barrel;
    Sound.jingle(true);
  }

  hrazExit(): void {
    this.mode = 'none';
    if (this.carried > 0 && this.phase === 'plan') this.showBarrels();
  }

  /** Sudy čekají venku u Hospůdky. */
  private showBarrels(): void {
    const g = this.g;
    const d = this.story.hrazDoor!;
    for (const p of this.props) p.destroy();
    this.props = [];
    for (let i = 0; i < this.carried; i++) {
      const img = g.add.image(d.x + 22 + (i % 3) * 10, d.y - 2 + Math.floor(i / 3) * 10, 'hraz-sud').setDepth(4);
      g.cameras.getCamera('minimap')?.ignore(img);
      this.props.push(img);
    }
  }

  // ---------- Venku ----------

  update(dt: number): JobResult {
    if (this.result !== 'run') return this.result;
    if (this.phase === 'plan' && this.carried > 0 && !this.story.inputBlocked) this.phase = 'load';
    if (this.phase === 'load') return this.load();
    if (this.phase === 'ride') return this.ride(dt);
    if (this.phase === 'arrive') {
      this.timer += dt;
      if (this.timer > 1 && !this.story.inputBlocked) {
        this.phase = 'end';
        this.story.talk(this.twist());
      }
    }
    return 'run';
  }

  private load(): JobResult {
    const g = this.g;
    const v = g.driving;
    const d = this.story.hrazDoor;
    if (!v || !d || !carriesCargo(v.spec.kind) || Math.abs(v.speed) > 20 || Phaser.Math.Distance.Between(v.x, v.y, d.x, d.y) > 56) return 'run';
    this.loaded = this.carried;
    for (const p of this.props) p.destroy();
    this.props = [];
    this.cargo = new Cargo(v, true);
    this.phase = 'ride';
    g.speech.say(v, `${this.loaded} sudů naloženo. Teď hlavně nezatáčet.`, 0x3a3a3a, 2000);
    return 'run';
  }

  private ride(dt: number): JobResult {
    const g = this.g;
    const c = this.cargo!;
    if (c.v.wrecked) {
      this.failReason = 'Auto je na šrot a pivo teče do přehrady. Ryby slaví.';
      return 'fail';
    }
    const before = this.left;
    if (g.driving === c.v) c.update(dt);
    if (this.left < before) this.dropBarrel(c.v.x, c.v.y, c.v.rotation);
    if (this.left < BARRELS.need) {
      this.failReason = `Zbyly ${this.left} sudy. Na festival málo. Prchard: „To vypije Plotková do oběda.“`;
      return 'fail';
    }
    const v = g.driving;
    const d = this.story.pubDoor;
    if (!v || v !== c.v || Math.abs(v.speed) > 20 || Phaser.Math.Distance.Between(v.x, v.y, d.x, d.y) > 60) return 'run';
    if (g.police.wanted.level > 0) {
      const now = g.time.now / 1000;
      if (now - this.warnedAt > 6) g.toast('Prchard z okna: „S fízlama za zadkem ke mně ne! Ztrať je.“');
      this.warnedAt = now;
      return 'run';
    }
    g.exitVehicle();
    this.prchard = g.townsfolk.spawn('prchard', d.x + 10, d.y + 4);
    g.speech.say(this.prchard, `${this.left} sudů. Hm. Ukaž.`, 0x6a5a20, 1600);
    this.phase = 'arrive';
    this.timer = 0;
    return 'run';
  }

  /** Viditelná chvíle: sud vypadne z korby a kutálí se pryč. */
  private dropBarrel(x: number, y: number, rot: number): void {
    const g = this.g;
    const a = rot + Math.PI / 2 + (g.random() < 0.5 ? Math.PI : 0);
    const img = g.add.image(x, y, 'hraz-sud').setDepth(6);
    g.cameras.getCamera('minimap')?.ignore(img);
    g.tweens.add({ targets: img, x: x + Math.cos(a) * 60, y: y + Math.sin(a) * 60, angle: 540, duration: 1400, ease: 'Quad.out', onComplete: () => g.tweens.add({ targets: img, alpha: 0, delay: 4000, duration: 800, onComplete: () => img.destroy() }) });
    g.toast(`Sud vypadl a kutálí se pryč! (zbývá ${this.left})`);
  }

  private twist(): Dialog {
    const g = this.g;
    const finish = (text: string) => () => {
      this.doneText = text;
      this.result = 'done';
    };
    return {
      id: 'pivo-twist',
      start: 't0',
      nodes: {
        t0: {
          speaker: 'prchard',
          text: `${this.left} sudů. Dobrý. …Počkej. Tenhle je lehčí. A šustí. …V sudu je igelitka. Heřmánek. Hodně heřmánku.${this.bought ? ' A mimochodem, tys to KOUPIL{|A}? U Lojzy? Za moje… teda za tvoje? Přeplatil{|a} jsi konkurenci.' : ''}`,
          enter: (c) => (this.bought ? c.rel('prchard', -15) : undefined),
          options: [
            { text: 'Nech si to, Prcharde. Na horší časy.', do: (c) => (c.rel('prchard', 10), c.rel('omyx', -20)), next: 't1' },
            { text: 'To je Omyxovo. Vrátím mu to.', next: 't2' },
            { text: 'To si nechám já.', next: 't3' },
          ],
        },
        t1: {
          speaker: 'prchard',
          text: 'Horší časy jsou každej den. Díky. Pivo teče, festival žije. Lojza bude zuřit.',
          options: [end('Ať zuří.', finish('Prchard má pivo i heřmánek. Omyx zatím neví nic.')), end('Na zdraví.', finish('Prchard má pivo i heřmánek. Omyx zatím neví nic.')), end('Omyx nesmí nic vědět.', finish('Prchard má pivo i heřmánek. Omyx zatím neví nic.'))],
        },
        t2: {
          speaker: 'prchard',
          text: 'Omyx schovává zboží u Lojzy? Ve sklepě konkurence? To je buď genialita, nebo Omyx. Nes mu to.',
          options: [
            end('Jdu.', () => (this.phase = 'omyx')),
            end('Pivo je tvoje, igelitka jeho.', () => (this.phase = 'omyx')),
            end('Genialita to není.', () => (this.phase = 'omyx')),
          ],
        },
        t3: {
          speaker: 'prchard',
          text: 'Jak chceš. Já nic neviděl. Já nikdy nic nevidím, proto tu ještě je eRko.',
          options: [
            end('Prodám to Hasičům. Na výcvik. (+350 Kč)', (c) => {
              g.player.money += 350;
              c.rel('omyx', -30);
              c.flag('pivo:heřmánekProdán');
              finish('Pivo teče. Heřmánek odletěl k Hasičům. Omyx to jednou zjistí.')();
            }),
            end('Schovám si to.', (c) => {
              c.rel('omyx', -30);
              c.flag('pivo:heřmánekProdán');
              finish('Pivo teče. Heřmánek máš ty. Omyx to jednou zjistí.')();
            }),
            { text: 'Ne, vrátím to Omyxovi.', next: 't2' },
          ],
        },
      },
    };
  }

  dialogFor(npc: NpcId, base: string): Dialog | null {
    if (npc === 'lojza' && (this.phase === 'scout' || (this.phase === 'plan' && !this.carried))) return this.lojzaDialog(base);
    if (npc === 'omyx' && this.phase === 'omyx') return this.omyxDialog();
    return null;
  }

  private lojzaDialog(base: string): Dialog {
    const scouted = () => {
      if (this.phase === 'scout') {
        this.phase = 'plan';
        this.g.toast('Sklep: v noci Lojza spí (23–5), ve dne hlídá. Leda by ho něco zaměstnalo. Třeba Kibiho ženský.');
      }
    };
    const buy = () => () => {
      this.bought = true;
      this.carried = 4;
      this.story.state.counts[STOCK] = Math.max(0, this.stock - 4);
      this.showBarrels();
    };
    return {
      id: 'pivo-lojza',
      start: 'l0',
      nodes: {
        l0: {
          speaker: 'lojza',
          text: 'Z eRka? Prchardovi nepřivezli pivo, co? Slyšel jsem. Celá přehrada to slyšela. Já mám sudů plnej sklep. Pod zámkem. Spím nad ním.',
          enter: (c) => (c.know('lojza'), scouted()),
          options: [
            { text: `Prodáš mi čtyři sudy? (${BARRELS.buyPrice} Kč)`, cost: BARRELS.buyPrice, do: buy(), next: 'sold' },
            { text: 'Za kolik bys je dal se slevou?', when: () => !this.haggled, next: 'h0' },
            { text: 'Jen jsem se {přišel|přišla} podívat.', then: base },
          ],
        },
        h0: {
          speaker: 'lojza',
          text: 'Se slevou? Prchardovi? Leda kdybys mi slíbil{|a}, že mu řekneš, že moje pivo je lepší.',
          enter: () => (this.haggled = true),
          options: [
            { text: `Řeknu mu to. (${BARRELS.haggledPrice} Kč)`, cost: BARRELS.haggledPrice, do: (c) => (c.rel('prchard', -10), buy()()), next: 'sold' },
            { text: `Tak za plnou. (${BARRELS.buyPrice} Kč)`, cost: BARRELS.buyPrice, do: buy(), next: 'sold' },
            end('To radši ukradnu.'),
          ],
        },
        sold: {
          speaker: 'lojza',
          text: 'Čtyři sudy jsou venku u dveří. A vyřiď Prchardovi, že u Hráze se pivo nikdy nedojde. Jen u něj.',
          options: [end('Vyřídím.'), end('To mu radši neřeknu.'), end('Díky, Lojzo.')],
        },
      },
    };
  }

  /** Omyx přes den u řeky (venku nemluví přes Story.talkNpc). */
  interact(): boolean {
    const g = this.g;
    const o = g.dealer.ped;
    if (this.phase !== 'omyx' || !o?.active || g.driving || Phaser.Math.Distance.Between(o.x, o.y, g.player.x, g.player.y) > 26) return false;
    this.story.talk(this.omyxDialog());
    return true;
  }

  private omyxDialog(): Dialog {
    const done = (money: number) => (c: DialogCtx) => {
      this.g.player.money += money;
      c.rel('omyx', 20);
      c.rel('prchard', -5);
      this.doneText = `Pivo teče, Omyx má zpátky heřmánek a dluží ti. +${money} Kč od Omyxe.`;
      this.result = 'done';
    };
    return {
      id: 'pivo-omyx',
      start: 'o',
      nodes: {
        o: {
          speaker: 'omyx',
          text: 'MŮJ HEŘMÁNEK! Ze sudu? U Lojzy? Tam ho NIKDO nehledá, to byl PLÁN. Byl. Díky. Tady tři stovky. A Prchardovi ani slovo.',
          options: [end('Ani slovo.', done(300)), end('Prchard to ví.', done(300)), end('Příště schovej líp.', done(300))],
        },
      },
    };
  }

  cleanup(): void {
    for (const p of this.props) p.destroy();
    this.props = [];
    if (this.prchard) this.g.townsfolk.remove(this.prchard);
    this.prchard = null;
  }
}
