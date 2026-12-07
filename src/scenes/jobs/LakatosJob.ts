import Phaser from 'phaser';
import { TILE } from '../../config';
import { Sound } from '../../audio/Sound';
import type { Vehicle } from '../../entities/Vehicle';
import type { Dialog, DialogCtx, DialogOption } from '../../story/dialog';
import { LAKATOS, type LakatosClue } from '../../story/jobs';
import type { NpcId } from '../../story/npcs';
import type { Point } from '../../systems/combat';
import { pixelFont } from '../BootScene';
import { Job, type JobResult } from './Job';
import { Rider } from './rider';

type Phase = 'clues' | 'hraz' | 'escort' | 'metejka' | 'deliver' | 'end';
type Choice = 'pravda' | 'kryt' | 'metejka';

const end = (text: string, fn?: (c: DialogCtx) => void): DialogOption => ({ text, do: fn });
const TALK_KEY = 'lak:ukecat';

const LAKATOS_LINES = [
  'Já jsem nikam neutek. Já jsem jen… dlouho nepřišel.',
  'Pepa se bude zlobit? Pepa se zlobí pořád. To je jeho hobby.',
  'Hadice jsou v eRku. Pod lavicí. Kdyby se ptali.',
  'Jeď opatrně, mám v sobě dvanáct stovek Lojzova piva.',
  'Kdyby hořelo, zastav. Ne že bych hasil, ale rád se dívám.',
];

/**
 * Najdi Lakatoše (ADR-048, Hasiči): tři stopy po vesnici (Prchard, Renata, hasičská Avie)
 * vedou do Hospůdky u Hráze. Lakatoš tam sedí na dluh; Lojzu jde zaplatit, ukecat, nebo
 * Lakatoše vytáhnout silou (štamgasti Hospůdky pak jdou po hráči). Cestou se Lakatoš
 * přizná, že platil Pepovou kartou: prásknout, krýt, nebo to prodat Metějkovi.
 */
export class LakatosJob extends Job {
  readonly id = 'pepa-lakatos' as const;
  private phase: Phase = 'clues';
  private avie: Vehicle | null = null;
  private avieLabel: Phaser.GameObjects.Text | null = null;
  private rider: Rider | null = null;
  private leave: 'pay' | 'talk' | 'force' | null = null;
  private choice: Choice | null = null;
  private result: JobResult = 'run';

  private clue(c: LakatosClue): boolean {
    return this.story.has(`lak:${c}`);
  }

  private get clues(): number {
    return LAKATOS.clues.filter((c) => this.clue(c)).length;
  }

  start(): void {
    const g = this.g;
    const h = g.world.buildings.find((b) => b.name === 'Hasiči');
    if (!h) return;
    // Hasičská Avie stojí vedle zbrojnice (dodávka s nápisem).
    this.avie = g.addVehicle('dodavka', (h.x + h.w + 2) * TILE, (h.y + h.h / 2) * TILE, Math.PI / 2, 1);
    this.avie.owner = 'hasici';
    this.avieLabel = g.add.text(this.avie.x, this.avie.y - 20, 'AVIE', pixelFont(14, '#ff6a4a')).setOrigin(0.5).setScale(0.5).setStroke('#000', 3).setDepth(44);
    g.cameras.getCamera('minimap')?.ignore(this.avieLabel);
  }

  objective(): string {
    switch (this.phase) {
      case 'clues':
        return `Najdi stopy po Lakatošovi (${this.clues}/3): Prchard v eRku, Renata na zastávce, hasičská Avie u zbrojnice`;
      case 'hraz':
        return 'Lakatoš je v Hospůdce u Hráze. Dostaň ho ven (Lojza)';
      case 'escort':
        return this.rider?.car ? 'Odvez Lakatoše k Pepovi ke zbrojnici' : 'Dovez Lakatoše k Pepovi (jde s tebou, zastav mu autem)';
      case 'metejka':
        return 'Řekni Metějkovi v eRku o Pepově kartě (Lakatoš počká venku)';
      case 'deliver':
        return 'Předej Lakatoše Pepovi u zbrojnice (promluv s Pepou)';
      default:
        return 'Lakatoš je doma. Teda u hasičů. To je skoro totéž.';
    }
  }

