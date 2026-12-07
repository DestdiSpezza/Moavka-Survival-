import Phaser from 'phaser';
import type { Pedestrian } from '../../entities/Pedestrian';
import type { Dialog, DialogCtx, DialogOption } from '../../story/dialog';
import { carriesCargo, doneFlag, SHOP_MIN } from '../../story/jobs';
import type { NpcId } from '../../story/npcs';
import type { Point } from '../../systems/combat';
import { Cargo } from './cargo';
import { Job, type JobResult } from './Job';
import { Rider } from './rider';
import { doorOf } from './route';

type Phase = 'helper' | 'load' | 'ride' | 'arrive' | 'prchard' | 'vesta' | 'end';
type Helper = 'zjebal' | 'dennySochar' | 'miniVesta';

const end = (text: string, fn?: (c: DialogCtx) => void): DialogOption => ({ text, do: fn });

const CALLS = [
  'Telefon – Vesta: „Ty jedeš přes díru? Tam je díra! Teď už tam jsou dvě.“',
  'Telefon – Vesta: „V tom regálu je zboží za víc než tvoje auto. Teda moje auto. Teda cizí auto.“',
  'Telefon – Vesta: „Pomaleji. Rychleji. Pomaleji. Už jsi tam?“',
  'Telefon – Vesta: „Slyším, jak cinkaj flašky. Každý cinknutí ti strhnu.“',
  'Telefon – Vesta: „Řekni sousedům, že stěhuju obchod. Ať to vědí všichni. Hlavně Renata.“',
];

/**
 * Obchod do eRka (ADR-048, Vesta): Vesta se z eRka nehne, tak ať obchod přijde za ním.
 * Potřebuješ pomocníka (Zjebal nebo Denny sochař jako parťák z eRka, nebo Mini Vesta od hřiště),
 * dodávku, naložit u Vestova baráku a dovézt k eRku aspoň na 60 %. Každý pomocník misi
 * mění. U eRka se postaví Prchard; s Mini Vestou pak z pokladny chybí pětistovka.
 */
export class ObchodJob extends Job {
  readonly id = 'vesta-obchod' as const;
  private phase: Phase = 'helper';
  private helper: Helper | null = null;
  private mini: Rider | null = null;
  private cargo: Cargo | null = null;
  private callIn = 10;
  private loanAt = 18;
  private loanAsked = false;
  private timer = 0;
  private result: JobResult = 'run';
  private warnedAt = -100;
  private prchard: Pedestrian | null = null;
  private vesta: Pedestrian | null = null;

  private get shop(): Point | null {
    const b = this.g.world.buildings.find((x) => x.name === 'Vesta');
    return b ? doorOf(b, 1.8) : null;
  }

  /** Je pomocník u hráče? */
  private helperNear(): boolean {
    const g = this.g;
    if (this.helper === 'miniVesta') return !!this.mini?.near(70);
    if (this.helper && g.pals.id !== this.helper) return false;
    return !!this.helper && g.pals.near(this.helper);
  }

  objective(): string {
    const pct = Math.round(this.cargo?.pct ?? 100);
    switch (this.phase) {
      case 'helper':
        return 'Sežeň pomocníka na nošení: Zjebal nebo Denny sochař (parťák z eRka), nebo Mini Vesta u hřiště';
      case 'load':
        return this.g.driving && carriesCargo(this.g.driving.spec.kind) ? 'Přijeď k Vestovu baráku a nalož obchod' : 'Sežeň dodávku, teréňák nebo traktor a přijeď k Vestovu baráku';
      case 'ride':
        return `Dovez obchod k eRku (zboží ${pct} %, pod ${SHOP_MIN} % je konec; hvězdy ${this.g.police.wanted.level})`;
      default:
        return 'Obchod je u eRka. Teď ho ještě dostat dovnitř.';
    }
  }

  target(): Point | null {
    const g = this.g;
    if (g.area.id !== 'moravka') return null;
    if (this.phase === 'helper') return g.townsfolk.ped('miniVesta') && this.story.has(doneFlag('minivesta-babeta')) ? g.townsfolk.ped('miniVesta') : this.story.pubDoor;
    if (this.phase === 'load') return this.shop;
    if (this.phase === 'ride') return this.story.pubDoor;
    return null;
  }

