import Phaser from 'phaser';
import { TILE } from '../../config';
import { Sound } from '../../audio/Sound';
import type { Pedestrian } from '../../entities/Pedestrian';
import type { Vehicle } from '../../entities/Vehicle';
import type { Dialog, DialogCtx, DialogNode, DialogOption } from '../../story/dialog';
import { KOFOLA } from '../../story/hraz';
import { INSPECTION, inspectionPoint, PREP_TASKS, type PrepTask } from '../../story/jobs';
import type { NpcId } from '../../story/npcs';
import type { Point } from '../../systems/combat';
import { pixelFont } from '../BootScene';
import { Job, type JobResult } from './Job';

type Phase = 'prep' | 'inspect' | 'chase' | 'caught' | 'end';

const end = (text: string, fn?: (c: DialogCtx) => void): DialogOption => ({ text, do: fn });
const SCORE = 'kontrola:body';
const CHASE_TIME = 100;

const TASK_NAME: Record<PrepTask, string> = {
  traktor: 'traktor pryč',
  kofola: 'Kofola pro Plotkovou',
  omyx: 'Omyxova taška',
  auto: 'Prchardovo auto k Dennymu',
  metejka: 'Metějka s tebou',
};

/**
 * Zavřou eRko (ADR-048, finále Aktu 1): přijede kontrola z krajské hygieny. Hráč má pár minut
 * na přípravu (3 z 5 úkolů: odvézt traktor, Kofola pro Plotkovou, Omyxova taška ke kontejnerům,
 * Prchardovo auto k Dennymu na lak, Metějka jako parťák na policii). Pak kontrola v pěti
 * otázkách a zvrat: kontrolor je Lojzův bratranec. Uplatit, vyhnat (honička), nebo nechat psát.
 * Úspěch uzavře Akt 1; začíná Akt 2: Válka hospod.
 */
export class KontrolaJob extends Job {
  readonly id = 'prchard-kontrola' as const;
  private phase: Phase = 'prep';
  private left = INSPECTION.prepTime;
  private done = new Set<PrepTask>();
  private hasKofola = false;
  private hasBag = false;
  private car: Vehicle | null = null;
  private carLabel: Phaser.GameObjects.Text | null = null;
  private kontrolor: Pedestrian | null = null;
  private flee: Vehicle | null = null;
  private chaseLeft = CHASE_TIME;
  private stopped = 0;
  private result: JobResult = 'run';

  start(): void {
    const g = this.g;
    const lot = g.world.spots.pubParking;
    if (lot) {
      this.car = g.addVehicle('osobak', (lot.x + lot.w / 2) * TILE, (lot.y + 1) * TILE, 0, 2);
      this.carLabel = g.add.text(this.car.x, this.car.y - 18, 'PRCHARD', pixelFont(14, '#ffd23f')).setOrigin(0.5).setScale(0.5).setStroke('#000', 3).setDepth(44);
      g.cameras.getCamera('minimap')?.ignore(this.carLabel);
    }
    if (this.story.has('lakatos:dluzi')) {
      this.done.add('traktor');
      g.toast('Telefon – Lakatoš: „Traktor od eRka jsem odtáhl ke zbrojnici. Dlužil jsem ti. Teď už ne.“');
    }
  }

  blocksGarage(): boolean {
    return !!this.car && this.g.driving === this.car;
  }

  private get kontejner(): Point | null {
    const b = this.g.world.buildings.find((x) => x.name === 'Kontejner');
    return b ? { x: (b.x + b.w / 2) * TILE, y: (b.y + b.h + 1) * TILE } : null;
  }

  private get garage(): Point | null {
    const s = this.g.world.spots.denny;
    return s ? { x: s.x * TILE, y: s.y * TILE } : null;
  }

  private clock(s: number): string {
    const t = Math.max(0, Math.ceil(s));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  }