  target(): Point | null {
    const g = this.g;
    if (g.area.id !== 'moravka') return null;
    switch (this.phase) {
      case 'clues':
        if (!this.clue('avie') && this.avie) return this.avie;
        if (!this.clue('kobyla')) return g.townsfolk.kobyla;
        return this.story.pubDoor;
      case 'hraz':
        return this.story.hrazDoor;
      case 'metejka':
        return this.story.pubDoor;
      case 'escort':
      case 'deliver':
        return g.townsfolk.ped('pepa');
      default:
        return null;
    }
  }

  hrazNpcs(): NpcId[] {
    return this.phase === 'hraz' ? ['lakatos'] : [];
  }

  /** Po rozhovoru s Lojzou: Lakatoš jde s hráčem ven. */
  hrazTick(): { status: string; kick: boolean } {
    return { status: '', kick: this.phase === 'hraz' && !!this.leave };
  }

  hrazExit(): void {
    if (this.phase !== 'hraz' || !this.leave) return;
    const g = this.g;
    const d = this.story.hrazDoor!;
    this.rider = new Rider(g, 'lakatos', { x: d.x - 14, y: d.y + 12 }, { speed: 58, lostAfter: LAKATOS.lostAfter, lines: LAKATOS_LINES, color: 0x6a3a2a });
    this.phase = 'escort';
    if (this.leave === 'force') {
      // Štamgasti Hospůdky vyběhnou za hráčem.
      for (let i = 0; i < 3; i++) {
        const m = g.gangs.spawnAt('stamgasti', d.x - 20 + i * 20, d.y + 4, 1.2);
        g.gangs.engage(m, 'player', false);
      }
      g.toast('Lojza: „KLUCI! Ten z eRka nám krade Lakatoše!“ Štamgasti od Hráze jdou po tobě.');
      g.cameras.main.shake(200, 0.006);
    }
  }

  interact(): boolean {
    const g = this.g;
    const a = this.avie;
    if (this.phase !== 'clues' || this.clue('avie') || !a || g.driving || Phaser.Math.Distance.Between(g.player.x, g.player.y, a.x, a.y) > 28) return false;
    this.found('avie', 'Navigace v Avii: poslední cíl HOSPŮDKA U HRÁZE. Oblíbené: HOSPŮDKA U HRÁZE. Domů: HOSPŮDKA U HRÁZE.');
    return true;
  }

  private found(c: LakatosClue, text: string): void {
    if (this.clue(c)) return;
    this.story.flag(`lak:${c}`);
    this.g.toast(text);
    if (this.clues >= 3) {
      this.phase = 'hraz';
      this.story.announce('', 'Všechny stopy vedou k Hospůdce u Hráze. Kam jinam.');
      Sound.jingle(true);
    }
  }

  update(dt: number): JobResult {
    this.avieLabel?.setPosition(this.avie?.x ?? 0, (this.avie?.y ?? 0) - 20).setVisible(!!this.avie?.active && this.phase === 'clues');
    if (this.result !== 'run') return this.result;
    if (!this.rider || this.phase === 'clues' || this.phase === 'hraz') return 'run';
    const r = this.rider.update(dt);
    if (r === 'dead') {
      this.failReason = 'Lakatoš to nepřežil. Pepa bude muset na soutěž s Metějkou. To je horší než smrt.';
      return 'fail';
    }
    if (r === 'lost') {
      this.failReason = 'Lakatoš se ztratil. Nejspíš sedí zase u Lojzy. Na dluh.';
      return 'fail';
    }
    // Zvrat: daleko od Hráze se Lakatoš přizná.
    const d = this.story.hrazDoor;
    const at = this.rider.pos;
    if (this.phase === 'escort' && !this.choice && d && at && Phaser.Math.Distance.Between(at.x, at.y, d.x, d.y) > 420 && !this.story.inputBlocked) {
      this.story.talk(this.confession());
    }
    return 'run';
  }

