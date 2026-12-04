import { OMLADINA_CHATTER } from '../story/omladina';
import type { GroupId } from '../systems/respect';

/**
 * Kecy členů skupin mezi sebou (bubliny nad hlavou). První řádek řekne jeden,
 * druhý mu odpoví. Omladina (plnoletá, ADR-018) mluví zkratkami generace Z,
 * Štamgasti hospodsky, Hasiči o bálu, výjezdech a pivu ve zbrojnici.
 */
export const CHATTER: Record<GroupId, { lines: string[]; replies: string[] }> = {
  omladina: {
    lines: [
      'Bruh, ten Omyx je fakt sus.',
      'No cap, Štamgasti jsou totální NPC. Respawnujou se u pípy.',
      'Yk yk, dneska chillujem na hřišti. Jako vždycky.',
      'Fr fr, ta hospoda je mid.',
      'Lowkey bych dal kebab. Highkey dva.',
      'It\'s giving Ohio, brácho.',
      'Hasiči maj nula aury, ngl. Jen hadici.',
      'Brigáda na pile? Hard pass, fr.',
      'Bro má rizz jak hasičská stříkačka.',
      'Touch grass? Tady je jen beton a kůrovec.',
      'L na brigádě, W na hřišti.',
      'Sigma grindset: spát do jedenácti.',
      'Kdo mi dal fanum tax na svačinu?',
      'To je cringe jak učitel na TikToku.',
      'Ten fízl je chopped, yk.',
      'Brainrot level: Lysá hora.',
      'Six seven! Six seveeen!',
      'Skibidi tady, skibidi tam.',
      'Main character energy, bruh.',
      'Ratio + nikdo se neptal.',
    ],
    replies: ['Bruh.', 'Real.', 'Fr fr.', 'Huh?', 'No cap.', 'W.', 'Based.', 'Yk yk.', 'Sus.', 'L.', 'Slay.', 'Ngl jo.', 'Ok boomer.', 'Bet.'],
  },
  stamgasti: {
    lines: [
      'Kolik panáků se vejde do piva? Do mýho všechny.',
      'Já měl jen pět. Desítek. Zatím.',
      'Kde je Metějka? Dluží mi rundu od Vánoc.',
      'Kdy se zas Omyx pomlátí? Sázím na sobotu.',
      'Pivo je tekutej chleba. Já dneska snědl celou pekárnu.',
      'Doktor mi zakázal pít samotnýmu, tak jsem tady.',
      'Ještě jedno, ať to není liché.',
      'Kdo vypil víc? Ten, kdo neplatí.',
      'Metějka včera usnul u pípy. Teklo mu to do ucha. Nestěžoval si.',
      'Žena si myslí, že jsem v práci. Já tady pracuju.',
      'Prchard ředí. Ale s láskou.',
      'Kolik jsme jich měli? Já počítám jen do deseti.',
      'Omyx tu včera prodával čaj. Prej čaj.',
      'Ať nám to dlouho vydrží. Teda játra.',
      'Panák na zdraví, pivo na žízeň, rum na kuráž.',
      'Kdo z nás řídí? Nikdo? Tak to je jasný.',
    ],
    replies: ['Na zdraví!', 'Ty vole, to jo.', 'Hospodskej, ještě dvě!', 'Já nic, já jen piju.', 'Pravda pravdoucí.', 'Hik.', 'Platíš ty.', 'Metějka to ví.'],
  },
  hasici: {
    lines: [
      'Kdy je bál? Uniformu mám vyžehlenou od minula. Teda od předminula.',
      'Požární útok za devatenáct vteřin. Zapíjeli jsme to tři dny.',
      'Kdo nechal hadici v eRku? Zase Lakatoš, že jo.',
      'Hoří? Ne, to Franta griluje.',
      'Raškovští hasiči? Ti by neuhasili ani svíčku na dortu.',
      'Proč máme v cisterně pivo? Na výcvik. Teda na po výcviku.',
      'Zbrojnice je nejlepší hospoda bez licence.',
      'Omladina zase odpálila popelnici. Výjezd za čtyři minuty, rekord.',
      'Sekera je na dveře. Na lidi až v neděli.',
      'Starosta chce novou stříkačku. My chceme novou pípu.',
      'Výjezd k Metějkovi. Zas zamknul klíče v autě. I s pivem.',
      'Hasič nikdy nespí. Jen zavře oči na lavičce před zbrojnicí. Na tři hodiny.',
      'Kočka na stromě? Ta tam bude v pondělí taky.',
      'Hasičský bál bez rvačky je jen ples.',
    ],
    replies: ['Zásah!', 'Stříkej!', 'To se zapije.', 'Lakatoš ví.', 'Na bál!', 'Voda je na hašení.', 'Sbor drží.', 'Kde je sekera?'],
  },
};

// Kecy o Omladině s misemi (ADR-037).
for (const g of ['omladina', 'stamgasti', 'hasici'] as const) CHATTER[g].lines.push(...OMLADINA_CHATTER[g]);

/** Dealer Omyx u řeky. */
export const OMYX = {
  name: 'Omyx',
  pitch: [
    'Psst. Zelený? Domácí, z Beskyd.',
    'Omyx. Nejlepší tráva od Lysé hory po Frýdlant.',
    'Hasiči to berou taky. Prej na výcvik.',
    'Neboj, fízlové sem nechoděj. Je tu moc komárů.',
    'Štamgasti mi nevěří. Ať si pijou.',
    'Omladina tomu říká vibe. Já tomu říkám kšeft.',
  ],
  menuTitle: 'Omyx: tráva',
  menuHint: '„Prvních pět vteřin zdarma. Zbytek ne.“',
  buy: 'Tráva (150 Kč, minuta klidu)',
  bought: 'Omyx: „Užívej. A neříkej hasičům, kde jsem.“',
  dead: 'Omyx je mrtvej. Tráva došla.',
  stonedEnd: 'Dojezd. Máš hlad jak štamgast v neděli.',
  stonedLines: [
    'Tyjo… ty stromy dýchají.',
    'Proč je ta silnice tak dlouhá?',
    'Mám hlad jak štamgast v neděli.',
    'Jsem jedno s Beskydama.',
    'Ten divočák na mě mrknul.',
    'Kdo vymyslel chodníky? Génius.',
    'Hele… hvězdy. Jo ne, to jsou fízlové.',
  ],
};