  update(dt: number): JobResult {
    const g = this.g;
    if (this.result !== 'run') return this.result;
    if (this.mini) {
      const r = this.mini.update(dt);
      if (r !== 'ok' && this.phase !== 'prchard' && this.phase !== 'vesta') {
        this.failReason = r === 'dead' ? 'Mini Vesta to nepřežil. Vesta to nepřežije taky. A ty ho.' : 'Mini Vesta se ztratil. Šel pěšky. Jak boomer.';
        return 'fail';
      }
    }
    // Pomocník z eRka (parťák) se počítá, až když jde s hráčem.
    if (this.phase === 'helper' && (g.pals.id === 'zjebal' || g.pals.id === 'dennySochar')) {
      this.helper = g.pals.id;
      this.phase = 'load';
      g.toast(this.helper === 'zjebal' ? 'Zjebal: „Hehe, nosit umím. V deset ale musím domů, víš.“' : 'Denny sochař: „Nosit? Jasně. Stovka za hodinu. Dělám si srandu. Asi.“');
    }
    if (this.phase === 'load') return this.load();
    if (this.phase === 'ride') return this.ride(dt);
    if (this.phase === 'arrive') {
      this.timer += dt;
      if (this.timer > 1.2 && !this.story.inputBlocked) {
        this.phase = 'prchard';
        this.story.talk(this.prchardDialog());
      }
    }
    return 'run';
  }

  private load(): JobResult {
    const g = this.g;
    if (this.helper !== 'miniVesta' && g.pals.id !== this.helper) return this.lostHelper();
    const v = g.driving;
    const s = this.shop;
    if (!v || !s || !carriesCargo(v.spec.kind) || Math.abs(v.speed) > 20 || Phaser.Math.Distance.Between(v.x, v.y, s.x, s.y) > 46) return 'run';
    if (!this.helperNear()) {
      const now = g.time.now / 1000;
      if (now - this.warnedAt > 6) g.toast('Sám regál neuneseš. Kde je pomocník?');
      this.warnedAt = now;
      return 'run';
    }
    // Nakládání: krátká scéna, regál, pokladna a krabice.
    this.cutscene(
      [
        [200, () => g.toast('Nakládáte regál, pokladnu a šest krabic. Vesta volá, ať to neodřete.')],
        [900, () => g.cameras.main.shake(120, 0.003)],
        [700, () => g.speech.say(v, 'Hotovo. Teď opatrně.', 0x3a3a3a, 1800)],
      ],
      () => undefined,
    );
    this.cargo = new Cargo(v, false);
    this.phase = 'ride';
    return 'run';
  }

  private lostHelper(): JobResult {
    this.failReason =
      this.helper === 'zjebal' ? 'Zjebal šel domů. Ajina. Regál nemá kdo nosit.' : 'Denny sochař odešel. Prý umění. Regál nemá kdo nosit.';
    return 'fail';
  }

  private ride(dt: number): JobResult {
    const g = this.g;
    const c = this.cargo!;
    if (c.v.wrecked) {
      this.failReason = 'Auto i s obchodem je na šrot. Vesta: „Řeknu to všem.“';
      return 'fail';
    }
    if (this.helper !== 'miniVesta' && g.pals.id !== this.helper) return this.lostHelper();
    if (g.driving === c.v) c.update(dt);
    if (c.pct < SHOP_MIN) {
      this.failReason = `Zboží je na ${Math.round(c.pct)} %. Vesta: „To už není obchod, to je sběrnej dvůr.“`;
      return 'fail';
    }
    this.callIn -= dt;
    if (this.callIn <= 0) {
      this.callIn = 20 + g.random() * 8;
      g.toast(CALLS[Math.floor(g.random() * CALLS.length)]);
    }
    // Denny sochař si cestou chce půjčit.
    if (this.helper === 'dennySochar' && !this.loanAsked && g.driving === c.v) {
      this.loanAt -= dt;
      if (this.loanAt <= 0 && !this.story.inputBlocked) {
        this.loanAsked = true;
        this.story.talk(this.loanDialog());
      }
    }
    const v = g.driving;
    const d = this.story.pubDoor;
    if (!v || v !== c.v || Math.abs(v.speed) > 20 || Phaser.Math.Distance.Between(v.x, v.y, d.x, d.y) > 60) return 'run';
    if (g.police.wanted.level > 0) {
      const now = g.time.now / 1000;
      if (now - this.warnedAt > 6) g.toast('Telefon – Vesta: „S fízlama k eRku? Zbav se jich. Prchard nechce modrý světla. Kazí atmosféru.“');
      this.warnedAt = now;
      return 'run';
    }
    // U eRka: vyložit, Prchard vyjde ven.
    g.exitVehicle();
    this.phase = 'arrive';
    this.timer = 0;
    this.prchard = g.townsfolk.spawn('prchard', d.x + 10, d.y + 4);
    g.speech.say(this.prchard, 'Co to je? Co to NESETE?', 0x6a5a20, 1800);
    return 'run';
  }