  objective(): string {
    switch (this.phase) {
      case 'prep': {
        const list = PREP_TASKS.map((t) => `${TASK_NAME[t]}${this.done.has(t) ? ' ✓' : ''}`).join(', ');
        return `Kontrola za ${this.clock(this.left)}. Hotovo ${this.done.size}/5 (stačí ${INSPECTION.pass}): ${list}. Hotovo? Řekni Prchardovi.`;
      }
      case 'inspect':
        return 'Kontrolor stojí před eRkem. Promluv s ním (E)';
      case 'chase':
        return `Zastav kontrolora, než ujede z Morávky! ${this.clock(this.chaseLeft)}`;
      default:
        return 'Kontrola skončila.';
    }
  }

  target(): Point | null {
    const g = this.g;
    if (g.area.id !== 'moravka') return null;
    if (this.phase === 'inspect') return this.kontrolor;
    if (this.phase === 'chase') return this.flee;
    if (this.phase !== 'prep') return null;
    if (this.hasBag) return this.kontejner;
    if (this.hasKofola) return this.story.pubDoor;
    if (g.driving && g.driving === this.car) return this.garage;
    return null;
  }

  private complete(t: PrepTask, text: string): void {
    if (this.done.has(t)) return;
    this.done.add(t);
    this.g.toast(`${text} (${this.done.size}/5)`);
    Sound.jingle(true);
  }

  update(dt: number): JobResult {
    if (this.result !== 'run') return this.result;
    if (this.car && this.carLabel) this.carLabel.setPosition(this.car.x, this.car.y - 18).setVisible(this.car.active && !this.done.has('auto'));
    if (this.phase === 'prep') {
      this.left -= dt;
      this.checkTasks();
      if (this.left <= 0 && !this.story.inputBlocked) this.arrive();
    } else if (this.phase === 'chase') return this.chase(dt);
    return 'run';
  }

  private checkTasks(): void {
    const g = this.g;
    const tractor = this.story.trailer?.tractor;
    const pub = this.story.pubDoor;
    if (tractor && Phaser.Math.Distance.Between(tractor.x, tractor.y, pub.x, pub.y) > 260) this.complete('traktor', 'Traktor zmizel od eRka. Zemědělská technika? Jaká?');
    const k = this.kontejner;
    const me = g.driving ?? g.player;
    if (this.hasBag && k && Phaser.Math.Distance.Between(me.x, me.y, k.x, k.y) < 40) {
      this.hasBag = false;
      this.complete('omyx', 'Omyxova taška je v kontejneru. Na sběrném dvoře nikdo nic nehledá, jen kovy.');
    }
    const gar = this.garage;
    const v = g.driving;
    if (v && v === this.car && gar && !this.done.has('auto') && Math.abs(v.speed) < 20 && Phaser.Math.Distance.Between(v.x, v.y, gar.x, gar.y) < 50) {
      const denny = g.townsfolk.denny;
      if (denny?.visible) {
        g.economy.respray(0);
        g.speech.say(denny, 'Hm. Jiná barva. Jiný auto. Hm.', 0x2a4a6a, 2200);
        this.complete('auto', 'Vysoký Denny přelakoval Prchardovo auto. Teď je to auto někoho jiného.');
      }
    }
  }

  /** Kontrolor přijede (konec přípravy nebo na pokyn Prcharda). */
  private arrive(): void {
    const g = this.g;
    if (g.pals.near('metejka')) this.done.add('metejka');
    const d = this.story.pubDoor;
    this.kontrolor = g.townsfolk.spawn('kontrolor', d.x + 34, d.y + 26);
    this.phase = 'inspect';
    this.story.announce('KONTROLA PŘIJELA', 'Inženýr Kuchař z krajské hygieny stojí před eRkem s kufříkem. A s úsměvem. To je zlý.');
    g.speech.say(this.kontrolor, 'Dobrý den. Krajská hygiena. Kdo je tu vedoucí?', 0x5a6070, 2600);
  }

