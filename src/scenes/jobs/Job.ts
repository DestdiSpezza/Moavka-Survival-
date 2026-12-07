import type { Point } from '../../systems/combat';
import type { Dialog } from '../../story/dialog';
import type { JobId } from '../../story/jobs';
import type { NpcId } from '../../story/npcs';
import type { GameScene } from '../GameScene';
import type { Story } from '../Story';

export type JobResult = 'run' | 'done' | 'fail';

/**
 * Běžící mise od štamgasta (ADR-020). Story ji spustí po rozhovoru, každý snímek
 * zavolá update a podle výsledku ji splní, nebo zruší s důvodem.
 */
export abstract class Job {
  /** Proč to nevyšlo (ukáže se hráči). */
  failReason = '';
  /** Co se ukáže po splnění (SMS, hláška). */
  doneText = '';

  constructor(protected g: GameScene, protected story: Story) {}

  abstract readonly id: JobId;
  abstract objective(): string;
  /** Kam ukazuje šipka a značka (nebo nikam). */
  target(): Point | null {
    return null;
  }
  /** `resume` = mise pokračuje po načtení hry. */
  start(_resume = false): void {}
  abstract update(dt: number): JobResult;
  /** E u něčeho, co patří k misi (ženská hledající Kibiho). Vrátí true, když to zpracovala. */
  interact(): boolean {
    return false;
  }
  /** Rozhovor s postavou, který mise přebírá (předání věci, soupeř o Karla); null = běžný. */
  dialogFor(_npc: NpcId, _base: string): Dialog | null {
    return null;
  }

  /** Mise si u Vysokého Dennyho řeší garáž sama (Prchardovo auto na lak). */
  blocksGarage(): boolean {
    return false;
  }

  // ---------- Hospůdka u Hráze (ADR-048) ----------

  /** Které postavy mise posadí do Hospůdky (Lakatoš). */
  hrazNpcs(): NpcId[] {
    return [];
  }
  /** Je sklep otevřený (mise Pivo od konkurence)? */
  cellarOpen(): boolean {
    return false;
  }
  /** Hráč vešel do Hospůdky (v noci zadem). */
  hrazEnter(_night: boolean): void {}
  /** Snímek uvnitř Hospůdky: text vpravo nahoře (hluk, čas) a jestli hráče vyhodí ven. */
  hrazTick(_dt: number, _speed: number, _inCellar: boolean): { status: string; kick: boolean } {
    return { status: '', kick: false };
  }
  /** E u sudů ve sklepě. */
  takeBarrel(): void {}
  /** Hráč vyšel z Hospůdky ven. */
  hrazExit(): void {}

  /** Krátká animace: hráč stojí, kroky jdou po sobě (čekání v ms, co se stane), pak `then`. */
  protected cutscene(steps: Array<[number, () => void]>, then: () => void): void {
    this.story.cutscene = true;
    let at = 0;
    for (const [ms, fn] of steps) this.g.time.delayedCall((at += ms), fn);
    this.g.time.delayedCall(at + 400, () => {
      this.story.cutscene = false;
      then();
    });
  }

  cleanup(): void {}
}
