import type { NpcId } from './npcs';

/**
 * Mise od štamgastů v eRku (Akt 1, ADR-020). Dává je postava v rozhovoru,
 * hráč má najednou jen jednu. Některé čekají na jiné (traktor až po Zjebalovi).
 */

export type JobId =
  | 'omyx-caj' | 'zjebal-domu' | 'denny-auto' | 'sochar-leseni' | 'metejka-kulecnik' | 'vesta-jerab' | 'kibi-schovej' | 'plotkova-flasky'
  | 'prcka-nafta' | 'awe-karel' | 'natala-pohreb' | 'minivesta-babeta'
  | 'pepa-lakatos' | 'vesta-obchod' | 'prchard-pivo' | 'prchard-kontrola';

export interface JobDef {
  id: JobId;
  giver: NpcId;
  title: string;
  /** Musí být hotové dřív. */
  requires: JobId[];
  /** Odměna při splnění (peníze z mise si hráč drží zvlášť: čaj, výkup auta). */
  reward: { money: number; rel: number };
  /** Mise od Omladiny (ADR-037): nepočítá se do konce Aktu 1, hýbe respektem skupin. */
  omladina?: boolean;
  /** Vedlejší mise (Hasiči): nepočítá se do konce Aktu 1. */
  side?: boolean;
  /** Finále aktu: jde vzít až po všech ostatních misích v eRku a uzavře akt. */
  finale?: boolean;
}

export const JOBS: JobDef[] = [
  { id: 'omyx-caj', giver: 'omyx', title: 'Beskydský čaj', requires: [], reward: { money: 0, rel: 15 } },
  { id: 'zjebal-domu', giver: 'zjebal', title: 'Zjebal domů', requires: [], reward: { money: 0, rel: 10 } },
  { id: 'denny-auto', giver: 'dennyVysoky', title: 'Auto pro Dennyho', requires: [], reward: { money: 600, rel: 15 } },
  { id: 'sochar-leseni', giver: 'dennySochar', title: 'Lešení', requires: ['zjebal-domu'], reward: { money: 250, rel: 20 } },
  // Fáze P3 (zadání ze 26. 11. 2026).
  { id: 'metejka-kulecnik', giver: 'metejka', title: 'Kulečník', requires: [], reward: { money: 250, rel: 15 } },
  { id: 'vesta-jerab', giver: 'vesta', title: 'Jeřáb pro Vestu', requires: [], reward: { money: 700, rel: 15 } },
  { id: 'kibi-schovej', giver: 'kibi', title: 'Schovej Kibiho', requires: [], reward: { money: 300, rel: 20 } },
  { id: 'plotkova-flasky', giver: 'plotkova', title: 'Flašky pro Omladinu', requires: [], reward: { money: 400, rel: 15 } },
  // Omladina (zadání ze 28. 11. 2026, ADR-037). Raškovice otevírá Vesta s jeřábem.
  { id: 'prcka-nafta', giver: 'prcka', title: 'Nafta pro Přčku', requires: ['vesta-jerab'], reward: { money: 550, rel: 15 }, omladina: true },
  { id: 'awe-karel', giver: 'awe', title: 'Kde je Karel', requires: [], reward: { money: 500, rel: 20 }, omladina: true },
  { id: 'natala-pohreb', giver: 'natala', title: 'Pohřeb v lese', requires: ['denny-auto'], reward: { money: 800, rel: 20 }, omladina: true },
  { id: 'minivesta-babeta', giver: 'miniVesta', title: 'Babeta', requires: ['vesta-jerab'], reward: { money: 450, rel: 15 }, omladina: true },
  // Komplikované mise (zadání ze 7. 12. 2026, ADR-048): víc fází, zvrat, volba s následky.
  { id: 'pepa-lakatos', giver: 'pepa', title: 'Najdi Lakatoše', requires: [], reward: { money: 0, rel: 15 }, side: true },
  { id: 'vesta-obchod', giver: 'vesta', title: 'Obchod do eRka', requires: ['vesta-jerab'], reward: { money: 700, rel: 15 } },
  { id: 'prchard-pivo', giver: 'prchard', title: 'Pivo od konkurence', requires: [], reward: { money: 600, rel: 20 } },
];