  interact(): boolean {
    const g = this.g;
    // Omyx přes den u řeky: venku se s ním mluví přes misi.
    const o = g.dealer.ped;
    if (this.phase === 'prep' && o?.active && !g.driving && Phaser.Math.Distance.Between(o.x, o.y, g.player.x, g.player.y) < 26) {
      const d = this.dialogFor('omyx', 'omyx');
      if (d) {
        this.story.talk(d);
        return true;
      }
    }
    const k = this.kontrolor;
    if (this.phase !== 'inspect' || !k || g.driving || Phaser.Math.Distance.Between(g.player.x, g.player.y, k.x, k.y) > 26) return false;
    this.story.talk(this.inspection());
    return true;
  }

  private inspection(): Dialog {
    const g = this.g;
    const point = (t: PrepTask) => (c: DialogCtx) => c.count(SCORE, inspectionPoint(this.done.has(t), 1));
    const bluff = () => (c: DialogCtx) => c.count(SCORE, inspectionPoint(false, g.random()));
    const q = (t: PrepTask, text: string, good: string, blf: string, honest: string, next: string): DialogNode => ({
      speaker: 'kontrolor',
      text,
      options: [
        { text: good, when: () => this.done.has(t), do: point(t), next },
        { text: blf, do: bluff(), next },
        { text: honest, next },
      ],
    });
    const verdict = (c: DialogCtx) => c.count(SCORE) >= INSPECTION.pass;
    const pass = () => {
      g.player.money += 1000;
      this.doneText = 'eRko zůstává otevřený. Prchard: „Tisícovka. A pivo zadarmo. Jedno. Dneska.“ +1000 Kč.';
      this.phase = 'end';
      this.result = 'done';
    };
    const fail = (why: string) => () => {
      this.failReason = why;
      this.phase = 'end';
      this.result = 'fail';
    };
    return {
      id: 'kontrola',
      start: 'q0',
      nodes: {
        q0: {
          speaker: 'kontrolor',
          text: 'Inženýr Kuchař, krajská hygiena. Mimořádná kontrola na podnět. Anonymní. Pět bodů a jdu. Nebo zavřu. Začneme.',
          enter: (c) => (c.know('kontrolor'), c.count(SCORE, -c.count(SCORE))),
          options: [{ text: 'Začněte.', next: 'q1' }, { text: 'Na podnět koho?', next: 'q1' }, { text: 'Dáte si pivo?', next: 'q1' }],
        },
        q1: q('traktor', 'Bod jedna. Zemědělská technika u vchodu provozovny. Traktor. S vlečkou. Čí je?', 'Jaký traktor? Tady žádný není.', 'To je dekorace. Venkovský styl.', 'Zjebalův. Teda obecní. Teda nevím.', 'q2'),
        q2: q('kofola', 'Bod dva. Obsluha. Paní Plotková. Je střízlivá?', 'Plotková pije jen Kofolu. Podívejte.', 'Ona takhle mluví od narození.', 'Dneska ne. Ani včera.', 'q3'),
        q3: q('omyx', 'Bod tři. Co je to za vůni? Bylinky? V provozovně?', 'Tady nic není, pane inženýre. Čistota.', 'To je heřmánek. Na čaj.', 'To je Omyx. Je tu vždycky.', 'q4'),
        q4: q('auto', 'Bod čtyři. Vozidlo vedoucího parkuje na trávníku. A podle policie je hledané.', 'Které? Tohle je jiná barva. Hledají jiné.', 'To není jeho auto. Je to auto… obce.', 'Prcharde, přeparkuj!', 'q5'),
        q5: q('metejka', 'Bod pět. Volám si asistenci. Policie Frýdek, ať to tu zapečetí.', 'Metějka: „Já tady jsem.“ Policie radši otáčí.', 'Signál je tu jen na kopci. Na Lysý hoře.', 'Volejte, no.', 'phone'),
        phone: {
          speaker: 'narrator',
          text: 'Kontrolorovi zvoní telefon. Na displeji svítí: LOJZA BRATRANEC. „Jo, Lojzo, už to píšu. Zavřu je, neboj. Festival bude u tebe.“',
          options: [{ text: 'Bratranec Lojzy od Hráze? To je střet zájmů!', next: 't' }, { text: 'Takže anonymní podnět měl jméno.', next: 't' }, { text: '…', next: 't' }],
        },
        t: {
          speaker: 'kontrolor',
          text: (c) => `Střet zájmů? To je rodina. ${verdict(c) ? 'Bohužel vám to tu sedí. Skoro všechno.' : 'A papíry mám plný chyb. Vašich.'} Tak co, píšu?`,
          options: [
            { text: `Kolik stojí rodina? (${INSPECTION.bribe} Kč)`, cost: INSPECTION.bribe, next: 'bribe' },
            { text: 'Vypadni z Morávky. Hned.', next: 'run' },
            { text: 'Pište, co vidíte.', next: 'write' },
          ],
        },
        bribe: {
          speaker: 'kontrolor',
          text: 'Tisícovka. Hm. Napíšu „bez závad“. Lojzovi řeknu, že tu byl kulečník moc čistý. To ho dorazí.',
          options: [end('Sbohem, inženýre.', pass), end('Pozdravuj bratrance.', pass), end('Účtenku nechci.', pass)],
        },
        write: {
          speaker: 'kontrolor',
          text: (c) => (verdict(c) ? 'Píšu: bez závad. Skřípe mi pero. Ale píšu. Lojza mě zabije.' : 'Píšu: provozovna se uzavírá. Do odvolání. Hezký den.'),
          options: [
            { text: 'Děkujeme za kontrolu.', when: verdict, do: pass },
            { text: 'Tak to ne! (zkusit znovu)', when: (c) => !verdict(c), do: fail('eRko zavřeli. Prchard se odvolal, Lojza se směje. Zkus kontrolu znovu, Prchard to nevzdá.') },
            { text: 'Tak to vezmeme jinak.', next: 't' },
          ],
        },
        run: {
          speaker: 'kontrolor',
          text: 'Vyhrožujete úřední osobě? To jde rovnou do zprávy! A ta zpráva jede se mnou do Frýdku. HNED.',
          options: [end('Tak to uvidíme.', () => this.startChase()), end('Nedojedeš.', () => this.startChase()), end('Utíkej, Kuchaři.', () => this.startChase())],
        },
      },
    };
  }