  dialogFor(npc: NpcId, base: string): Dialog | null {
    if (this.phase === 'clues' && npc === 'prchard' && !this.clue('prchard')) return this.prchardClue(base);
    if (this.phase === 'clues' && npc === 'kobyla' && !this.clue('kobyla')) return this.renataClue(base);
    if (this.phase === 'hraz' && npc === 'lojza') return this.lojzaDebt();
    if (this.phase === 'hraz' && npc === 'lakatos') return this.lakatosStuck();
    if (this.phase === 'metejka' && npc === 'metejka') return this.metejkaDeal();
    if ((this.phase === 'escort' || this.phase === 'deliver') && npc === 'pepa' && this.choice && this.rider?.near(90)) return this.pepaEnd();
    return null;
  }

  private prchardClue(base: string): Dialog {
    return {
      id: 'lak-prchard',
      start: 'p',
      nodes: {
        p: {
          speaker: 'prchard',
          text: 'Lakatoš? Byl tu v pondělí. Platil kartou. KARTOU. V eRku. Na kartě stálo Josef. Lakatoš se jmenuje Lakatoš.',
          enter: () => this.found('prchard', 'Lakatoš platil v eRku cizí kartou. Na jméno Josef.'),
          options: [end('Josef. Zajímavý.'), end('Kdo je Josef?'), { text: 'Radši pokecáme.', then: base }],
        },
      },
    };
  }

  private renataClue(base: string): Dialog {
    return {
      id: 'lak-renata',
      start: 'r0',
      nodes: {
        r0: {
          speaker: 'kobyla',
          text: 'Lakatoš? Viděla jsem ho. Já vidím všechno. Ale zadarmo nic neříkám. Jsem zastávka, ne informační centrum.',
          options: [
            { text: 'Panáka? (60 Kč)', cost: 60, next: 'r1' },
            { text: 'Řeknu ti drb o Plotkové.', do: (c) => c.rel('plotkova', -10), next: 'r1' },
            { text: 'Tak nic.', then: base },
          ],
        },
        r1: {
          speaker: 'kobyla',
          text: 'Odjel hasičskou Avií k přehradě. Zpátky šel pěšky. Teda po čtyřech. Avie stojí u zbrojnice, jako by se nic nestalo.',
          enter: () => this.found('kobyla', 'Renata: Lakatoš odjel Avií k přehradě.'),
          options: [end('Díky, Renato.'), end('Jak to všechno víš?'), end('Po čtyřech. Jasně.')],
        },
      },
    };
  }

  private lakatosStuck(): Dialog {
    return {
      id: 'lak-stuck',
      start: 'k',
      nodes: {
        k: {
          speaker: 'lakatos',
          text: 'Pepa mě hledá? Tak mu řekni, že jsem tady. Teda neříkej. Nemůžu odejít, Lojza mě nepustí. Dlužím mu. Trochu. Dvanáct stovek.',
          enter: (c) => c.know('lakatos'),
          options: [end('Vyřeším to s Lojzou.'), end('Dvanáct stovek? Za co?'), end('Pij pomaleji.')],
        },
      },
    };
  }