/** Finále Aktu 1 (ADR-048): Prchard, až budou hotové všechny ostatní mise v eRku. */
JOBS.push({
  id: 'prchard-kontrola',
  giver: 'prchard',
  title: 'Zavřou eRko',
  requires: JOBS.filter((j) => !j.omladina && !j.side).map((j) => j.id),
  reward: { money: 0, rel: 25 },
  finale: true,
});

// ---------- Awe: Karel ----------

/** Kde může Karel ležet (jména budov a míst v Morávce). */
export const KAREL_SPOTS = ['Hřiště', 'Pila', 'Hasiči', 'Chata', 'Přehrada'] as const;
export type KarelSpot = (typeof KAREL_SPOTS)[number];

/** Kdo ze štamgastů chce Karla taky (Denny sochař ne, ten má umění). */
export const KAREL_RIVALS: NpcId[] = ['vesta', 'omyx', 'metejka', 'zjebal', 'kibi'];

export interface KarelPlan {
  /** Jedinečný kód mise téhle hry (ukáže se v HUD). */
  code: string;
  spot: KarelSpot;
  rival: NpcId;
}

/**
 * Z náhodného semínka nové hry: kód mise, skrýš a soupeř. Stejné semínko = stejná hra,
 * takže se to po načtení nezmění.
 */
export function karelPlan(seed: number): KarelPlan {
  const s = Math.abs(Math.floor(seed)) || 1;
  const code = `KAREL-${s.toString(36).toUpperCase().padStart(6, '0').slice(-6)}`;
  return { code, spot: KAREL_SPOTS[s % KAREL_SPOTS.length], rival: KAREL_RIVALS[Math.floor(s / 7) % KAREL_RIVALS.length] };
}

/** Kolik dá soupeř za Karla (víc než Awe, ať je to dilema). */
export const KAREL_RIVAL_PRICE = 800;

// ---------- Metějka: kulečník ----------

export type PoolMove = 'strcit' | 'rada' | 'koule';

/**
 * Jedno kolo kulečníku: hráč Metějkovi tajně „pomáhá“. Rada je bezpečná, ale nejistá;
 * posunutá koule skoro jistá, ale Hasič si toho může všimnout; strčit do tága je něco mezi.
 */
export function poolRound(move: PoolMove, roll: number, catchRoll: number): { won: boolean; caught: boolean } {
  const odds: Record<PoolMove, { win: number; caught: number }> = {
    rada: { win: 0.55, caught: 0 },
    strcit: { win: 0.7, caught: 0.2 },
    koule: { win: 0.9, caught: 0.35 },
  };
  const o = odds[move];
  const caught = catchRoll < o.caught;
  return { won: !caught && roll < o.win, caught };
}

// ---------- Plotková: flašky ----------

export const BOTTLES = { start: 6, stops: 4, time: 110, drinkEvery: 18, drinkPenalty: 8 };

/** Stihne se to ještě? (flašek musí být aspoň tolik, kolik zbývá zastávek) */
export function bottlesEnough(bottles: number, stopsLeft: number): boolean {
  return bottles >= stopsLeft;
}

export function jobOf(id: string): JobDef | null {
  return JOBS.find((j) => j.id === id) ?? null;
}

/**
 * Mise, o které postava zrovna mluví: rozdělaná, jinak první, kterou jde vzít,
 * jinak první, která na něco čeká, jinak poslední hotová (Vesta a Prchard mají víc misí).
 */