  private loanDialog(): Dialog {
    const c = this.cargo!;
    return {
      id: 'obchod-loan',
      start: 'd',
      nodes: {
        d: {
          speaker: 'dennySochar',
          text: 'Hele… když už jedem. Nemáš dvě stovky? Na materiál. Na umění. Na pivo. Jinak vezmu pokladnu jako zástavu. Jako umělec.',
          options: [
            { text: 'Tady máš. (200 Kč)', cost: 200, do: (x) => x.rel('dennySochar', 10) },
            end('Ne. A pokladnu nech být.', () => {
              c.pct -= 20;
              this.g.toast('Denny sochař „zabavil“ pokladnu. Zboží −20 %.');
            }),
            end('Až to vyložíme.', () => {
              c.pct -= 10;
              this.g.toast('Denny sochař se urazil a hodil krabici z okna. Zboží −10 %.');
            }),
          ],
        },
      },
    };
  }

  private prchardDialog(): Dialog {
    const g = this.g;
    const after = () => this.toVesta();
    return {
      id: 'obchod-prchard',
      start: 'p0',
      nodes: {
        p0: {
          speaker: 'prchard',
          text: 'Obchod? V MÝ hospodě? Ne. Tady se prodává pivo. A rum. A Plotková. Teda Plotková ne. Obchod ne.',
          options: [
            { text: 'Dostaneš podíl z každý prodaný věci.', next: 'p1' },
            { text: 'Plotková, řekni mu to. (3 panáky, 180 Kč)', cost: 180, next: 'p2' },
            { text: 'Tak to postavíme na parkovišti.', next: 'p3' },
          ],
        },
        p1: {
          speaker: 'prchard',
          text: 'Podíl. Hm. Deset procent. A pivo pro tebe o pět korun dráž. Za starosti.',
          options: [
            end('Platí.', (c) => (c.rel('prchard', 10), c.flag('obchod:podil'), after())),
            end('Za starosti? Jasně.', (c) => (c.rel('prchard', 10), c.flag('obchod:podil'), after())),
            end('Ty jsi lichvář.', (c) => (c.rel('prchard', 5), c.flag('obchod:podil'), after())),
          ],
        },
        p2: {
          speaker: 'plotkova',
          text: 'Hik. Prcharde. Když tu bude obchod, nemusím chodit pro cigára k Vestovi. Do Vestova baráku. Kam Vesta nechodí. Hik. Logický.',
          options: [
            end('Přesně.', (c) => (c.rel('plotkova', 10), after())),
            end('Plotková má pravdu.', (c) => (c.rel('plotkova', 10), after())),
            end('Na zdraví, Plotková.', (c) => (c.rel('plotkova', 10), after())),
          ],
        },
        p3: {
          speaker: 'prchard',
          text: 'Na parkovišti? Bez povolení? To ti fízlové spočítaj. Mně je to jedno. Parkoviště je obecní.',
          options: [
            end('Riskneme to.', () => (g.police.raiseTo(1, this.story.pubDoor), after())),
            end('Fízlové nakupujou taky.', () => (g.police.raiseTo(1, this.story.pubDoor), after())),
            { text: 'Tak radši ten podíl.', next: 'p1' },
          ],
        },
      },
    };
  }

  /** Vesta poprvé za deset let vyjde z eRka. S Mini Vestou chybí v pokladně pětistovka. */
  private toVesta(): void {
    const g = this.g;
    const d = this.story.pubDoor;
    this.phase = 'vesta';
    this.vesta = g.townsfolk.spawn('vesta', d.x - 8, d.y + 2);
    g.cameras.main.shake(150, 0.004);
    g.speech.say(this.vesta, 'Vyšel jsem ven. Poprvé za deset let. Ať to všichni vidí!', 0xc8302a, 2200);
    g.time.delayedCall(1400, () => this.story.talk(this.vestaDialog()));
  }

