import { describe, expect, it } from 'vitest';
import { ajinaClock, allJobsDone, pubTractorLocked, zjebalClock, bottlesEnough, carriesPassenger, poolRound, dennyAccepts, doneFlag, jobBy, JOBS, jobStatus, karelPlan, KAREL_RIVALS, KAREL_SPOTS, rideTimeLimit, cargoLoss, carriesCargo, barrelsLeft, noiseStep, NOISE, lojzaAsleep, inspectionPoint, INSPECTION } from './jobs';

describe('mise v eRku', () => {
  it('mise od štamgastů, Omladiny, Hasičů a finále; Vesta a Prchard maj dvě', () => {
    expect(JOBS.map((j) => j.giver)).toEqual(['omyx', 'zjebal', 'dennyVysoky', 'dennySochar', 'metejka', 'vesta', 'kibi', 'plotkova', 'prcka', 'awe', 'natala', 'miniVesta', 'pepa', 'vesta', 'prchard', 'prchard']);
    expect(jobBy('omyx')?.id).toBe('omyx-caj');
    expect(jobBy('kibi')?.id).toBe('kibi-schovej');
    expect(jobBy('ajina')).toBeNull();
    // Vesta: nejdřív jeřáb, obchod až po něm.
    expect(jobBy('vesta')?.id).toBe('vesta-jerab');
    expect(jobBy('vesta', '', [doneFlag('vesta-jerab')])?.id).toBe('vesta-obchod');
    expect(jobBy('vesta', 'vesta-obchod', [doneFlag('vesta-jerab')])?.id).toBe('vesta-obchod');
    // Prchard: pivo hned, finále až po všem ostatním v eRku.
    expect(jobBy('prchard')?.id).toBe('prchard-pivo');
    const others = JOBS.filter((j) => !j.omladina && !j.side && !j.finale).map((j) => doneFlag(j.id));
    expect(jobStatus('prchard-kontrola', '', others.slice(1))).toBe('locked');
    expect(jobStatus('prchard-kontrola', '', others)).toBe('open');
    expect(jobBy('prchard', '', others)?.id).toBe('prchard-kontrola');
    expect(jobBy('prchard', '', [...others, doneFlag('prchard-kontrola')])?.id).toBe('prchard-kontrola');
  });

  it('kulečník: rada je bezpečná, posunutá koule riskantní; flašky musí stačit na zastávky', () => {
    expect(poolRound('rada', 0.5, 0)).toEqual({ won: true, caught: false });
    expect(poolRound('rada', 0.6, 0)).toEqual({ won: false, caught: false });
    expect(poolRound('koule', 0.1, 0.3)).toEqual({ won: false, caught: true });
    expect(poolRound('koule', 0.85, 0.5)).toEqual({ won: true, caught: false });
    expect(bottlesEnough(3, 3)).toBe(true);
    expect(bottlesEnough(2, 3)).toBe(false);
  });

  it('lešení až po Zjebalovi, najednou jen jedna mise', () => {
    expect(jobStatus('sochar-leseni', '', [])).toBe('locked');
    expect(jobStatus('sochar-leseni', '', [doneFlag('zjebal-domu')])).toBe('open');
    expect(jobStatus('omyx-caj', 'denny-auto', [])).toBe('busy');
    expect(jobStatus('denny-auto', 'denny-auto', [])).toBe('active');
    expect(jobStatus('omyx-caj', '', [doneFlag('omyx-caj')])).toBe('done');
  });

  it('všechny hotové', () => {
    expect(allJobsDone(JOBS.slice(1).map((j) => doneFlag(j.id)))).toBe(false);
    expect(allJobsDone(JOBS.map((j) => doneFlag(j.id)))).toBe(true);
    // Omladina se do konce Aktu 1 nepočítá.
    expect(allJobsDone(JOBS.filter((j) => !j.omladina).map((j) => doneFlag(j.id)))).toBe(true);
    // Hasiči (Lakatoš) a finále taky ne.
    expect(allJobsDone(JOBS.filter((j) => !j.omladina && !j.side && !j.finale).map((j) => doneFlag(j.id)))).toBe(true);
  });

  it('Omladina: Raškovice až po jeřábu, pohřeb až po Dennyho autu', () => {
    expect(jobStatus('prcka-nafta', '', [])).toBe('locked');
    expect(jobStatus('minivesta-babeta', '', [doneFlag('vesta-jerab')])).toBe('open');
    expect(jobStatus('natala-pohreb', '', [])).toBe('locked');
    expect(jobStatus('natala-pohreb', '', [doneFlag('denny-auto')])).toBe('open');
    expect(jobStatus('awe-karel', '', [])).toBe('open');
  });

  it('Karel: stejné semínko = stejný plán, různá semínka = různé kódy', () => {
    expect(karelPlan(123456)).toEqual(karelPlan(123456));
    expect(karelPlan(123456).code).not.toBe(karelPlan(654321).code);
    for (const seed of [1, 7, 99, 2 ** 31 - 1]) {
      const p = karelPlan(seed);
      expect(p.code).toMatch(/^KAREL-[0-9A-Z]{6}$/);
      expect(KAREL_SPOTS).toContain(p.spot);
      expect(KAREL_RIVALS).toContain(p.rival);
    }
  });

  it('Zjebal: čas na trasu +10 %, pomalejší auto má víc času', () => {
    const car = rideTimeLimit(1800, 190);
    const tractor = rideTimeLimit(1800, 75);
    expect(car).toBe(Math.ceil((1800 / (190 * 0.62)) * 1.1));
    expect(tractor).toBeGreaterThan(car);
    expect(rideTimeLimit(100, 190)).toBe(12);
    expect(carriesPassenger('osobak')).toBe(true);
    expect(carriesPassenger('skutr')).toBe(false);
    expect(carriesPassenger('kolo')).toBe(false);
  });

  it('Denny bere jen celé auto bez hvězd a ne policejní', () => {
    expect(dennyAccepts(1, 0, 'osobak')).toBe('ok');
    expect(dennyAccepts(0.89, 0, 'osobak')).toBe('damaged');
    expect(dennyAccepts(1, 1, 'osobak')).toBe('wanted');
    expect(dennyAccepts(1, 0, 'policie')).toBe('police');
  });

  it('Ajina a Zjebal mluví o čase podle hodin ve hře', () => {
    expect(ajinaClock(21 * 60)).toBe('Je skoro deset večer.');
    expect(ajinaClock(23 * 60)).toContain('po desáté');
    expect(ajinaClock(2 * 60)).toContain('po desáté');
    expect(ajinaClock(9 * 60)).toContain('ráno');
    expect(ajinaClock(14 * 60)).toContain('odpoledne');
    expect(zjebalClock(16 * 60)).toContain('od čtyř');
    expect(zjebalClock(10 * 60)).not.toContain('od čtyř');
    expect(zjebalClock(23 * 60)).toContain('DESÁTÝ');
  });

  it('traktor u eRka je zamčený, dokud hráč neodveze Zjebala', () => {
    expect(pubTractorLocked([])).toBe(true);
    expect(pubTractorLocked([doneFlag('omyx-caj')])).toBe(true);
    expect(pubTractorLocked([doneFlag('zjebal-domu')])).toBe(false);
  });
});