export function jobBy(npc: NpcId, active = '', flags: readonly string[] = []): JobDef | null {
  const mine = JOBS.filter((j) => j.giver === npc);
  if (!mine.length) return null;
  const st = (j: JobDef) => jobStatus(j.id, active, flags);
  return mine.find((j) => st(j) === 'active') ?? mine.find((j) => st(j) === 'open') ?? mine.find((j) => st(j) === 'busy') ?? mine.find((j) => st(j) !== 'done') ?? mine[mine.length - 1];
}

export const doneFlag = (id: JobId) => `job:${id}`;

export type JobStatus = 'locked' | 'open' | 'active' | 'busy' | 'done';

/**
 * Stav mise pro hráče: hotová, právě běží, hráč má jinou (busy),
 * čeká na jinou misi (locked), nebo jde vzít (open).
 */
export function jobStatus(id: JobId, active: string, flags: readonly string[]): JobStatus {
  if (flags.includes(doneFlag(id))) return 'done';
  if (active === id) return 'active';
  const def = jobOf(id)!;
  if (def.requires.some((r) => !flags.includes(doneFlag(r)))) return 'locked';
  return active ? 'busy' : 'open';
}

/** Všechny mise v eRku hotové? (Omladina, Hasiči a finále se nepočítají; finále se pak odemkne.) */
export function allJobsDone(flags: readonly string[]): boolean {
  return JOBS.every((j) => j.omladina || j.side || j.finale || flags.includes(doneFlag(j.id)));
}

// ---------- Zjebal: časový limit ----------

/** Jakou část nejvyšší rychlosti auto udrží v průměru (rozjezdy, zatáčky, křižovatky). */
export const CRUISE = 0.62;
/** Rezerva na chyby hráče (+10 %, zadání). */
export const SLACK = 1.1;

/**
 * Čas na odvoz: délka trasy po silnici děleno průměrnou rychlostí auta, plus 10 %.
 * Nejméně 12 s, ať je co dělat i na krátké trase.
 */
export function rideTimeLimit(routePx: number, maxSpeed: number): number {
  const ideal = routePx / (maxSpeed * CRUISE);
  return Math.max(12, Math.ceil(ideal * SLACK));
}

/** Co řekne Ajina o čase, podle hodin ve hře (den má 12 minut, misi jde vzít kdykoli). */
export function ajinaClock(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  if (h >= 22 || h < 5) return 'Je po desáté. Dávno po desáté.';
  if (h >= 18) return 'Je skoro deset večer.';
  if (h >= 12) return 'Je odpoledne a on už je takhle.';
  return 'Je ráno a on už je takhle.';
}

/** Jak Zjebal začne prosbu o odvoz, podle hodin. */
export function zjebalClock(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  if (h >= 22 || h < 5) return 'Hele… kolik je? PO DESÁTÝ?! Ajina mě zabije. Už mě zabíjí. Na dálku.';
  if (h >= 16) return 'Hele… kolik je? Ajina mě zabije. V deset mám bejt doma a jsem tady od čtyř.';
  return 'Hele… Ajina mě zabije. Řekl jsem, že jdu jen pro rohlíky. Před třema hodinama.';
}

/** Traktor s vlečkou u eRka je zamčený, dokud hráč neodveze Zjebala (od něj jsou klíčky, ADR-044). */
export function pubTractorLocked(flags: readonly string[]): boolean {
  return !flags.includes(doneFlag('zjebal-domu'));
}

/** Pro Zjebala se nehodí kolo ani skútr (devadesát kilo a osm piv). */
export function carriesPassenger(kind: string): boolean {
  return kind !== 'kolo' && kind !== 'skutr';
}

// ---------- Denny: auto do dílny ----------

/** „Nenabourané“: aspoň 90 % zdraví auta. */
export const DENNY_MIN_HP = 0.9;

export function dennyAccepts(hpFraction: number, wanted: number, kind: string): 'ok' | 'damaged' | 'wanted' | 'police' {
  if (kind === 'policie' || kind === 'zasahovka') return 'police';
  if (wanted > 0) return 'wanted';
  if (hpFraction < DENNY_MIN_HP) return 'damaged';
  return 'ok';
}