  private lojzaDebt(): Dialog {
    const ok = (c: DialogCtx) => c.count(TALK_KEY) >= 2;
    const point = (c: DialogCtx) => c.count(TALK_KEY, 1);
    const release = (how: 'pay' | 'talk') => () => {
      this.leave = how;
    };
    return {
      id: 'lak-lojza',
      start: 'l0',
      nodes: {
        l0: {
          speaker: 'lojza',
          text: `Lakatoš? Sedí tu od úterka. Dluží mi ${LAKATOS.debt} Kč. Dokud nezaplatí, sedí. A protože pije na dluh, dluží víc. Perpetuum mobile.`,
          enter: (c) => c.know('lojza', 'lakatos'),
          options: [
            { text: `Zaplatím to za něj. (${LAKATOS.debt} Kč)`, cost: LAKATOS.debt, do: release('pay'), next: 'paid' },
            { text: 'Pusť ho. Domluvíme se.', do: (c) => c.count(TALK_KEY, -c.count(TALK_KEY)), next: 'u1' },
            { text: 'Beru si ho. Hned.', next: 'force' },
          ],
        },
        u1: {
          speaker: 'lojza',
          text: 'Domluvíme? A proč bych ho pouštěl?',
          options: [
            { text: 'Jinak ti hasiči zkontrolujou hasicí přístroje.', do: point, next: 'u2' },
            { text: 'Je to hrdina. Zachraňuje lidi.', next: 'u2' },
            { text: 'Protože jsem to {řekl|řekla}.', next: 'u2' },
          ],
        },
        u2: {
          speaker: 'lojza',
          text: 'Hm. A kdo mi zaplatí těch dvanáct stovek? Ty?',
          options: [
            { text: 'Vesta. Vesta platí všechno.', next: 'u3' },
            { text: 'Hasiči ti na bále udělají reklamu.', do: point, next: 'u3' },
            { text: 'Odpracuje to. Bude mýt sklenice.', next: 'u3' },
          ],
        },
        u3: {
          speaker: 'lojza',
          text: 'A co když se vrátí a bude zase pít na dluh?',
          options: [
            { text: 'Tak ho zase zavřeš.', next: 'v' },
            { text: 'Nevrátí. Bude chodit do eRka.', next: 'v' },
            { text: 'Pepa mu zakáže chodit sem. Pepa je velitel.', do: point, next: 'v' },
          ],
        },
        v: {
          speaker: 'lojza',
          text: (c) => (ok(c) ? 'No dobře. Ber si ho. A Pepovi vyřiď, ať mi NEposílá kontrolu hasičáků.' : 'Ne. Lakatoš zůstává. Leda zaplatíš. Nebo silou, ale to bych nezkoušel. Mám tu kluky.'),
          options: [
            { text: 'Jdeme, Lakatoši.', when: ok, do: release('talk') },
            { text: `Tak zaplatím. (${LAKATOS.debt} Kč)`, cost: LAKATOS.debt, when: (c) => !ok(c), do: release('pay'), next: 'paid' },
            { text: 'Tak to vezmu jinak.', next: 'force' },
          ],
        },
        paid: {
          speaker: 'lojza',
          text: 'Dvanáct stovek. Přesně. Lakatoši, jdi. A dlouho se neukazuj. Tak týden.',
          options: [end('Jdeme, Lakatoši.'), end('Díky, Lojzo.'), end('Účtenku?')],
        },
        force: {
          speaker: 'lojza',
          text: 'Silou? U mě? KLUCI! Vstávat, ten z eRka nám bere Lakatoše!',
          options: [end('Lakatoši, POJĎ!', () => (this.leave = 'force')), end('Utíkej, Lakatoši!', () => (this.leave = 'force')), { text: 'Dělal{|a} jsem si srandu.', next: 'l0' }],
        },
      },
    };
  }