describe('komplikované mise (ADR-048)', () => {
  it('náklad: nárazy a prudké zatáčky berou procenta, sudy víc než regál', () => {
    expect(cargoLoss(0, 150, 0, 150, 0.016, false)).toBe(0);
    expect(cargoLoss(15, 150, 0, 0, 0.016, false)).toBeCloseTo(16);
    // Mírná zatáčka nic, ostrá ve vysoké rychlosti ano.
    expect(cargoLoss(0, 150, 0.5, 150, 0.1, false)).toBe(0);
    const regal = cargoLoss(0, 150, 2, 150, 0.1, false);
    const sudy = cargoLoss(0, 150, 2, 150, 0.1, true);
    expect(regal).toBeGreaterThan(0);
    expect(sudy).toBeGreaterThan(regal);
    expect(carriesCargo('dodavka')).toBe(true);
    expect(carriesCargo('osobak')).toBe(false);
  });

  it('sudy: kolik zbývá podle stavu nákladu', () => {
    expect(barrelsLeft(5, 100)).toBe(5);
    expect(barrelsLeft(5, 81)).toBe(5);
    expect(barrelsLeft(5, 80)).toBe(4);
    expect(barrelsLeft(5, 59)).toBe(3);
    expect(barrelsLeft(4, 0)).toBe(0);
  });

  it('hluk ve sklepě: sprint budí, chůze s pauzami ne', () => {
    let n = 0;
    for (let i = 0; i < 60; i++) n = noiseStep(n, 0.05, 70);
    expect(n).toBe(0);
    n = 0;
    for (let i = 0; i < 60; i++) n = noiseStep(n, 0.05, 120);
    expect(n).toBeGreaterThan(NOISE.wake);
    // Tři sudy hned po sobě vzbudí Lojzu, s pauzou pět sekund ne.
    expect(3 * NOISE.barrel + 20).toBeGreaterThanOrEqual(NOISE.wake);
    expect(Math.max(0, NOISE.barrel - 5 * NOISE.decay) + NOISE.barrel).toBeLessThan(NOISE.wake);
    expect(lojzaAsleep(23 * 60 + 30)).toBe(true);
    expect(lojzaAsleep(14 * 60)).toBe(false);
  });

  it('kontrola: připravená věc je jistý bod, blaf jen se štěstím', () => {
    expect(inspectionPoint(true, 0.99)).toBe(1);
    expect(inspectionPoint(false, 0.1)).toBe(1);
    expect(inspectionPoint(false, 0.9)).toBe(0);
    expect(INSPECTION.pass).toBeLessThanOrEqual(5);
  });
});