  /** Kontrolor naskočí do auta a ujíždí; hráč ho musí zastavit (rozbít auto nebo zablokovat). */
  private startChase(): void {
    const g = this.g;
    const k = this.kontrolor;
    if (k) g.townsfolk.remove(k);
    this.kontrolor = null;
    this.flee = g.addTrafficVehicleNear('osobak', this.story.pubDoor);
    this.carLabel?.destroy();
    this.carLabel = g.add.text(this.flee.x, this.flee.y - 18, 'KONTROLA', pixelFont(14, '#c0c8d8')).setOrigin(0.5).setScale(0.5).setStroke('#000', 3).setDepth(44);
    g.cameras.getCamera('minimap')?.ignore(this.carLabel);
    this.phase = 'chase';
    this.chaseLeft = CHASE_TIME;
  }

  private chase(dt: number): JobResult {
    const g = this.g;
    const v = this.flee!;
    this.carLabel?.setPosition(v.x, v.y - 18);
    this.chaseLeft -= dt;
    const me = g.driving ?? g.player;
    const blocked = Math.abs(v.speed) < 4 && Phaser.Math.Distance.Between(v.x, v.y, me.x, me.y) < 70;
    this.stopped = blocked ? this.stopped + dt : 0;
    if (v.wrecked || v.hp < v.spec.maxHp * 0.4 || this.stopped > 2.5) {
      this.phase = 'caught';
      v.driver = 'none';
      this.story.talk(this.caughtDialog());
      return 'run';
    }
    if (this.chaseLeft <= 0 || !v.active || g.trafficArrived(v)) {
      this.failReason = 'Kontrolor ujel do Frýdku i se zprávou. eRko zavřeli. Prchard se odvolal; kontrola přijede znovu.';
      return 'fail';
    }
    return this.result;
  }

