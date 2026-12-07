import type { Dialog, DialogOption } from './dialog';

/**
 * Hospůdka u Hráze (ADR-048): konkurence eRka u přehrady. Hospodský Lojza, pár hostů,
 * sklep se sudy. Pivo je tu levnější, protože tu není kulečník. Ani nic jiného.
 */

export const HRAZ_BEER = 40;
export const KOFOLA = 25;

const end = (text: string): DialogOption => ({ text });

/** Běžný rozhovor s Lojzou (bez mise). */
export function lojzaChat(): Dialog {
  return {
    id: 'lojza',
    start: 'l0',
    nodes: {
      l0: {
        speaker: 'lojza',
        text: 'Vítej u Hráze. Pivo za čtyřicet. V eRku je za čtyřicet pět, protože tam maj kulečník. Tágo ti tu nedám, ale ani ho do zad nedostaneš.',
        enter: (c) => c.know('lojza'),
        options: [
          { text: `Pivo. (${HRAZ_BEER} Kč)`, cost: HRAZ_BEER, do: (c) => c.rel('lojza', 2), next: 'l1' },
          { text: 'Co máš proti eRku?', next: 'l2' },
          end('Jen se dívám.'),
        ],
      },
      l1: {
        speaker: 'lojza',
        text: 'Na zdraví. A Prchardovi neříkej, že ti tu chutnalo. Zdraží ti to.',
        options: [end('Neřeknu.'), end('Už to ví. Prchard ví všechno.'), end('Chutnalo jako v eRku.')],
      },
      l2: {
        speaker: 'lojza',
        text: 'Já? Nic. Jen že festival měl bejt tady. U vody. Prchard to ukecal. Jednou se to otočí, uvidíš.',
        options: [end('To zní jako vyhrožování.'), end('Držím palce. Potichu.'), end('Já jsem z eRka.')],
      },
    },
  };
}

/** Lakatoš, když ho hráč najde a nemá misi. */
export function lakatosChat(): Dialog {
  return {
    id: 'lakatos',
    start: 'k0',
    nodes: {
      k0: {
        speaker: 'lakatos',
        text: 'Lakatoš. Hasič. Na volnu. Na dlouhým volnu. Hadice jsem nechal v eRku, kdyby se ptali.',
        enter: (c) => c.know('lakatos'),
        options: [end('Ptaj se.'), end('Nikdo se neptá.'), end('Na zdraví.')],
      },
    },
  };
}

/** Hosté Hospůdky (bez jména, bublina na E). */
export const HRAZ_GUESTS = [
  'Do eRka nechodím. Tam je kulečník a Metějka. Obojí bolí.',
  'Tady je klid. Jen ryby a Lojza. Ryby mluví víc.',
  'Prý se tu bude dělat festival. Prý. Lojza to říká každej rok.',
  'Jsi z eRka? Poznám to. Smrdíš kulečníkem.',
];

/** Hasič Pepa před zbrojnicí (bez mise). */
export function pepaChat(): Dialog {
  return {
    id: 'pepa',
    start: 'p0',
    nodes: {
      p0: {
        speaker: 'pepa',
        text: 'Pepa, velitel. Hasiči Morávka. Hasíme, cvičíme, pijeme. Přesně v tomhle pořadí. Většinou.',
        enter: (c) => c.know('pepa'),
        options: [end('Co Lakatoš?'), end('Kdy je bál?'), end('Tak hasit.')],
      },
    },
  };
}