// ---------- Náklad (Obchod do eRka, Pivo od konkurence, ADR-048) ----------

/**
 * Kolik procent nákladu se ztratí za snímek: nárazy (úbytek zdraví auta) a prudké zatáčky
 * ve vysoké rychlosti (boční zrychlení = úhlová rychlost × rychlost). Sudy se kutálejí víc než regál.
 */
export const CARGO = { hitFactor: 1.6, turnLimit: 150, turnFactor: 0.09 };

export function cargoLoss(hpDrop: number, maxHp: number, turnRate: number, speed: number, dt: number, rolls: boolean): number {
  const hit = hpDrop > 0 ? (hpDrop / maxHp) * 100 * CARGO.hitFactor : 0;
  const lateral = Math.abs(turnRate * speed);
  const limit = rolls ? CARGO.turnLimit * 0.8 : CARGO.turnLimit;
  const turn = lateral > limit ? (lateral - limit) * CARGO.turnFactor * (rolls ? 1.5 : 1) * dt : 0;
  return hit + turn;
}

/** Čím jde vozit regál nebo sudy (osobák je malý, kolo a skútr jsou vtip). */
export function carriesCargo(kind: string): boolean {
  return kind === 'dodavka' || kind === 'terenak' || kind === 'traktor' || kind === 'jerab';
}

/** Obchod do eRka: pod tolik procent zboží mise padá. */
export const SHOP_MIN = 60;

// ---------- Pivo od konkurence ----------

/** Sudy ve sklepě Hospůdky; dovézt se jich musí aspoň tři. */
export const BARRELS = { stock: 5, need: 3, buyPrice: 800, haggledPrice: 500 };

/** Kolik sudů zbývá při daném stavu nákladu (každý ztracený kus je jeden sud, co vypadl). */
export function barrelsLeft(loaded: number, cargoPct: number): number {
  return Math.max(0, Math.min(loaded, Math.ceil((loaded * cargoPct) / 100 - 1e-9)));
}

/**
 * Hluk ve sklepě v noci (Lojza spí nad hospodou): sprint a kutálení sudu hlučí, ticho se
 * vrací pomalu. Na 100 se Lojza probudí.
 */
export const NOISE = { barrel: 30, sprint: 50, walk: 4, decay: 9, wake: 100 };

export function noiseStep(noise: number, dt: number, speed: number): number {
  const add = speed > 95 ? NOISE.sprint : speed > 10 ? NOISE.walk : 0;
  return Math.max(0, noise + (add - NOISE.decay) * dt);
}

/** Spí Lojza? (od jedenácti večer do pěti ráno; Hospůdka je pak zavřená) */
export function lojzaAsleep(minute: number): boolean {
  const h = Math.floor(minute / 60) % 24;
  return h >= 23 || h < 5;
}

// ---------- Najdi Lakatoše ----------

export const LAKATOS = { debt: 1200, clues: ['prchard', 'kobyla', 'avie'] as const, lostAfter: 14 };
export type LakatosClue = (typeof LAKATOS.clues)[number];

// ---------- Zavřou eRko (finále Aktu 1) ----------

export type PrepTask = 'traktor' | 'kofola' | 'omyx' | 'auto' | 'metejka';
export const PREP_TASKS: PrepTask[] = ['traktor', 'kofola', 'omyx', 'auto', 'metejka'];
/** Čas na přípravu (s) a kolik bodů musí kontrola dát, aby eRko prošlo. */
export const INSPECTION = { prepTime: 330, pass: 3, bluff: 0.4, bribe: 1000 };

/** Výsledek jedné otázky kontroly: připravené = bod, blaf = bod jen se štěstím. */
export function inspectionPoint(prepared: boolean, bluffRoll: number): number {
  if (prepared) return 1;
  return bluffRoll < INSPECTION.bluff ? 1 : 0;
}