  private confession(): Dialog {
    const pick = (c: Choice) => () => {
      this.choice = c;
      this.phase = c === 'metejka' ? 'metejka' : 'deliver';
    };
    return {
      id: 'lak-confess',
      start: 'c0',
      nodes: {
        c0: {
          speaker: 'lakatos',
          text: 'Hele… než mě dovezeš k Pepovi. Ta karta, co jsem s ní platil. Byla Pepova. Vzal jsem mu ji ze zásahovky. Na benzín. Teda na pivo.',
          options: [{ text: 'Tak to řeknu Pepovi.', next: 'c1' }, { text: 'Nic neřeknu. Ale dlužíš mi.', next: 'c2' }, { text: 'Tohle by zajímalo Metějku…', next: 'c3' }],
        },
        c1: {
          speaker: 'lakatos',
          text: 'Prásknout? Mě? Kamaráda? No jo. Asi si to zasloužím. Asi.',
          options: [end('Zasloužíš.', pick('pravda')), end('Promiň.', pick('pravda')), end('Pepa to stejně zjistí.', pick('pravda'))],
        },
        c2: {
          speaker: 'lakatos',
          text: 'Jsi {kámoš|kámoška}. Až budeš potřebovat něco odtáhnout, uhasit nebo zapít, zavolej.',
          options: [end('Platí.', pick('kryt')), end('Hlavně to odtáhnout.', pick('kryt')), end('Ty hasit? Jasně.', pick('kryt'))],
        },
        c3: {
          speaker: 'lakatos',
          text: 'Metějku? To radši prásknout Pepovi. Metějka to bude vykládat celej život. V eRku. Nahlas.',
          options: [end('Přesně proto.', pick('metejka')), end('Za tři stovky by to vykládal i potichu.', pick('metejka')), { text: 'Dobře, tak to řeknu Pepovi.', next: 'c1' }],
        },
      },
    };
  }

  private metejkaDeal(): Dialog {
    return {
      id: 'lak-metejka',
      start: 'm',
      nodes: {
        m: {
          speaker: 'metejka',
          text: 'Pepova karta? LAKATOŠ? HAHA! Tohle budu Pepovi připomínat do smrti. Jeho smrti. Tři stovky, tady.',
          options: [
            end('Beru. (+300 Kč)', () => {
              this.g.player.money += 300;
              this.phase = 'deliver';
            }),
            end('Ale nahlas to neříkej. (+300 Kč)', () => {
              this.g.player.money += 300;
              this.phase = 'deliver';
            }),
            {
              text: 'Ne, rozmyslel{|a} jsem si to.',
              do: () => {
                this.choice = 'pravda';
                this.phase = 'deliver';
              },
            },
          ],
        },
      },
    };
  }

  private pepaEnd(): Dialog {
    const g = this.g;
    const finish = (money: number, text: string, effect: () => void) => () => {
      g.player.money += money;
      effect();
      this.doneText = `${text} +${money} Kč.`;
      this.phase = 'end';
      this.result = 'done';
    };
    const texts: Record<Choice, string> = {
      pravda: 'Lakatoši! …Moje KARTA?! Na PIVO? U HRÁZE?! …Díky, {jmeno}. Lakatoš jde na tři měsíce mýt Avii. Zubním kartáčkem.',
      kryt: 'Lakatoš! Kde jsi byl? …Na školení? U Hráze? Tři dny? No… hlavně že jsi tady. Díky, {jmeno}. Soutěž zachráněná.',
      metejka: 'Lakatoš! Díky, {jmeno}. …Proč se Metějka v eRku tak chechtá? A proč tam pořád někdo křičí „KARTA“?',
    };
    const c = this.choice!;
    const effect = (): void => {
      if (c === 'metejka') {
        g.gangs.mission('stamgasti', 'missionGreen');
        g.gangs.mission('hasici', 'missionFailed');
      } else g.gangs.mission('hasici', 'missionGreen');
      if (c === 'kryt') this.story.flag('lakatos:dluzi');
    };
    const money = c === 'pravda' ? 500 : c === 'kryt' ? 300 : 200;
    const done = c === 'pravda' ? 'Pepa má Lakatoše i kartu.' : c === 'kryt' ? 'Lakatoš ti dluží. Prý cokoli odtáhne.' : 'Pepa má Lakatoše. Metějka má historku.';
    return {
      id: 'lak-pepa',
      start: 'e',
      nodes: {
        e: {
          speaker: 'pepa',
          text: texts[c],
          enter: (x) => x.know('pepa', 'lakatos'),
          options: [end('Rádo se stalo.', finish(money, done, effect)), end('Hlídej si ho.', finish(money, done, effect)), end('A kartu si taky hlídej.', finish(money, done, effect))],
        },
      },
    };
  }

  cleanup(): void {
    this.rider?.destroy();
    this.rider = null;
    this.avieLabel?.destroy();
    this.avieLabel = null;
  }
}