  private vestaDialog(): Dialog {
    const finish = () => {
      this.doneText = 'Vesta má obchod v eRku. Sousedi to vědí. Renata to věděla dřív.';
      this.story.flag('vesta:obchodVeRku');
      this.story.moveShop();
      this.result = 'done';
    };
    if (this.helper !== 'miniVesta') {
      return {
        id: 'obchod-vesta',
        start: 'v',
        nodes: {
          v: {
            speaker: 'vesta',
            text: 'Obchod v eRku. Pivo a zboží pod jednou střechou. Já jsem génius. Teda ty jsi to nosil{|a}, ale já to vymyslel.',
            options: [end('Génius.', finish), end('Hlavně že nemusíš chodit.', finish), end('Ještě že tě máme.', finish)],
          },
        },
      };
    }
    return {
      id: 'obchod-vesta',
      start: 'v0',
      nodes: {
        v0: {
          speaker: 'vesta',
          text: 'Počkej. Pokladna. Chybí pětistovka. Kdo vezl pokladnu? Ty a… můj syn. Hm.',
          options: [
            { text: 'Vzal ji tvůj syn.', do: (c) => (c.rel('vesta', 5), c.rel('miniVesta', -30), c.flag('obchod:prasklMiniVestu')), next: 'v1' },
            { text: 'Doplatím to. (500 Kč)', cost: 500, do: (c) => (c.rel('miniVesta', 25), c.flag('obchod:krylMiniVestu')), next: 'v2' },
            { text: 'Nevím. Já nic.', do: (c) => c.rel('vesta', -15), next: 'v3' },
          ],
        },
        v1: {
          speaker: 'vesta',
          text: 'MŮJ SYN?! …Po kom to má? …No jo, po mně. Řeknu to všem. Teda tohle ne.',
          options: [end('Nikomu to neřeknu.', finish), end('Jablko nepadá daleko.', finish), end('Mikinu má taky po tobě.', finish)],
        },
        v2: {
          speaker: 'vesta',
          text: 'Pětistovka je zpátky. Zázrak. Mini Vesta na tebe kouká, jako by ti dlužil. Protože ti dluží.',
          options: [end('Ať to vrátí.', finish), end('Rodina je rodina.', finish), end('Nech to být.', finish)],
        },
        v3: {
          speaker: 'vesta',
          text: 'Nevíš. Ty nevíš, syn neví, pětistovka neví. Odměnu ti dám, ale budu si to pamatovat. Řeknu to všem.',
          options: [end('Jasně.', finish), end('Komu všem?', finish), end('…', finish)],
        },
      },
    };
  }

  dialogFor(npc: NpcId, base: string): Dialog | null {
    if (this.phase !== 'helper' || npc !== 'miniVesta' || !this.story.has(doneFlag('minivesta-babeta'))) return null;
    return {
      id: 'obchod-mini',
      start: 'm',
      nodes: {
        m: {
          speaker: 'miniVesta',
          text: 'Táta stěhuje obchod? Do eRka? Bruh. To je jako jeho celej život v jednom stěhování. Pomůžu. Zadarmo. Fr.',
          options: [
            end('Pojď.', () => {
              const p = this.g.townsfolk.ped('miniVesta')!;
              this.mini = new Rider(this.g, 'miniVesta', { x: p.x + 12, y: p.y + 6 }, { speed: 80, color: 0xc8302a, lines: ['Táta o tom ví? Jasně že ví. Táta ví všechno. Kromě věcí.', 'Lowkey se těším, že táta bude mít obchod u piva. Highkey taky.'] });
              this.helper = 'miniVesta';
              this.phase = 'load';
            }),
            end('Zadarmo? Podezřelý.'),
            { text: 'Radši pokecáme.', then: base },
          ],
        },
      },
    };
  }

  cleanup(): void {
    this.mini?.destroy();
    this.mini = null;
    for (const p of [this.prchard, this.vesta]) if (p) this.g.townsfolk.remove(p);
    this.prchard = this.vesta = null;
    if (this.story.cutscene) this.story.cutscene = false;
  }
}