  private caughtDialog(): Dialog {
    const ok = () => {
      this.g.player.money += 1000;
      this.doneText = 'Kontrolor napsal „bez závad“ a odjel k Lojzovi. Prchard: „Tisícovka. Za odvahu.“ +1000 Kč.';
      this.result = 'done';
    };
    return {
      id: 'kontrola-caught',
      start: 'c',
      nodes: {
        c: {
          speaker: 'kontrolor',
          text: 'Dobře! DOBŘE! Napíšu „bez závad“. Jen mě pusťte. K bratranci. Ten mi aspoň nalije.',
          options: [end('Bez závad. Podepsat.', ok), end('A Lojzovi vyřiď, ať si zvykne.', ok), end('Jeď opatrně. Je tu policie.', ok)],
        },
      },
    };
  }

  dialogFor(npc: NpcId, base: string): Dialog | null {
    if (this.phase !== 'prep') return null;
    if (npc === 'lojza' && !this.hasKofola && !this.done.has('kofola')) {
      return {
        id: 'kontrola-lojza',
        start: 'k',
        nodes: {
          k: {
            speaker: 'lojza',
            text: 'Kofolu s sebou? Pro koho? …Pro Plotkovou? To jste na tom v eRku tak zle? To mě těší. Dvacet pět.',
            options: [{ text: `Jednu. (${KOFOLA} Kč)`, cost: KOFOLA, do: () => (this.hasKofola = true) }, end('Radši ne.'), { text: 'Radši pokecáme.', then: base }],
          },
        },
      };
    }
    if (npc === 'plotkova' && this.hasKofola) {
      return {
        id: 'kontrola-plotkova',
        start: 'p',
        nodes: {
          p: {
            speaker: 'plotkova',
            text: 'Kofola? Pro mě? Hik. Teda… ne hik. Ani jednou hik. Jsem střízlivá jak kontrolor. Kdo je kontrolor?',
            options: [
              end('Pij.', () => ((this.hasKofola = false), this.complete('kofola', 'Plotková pije Kofolu. Poprvé od základky.'))),
              end('Hlavně dýchej jinam.', () => ((this.hasKofola = false), this.complete('kofola', 'Plotková pije Kofolu. Poprvé od základky.'))),
              end('Kontrolor je zlo.', () => ((this.hasKofola = false), this.complete('kofola', 'Plotková pije Kofolu. Poprvé od základky.'))),
            ],
          },
        },
      };
    }
    if (npc === 'omyx' && !this.hasBag && !this.done.has('omyx')) {
      return {
        id: 'kontrola-omyx',
        start: 'o',
        nodes: {
          o: {
            speaker: 'omyx',
            text: 'KONTROLA? Moje taška je pod lavicí v eRku! Teda už ne, tady je. ODNES JI ke kontejnerům na sběrnej dvůr. Tam hledaj jen železo.',
            options: [end('Beru.', () => (this.hasBag = true)), end('Co v ní je? …Neříkej.', () => (this.hasBag = true)), { text: 'Radši pokecáme.', then: base }],
          },
        },
      };
    }
    if (npc === 'prchard') {
      return {
        id: 'kontrola-prchard',
        start: 'r',
        nodes: {
          r: {
            speaker: 'prchard',
            text: `Kontrola za ${this.clock(this.left)}. Hotovo ${this.done.size} z pěti. Potřebujem aspoň tři. Jsme připravení?`,
            options: [
              { text: 'Jsme. Ať přijede.', do: () => (this.left = 0) },
              end('Ještě ne.'),
              { text: 'Co mám dělat?', next: 'h' },
            ],
          },
          h: {
            speaker: 'prchard',
            text: 'Traktor pryč od vchodu. Plotkové Kofolu, od Lojzy, jinde ji nemaj. Omyxovu tašku pryč. Moje auto k Dennymu na lak, je hledaný. A Metějka by se hodil na fízly.',
            options: [end('Jasně.'), end('To je hodně.'), end('Proč je tvoje auto hledaný?')],
          },
        },
      };
    }
    return null;
  }

  cleanup(): void {
    this.carLabel?.destroy();
    this.carLabel = null;
    if (this.kontrolor) this.g.townsfolk.remove(this.kontrolor);
    this.kontrolor = null;
    if (this.flee && this.flee.active && this.phase !== 'chase') this.flee.driver = 'none';
  }
}
