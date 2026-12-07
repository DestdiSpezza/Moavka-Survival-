import type { Dialog, DialogOption } from '../../story/dialog';
import { jobOf, zjebalClock, type JobId } from '../../story/jobs';
import type { Story } from '../Story';

/**
 * Nabídky misí od štamgastů (ADR-020). Každý uzel má tři volby; „Radši pokecáme“
 * vede na běžný dialog postavy (`base`). Texty: černý humor, Morávka, oba tvary hráče.
 */

const end = (text: string): DialogOption => ({ text });

export const TEA_PRICE = 450;

export function jobOfferDialog(story: Story, id: JobId, base: string): Dialog {
  const chat: DialogOption = { text: 'Radši pokecáme.', then: base };
  switch (id) {
    case 'omyx-caj': {
      const take = (text: string): DialogOption => ({ text: `${text} (${TEA_PRICE} Kč)`, cost: TEA_PRICE, do: () => story.startJob('omyx-caj'), next: 'ok' });
      return {
        id: 'job-omyx',
        start: 'o0',
        nodes: {
          o0: {
            speaker: 'omyx',
            text: 'Hele, {jmeno}. MÁM PRO TEBE KŠEFT! Beskydskej čaj, se slevou. Tři gramy za čtyři stovky padesát, normálně je to dvě stovky gram. Prodáš to Omladině za plnou a rozdíl je tvůj. JEDNODUCHÝ jak Metějka.',
            enter: (c) => c.know('omyx'),
            options: [take('Beru.'), { text: 'Proč to neprodáš sám?', next: 'o1' }, chat],
          },
          o1: {
            speaker: 'omyx',
            text: 'Omladina mi nevěří. Prej jsem boomer. JÁ! Je mi třicet osm. A všichni maj občanku, žádný děcka, to si hlídám. Jsem dealer, NE ZRŮDA.',
            options: [take('Tak jo, beru.'), { text: 'Jak se jim to prodává?', next: 'o2' }, end('Teď ne.')],
          },
          o2: {
            speaker: 'omyx',
            text: 'Vem čaj do ruky (šestka nebo Q) a nabídni ho, jako bys někoho praštil{|a}. Jen NEPRAŠTÍŠ. Nejdřív nechtěj, pak možná, pak handluj. Každej má slabinu: lajky, původ, strach, že to dojde. Pod dvě stovky NE, to bych brečel.',
            options: [take('Beru.'), end('Ještě si to rozmyslím.'), chat],
          },
          ok: {
            speaker: 'omyx',
            text: 'Tady, tři gramy. Omladina se drží u hřiště za školou. A kdyby se ptali fízlové, je to HEŘMÁNEK.',
            options: [end('Heřmánek. Jasně.'), end('Za školou. Jasně.'), end('Kdo je Heřmánek?')],
          },
        },
      };
    }
    case 'zjebal-domu': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('zjebal-domu'), next: 'ok' });
      return {
        id: 'job-zjebal',
        start: 'z0',
        nodes: {
          z0: {
            speaker: 'zjebal',
            text: `Hehe, {jmeno}! ${zjebalClock(story.minute)} Hodíš mě domů? Autem. Pěšky to nedám, nohy mi jdou každá jinam.`,
            enter: (c) => c.know('zjebal'),
            options: [take('Hodím tě. Kde bydlíš?'), { text: 'Proč nejedeš sám? Prej umíš řídit náklaďák.', next: 'z1' }, chat],
          },
          z1: {
            speaker: 'zjebal',
            text: 'Náklaďák jo. Ale po osmi pivech vidím dva a nevím, do kterýho si sednout. Hehe. Dobrý, dobrý.',
            options: [take('Tak jo, hodím tě.'), { text: 'Kdo je Ajina?', next: 'z2' }, end('Teď ne.')],
          },
          z2: {
            speaker: 'zjebal',
            text: 'Moje žena. Hodná. Fakt. Jen má u dveří baseballku. Na zloděje. A na mě. Hehe.',
            options: [take('Hodím tě.'), end('To radši ne.'), chat],
          },
          ok: {
            speaker: 'zjebal',
            text: 'Hehe, dobrý! Počkám venku před eRkem, přistav auto. Normální auto, na skútr si nesednu, mám devadesát kilo a osm piv. A šlápni na to, Ajina počítá minuty.',
            options: [end('Jasně.'), end('Normální auto. Rozumím.'), end('Hehe, dobrý.')],
          },
        },
      };
    }
    case 'denny-auto': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('denny-auto'), next: 'ok' });
      return {
        id: 'job-denny',
        start: 'd0',
        nodes: {
          d0: {
            speaker: 'dennyVysoky',
            text: 'Hm. Potřebuju auto. Celý. Bez fízlů.',
            enter: (c) => c.know('dennyVysoky'),
            options: [{ text: 'Jaký auto?', next: 'd1' }, take('Seženu.'), chat],
          },
          d1: {
            speaker: 'dennyVysoky',
            text: 'Hm. Jakýkoli. Ne policejní. Ne rozbitý. A ať za tebou nejede modrý světlo. Šest stovek.',
            options: [take('Seženu.'), { text: 'Proč nekradeš sám?', next: 'd2' }, end('Teď ne.')],
          },
          d2: {
            speaker: 'dennyVysoky',
            text: 'Hm. Já opravuju. Kradou jiní. Dělba práce.',
            options: [take('Seženu.'), end('Teď ne.'), end('Hm.')],
          },
          ok: {
            speaker: 'dennyVysoky',
            text: 'Hm. Před garáž. Otevřu.',
            options: [end('Hm.'), end('Jasně.'), end('Hm hm.')],
          },
        },
      };
    }
    case 'sochar-leseni': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('sochar-leseni'), next: 'ok' });
      return {
        id: 'job-sochar',
        start: 's0',
        nodes: {
          s0: {
            speaker: 'dennySochar',
            text: 'Hele… nemáš… ne, počkej, tentokrát nechci prachy. Teda chci, ale jinak. U úřadu zůstalo lešení po opravě střechy. Starosta říkal, že si ho můžu vzít, když si ho odvezu. Do ateliéru na starý pile.',
            enter: (c) => c.know('dennySochar'),
            options: [{ text: 'A čím to mám vozit?', next: 's1' }, take('Odvezu.'), chat],
          },
          s1: {
            speaker: 'dennySochar',
            text: 'Traktorem. Stojí před eRkem i s vlečkou. Zjebal říkal, že ti klíčky dá, žes ho odvezl{|a} domů. Teda Ajina říkala. Teda řvala.',
            options: [take('Odvezu.'), { text: 'Co z toho budu mít?', next: 's2' }, end('Teď ne.')],
          },
          s2: {
            speaker: 'dennySochar',
            text: 'Starosta mi dal na odvoz pět stovek. Půlka je tvoje. Druhou půlku jsem už… investoval. Do umění. V eRku.',
            options: [take('Tak jo.'), end('Teď ne.'), chat],
          },
          ok: {
            speaker: 'dennySochar',
            text: 'Paráda. Čekám v ateliéru. Teda na pile. Teda pod tím kusem střechy, kde neteče.',
            options: [end('Jasně.'), end('Na pile.'), end('Kde neteče. Jasně.')],
          },
        },
      };
    }
    case 'metejka-kulecnik': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('metejka-kulecnik'), then: 'pool' });
      return {
        id: 'job-metejka',
        start: 'm0',
        nodes: {
          m0: {
            speaker: 'metejka',
            text: 'Ty! Hasič Pepa mě vyzval na kulečník. O pětistovku. Vyhraju, jasně. Kulečník je o hlavě. Ale kdyby… kdyby náhodou… pomůžeš mi? Nenápadně.',
            enter: (c) => c.know('metejka'),
            options: [take('Pomůžu. Nenápadně.'), { text: 'Ty přece vždycky vyhráváš.', next: 'm1' }, chat],
          },
          m1: {
            speaker: 'metejka',
            text: 'No jasně, že vyhrávám. Jen to nikdo nevidí. Ani já. Tak pomůžeš, nebo ne?',
            options: [take('Pomůžu.'), end('Ne.'), chat],
          },
        },
      };
    }
    case 'vesta-jerab': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('vesta-jerab'), next: 'ok' });
      return {
        id: 'job-vesta',
        start: 'v0',
        nodes: {
          v0: {
            speaker: 'vesta',
            text: 'Hele, potřebuju jeřáb. Stojí na stavbě v Raškovicích a nikdo ho nehlídá. Tam nikdo nic nehlídá. Dovez ho k mýmu baráku. Bez fízlů. Sedm stovek.',
            enter: (c) => c.know('vesta'),
            options: [take('Dovezu.'), { text: 'Na co ti je jeřáb?', next: 'v1' }, chat],
          },
          v1: {
            speaker: 'vesta',
            text: 'Na bazén. Na střechu. Hlavně aby sousedi viděli, že mám jeřáb. Koupit bych ho mohl, ale to by nebyla sranda.',
            options: [take('Tak jo.'), end('Teď ne.'), chat],
          },
          ok: {
            speaker: 'vesta',
            text: 'Výjezd na Raškovice je vlevo nahoře. Budu ti volat, co děláš blbě. Neboj, to máš zdarma.',
            options: [end('Nevolej.'), end('Jasně.'), end('Pěkná mikina, mimochodem.')],
          },
        },
      };
    }
    case 'kibi-schovej': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('kibi-schovej'), next: 'ok' });
      return {
        id: 'job-kibi',
        start: 'k0',
        nodes: {
          k0: {
            speaker: 'kibi',
            text: 'Psst. {jmeno}. Venku jsou tři. Zuzka, Monika a Jarka. Hledaj mě. Všechny tři. Najednou. Někdo jim to vykecal. Odveď je od eRka, než mě najdou.',
            enter: (c) => c.know('kibi'),
            options: [take('Odvedu je.'), { text: 'Cos jim provedl?', next: 'k1' }, chat],
          },
          k1: {
            speaker: 'kibi',
            text: 'Nic! Každý jsem slíbil, že je jediná. A byla to pravda. Každej den jiná.',
            options: [take('Tak jo, pomůžu.'), end('To si vyžer sám.'), chat],
          },
          ok: {
            speaker: 'kibi',
            text: 'Jsem pod stolem. Kdyby se ptaly, nejsem tady. Nikdy jsem tu nebyl. A to s Jarkou je pomluva.',
            options: [end('Pod stolem. Jasně.'), end('Která Jarka?'), end('…')],
          },
        },
      };
    }
    case 'plotkova-flasky': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('plotkova-flasky'), next: 'ok' });
      return {
        id: 'job-plotkova',
        start: 'p0',
        nodes: {
          p0: {
            speaker: 'plotkova',
            text: 'Hele, Omladina si objednala flašky. Šest kusů, čtyři místa po vesnici. Prchard o tom nesmí vědět. Odvezeš to se mnou? Já budu… hlídat zboží.',
            enter: (c) => c.know('plotkova'),
            options: [take('Jedem.'), { text: 'Ty budeš hlídat zboží?', next: 'p1' }, chat],
          },
          p1: {
            speaker: 'plotkova',
            text: 'Jo. Zevnitř. Neboj, já se kontroluju. Teda kontroluju flašky. Jestli nejsou zkažený.',
            options: [take('Tak jedem, rychle.'), end('To nedopadne dobře.'), chat],
          },
          ok: {
            speaker: 'plotkova',
            text: 'Hřiště za školou, školka, náves a Omyx u řeky. Šlápni na to. Čím dýl pojedeš, tím míň toho dovezem. Hehe. Hik.',
            options: [end('Rozumím.'), end('Neotvírej to.'), end('Hik?')],
          },
        },
      };
    }
    // ---------- Omladina (ADR-037) ----------
    case 'prcka-nafta': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('prcka-nafta'), next: 'ok' });
      return {
        id: 'job-prcka',
        start: 'r0',
        nodes: {
          r0: {
            speaker: 'prcka',
            text: 'Bro, emergency. BMW nemá naftu. Stojí tu od úterka. V Raškovicích je benzínka u obchodu, kanystr za pět stovek. Skočíš? Prachy ti… pak nějak.',
            enter: (c) => c.know('prcka'),
            options: [take('Skočím.'), { text: 'Proč nejedeš sám?', next: 'r1' }, chat],
          },
          r1: {
            speaker: 'prcka',
            text: 'Protože BMW nemá naftu, bruh. To je ten problém. Na bus nemám. A pěšky je to cringe.',
            options: [take('Tak jo, skočím.'), { text: 'A zaplatíš mi to?', next: 'r2' }, end('Teď ne.')],
          },
          r2: {
            speaker: 'prcka',
            text: 'Jasně. Stoprocentně. Asi. Mám to na Revolutu. Teda máma má. No cap, vrátím. Někdy. S úrokem v aurách.',
            options: [take('Dobře, věřím ti. Nevím proč.'), end('To zní jako ne.'), chat],
          },
          ok: {
            speaker: 'prcka',
            text: 'W! Výjezd na Raškovice je vlevo nahoře. Kanystr dones sem k BMW, natankuju to já. Teda ty. Já budu dohlížet.',
            options: [end('Jasně.'), end('Dohlížet. Jasně.'), end('Bruh.')],
          },
        },
      };
    }
    case 'awe-karel': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('awe-karel'), next: 'ok' });
      return {
        id: 'job-awe',
        start: 'w0',
        nodes: {
          w0: {
            speaker: 'awe',
            text: 'Hej, {jmeno}… ztratil jsem Karla. Je velkej, černej a gumovej. Byla to láska. Najdeš mi ho? Prosím. Fakt. Tohle není ironie.',
            enter: (c) => c.know('awe'),
            options: [take('Najdu Karla.'), { text: 'Kdo je Karel?', next: 'w1' }, chat],
          },
          w1: {
            speaker: 'awe',
            text: 'Karel je… pomůcka. Na stres. Velkej stres. Obří. Víc ti neřeknu, nejsi připraven{ý|á}. Hlavně ať ho nenajde nikdo z eRka, štamgasti jsou na Karla strašně zvědaví.',
            options: [take('Najdu ho.'), end('Radši nechci vědět víc.'), chat],
          },
          ok: {
            speaker: 'awe',
            text: 'Naposled jsem ho měl na výletě. Nevím přesně kde, měl jsem vibe. Až ho uvidíš, poznáš ho. Nic jinýho už neuvidíš.',
            options: [end('Poznám ho.'), end('Bojím se.'), end('Slay.')],
          },
        },
      };
    }
    case 'natala-pohreb': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('natala-pohreb'), next: 'ok' });
      return {
        id: 'job-natala',
        start: 'n0',
        nodes: {
          n0: {
            speaker: 'natala',
            text: 'No čau. Ty si {ten|ta}, co pomohl{|a} Dennymu s autem, ne? Tak máš u mě kredit. Potřebuju pohřeb. Kohokoli. Na tom nezáleží, ja chcu vidět Dennyho s bagrem.',
            enter: (c) => c.know('natala'),
            options: [take('Kohokoli? Beru.'), { text: 'Proč proboha?', next: 'n1' }, chat],
          },
          n1: {
            speaker: 'natala',
            text: 'Šak mě to baví, no. Ty někoho sejmeš, naložíš do dodávky abo na traktor a odvezeš do lesa u Vlaskýho potoka. Denny přijede s bagrem. Osm stovek.',
            options: [take('Tak jo.'), { text: 'A fízlové?', next: 'n2' }, end('Na to nemám žaludek.')],
          },
          n2: {
            speaker: 'natala',
            text: 'Fízly setřes, než přijedeš. Denny před publikem nekope. Je stydlivej. Hm.',
            options: [take('Jdu na to.'), end('Teď ne.'), chat],
          },
          ok: {
            speaker: 'natala',
            text: 'Les u Vlaskýho potoka, kousek od silnice. Budu tam. Vem si rukavice. Ne kvůli stopám, je to fuj.',
            options: [end('Rukavice. Jasně.'), end('Fuj. Jasně.'), end('Hm.')],
          },
        },
      };
    }
    case 'minivesta-babeta': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('minivesta-babeta'), next: 'ok' });
      return {
        id: 'job-minivesta',
        start: 'v0',
        nodes: {
          v0: {
            speaker: 'miniVesta',
            text: 'Yo. Babetě chybí karburátor. V Raškovicích v garáži maj prej poslední kus. Přivezeš mi ho? Dám ti prachy. Teda táta mi je dal. Na něco jinýho.',
            enter: (c) => c.know('miniVesta'),
            options: [take('Přivezu.'), { text: 'Ty jsi Vestův kluk?', next: 'v1' }, chat],
          },
          v1: {
            speaker: 'miniVesta',
            text: 'Jo. Táta říká, že ho kopíruju. Já říkám, že on kopíruje mě, jen dřív. Mikinu mám stejnou, jeřáb zatím ne.',
            options: [take('Tak jo, přivezu.'), end('Teď ne.'), chat],
          },
          ok: {
            speaker: 'miniVesta',
            text: 'Výjezd na Raškovice vlevo nahoře. Garáž poznáš podle toho, že je to garáž. Karburátor zatím zaplať, já ti to pak dám. Fr.',
            options: [end('Fr.'), end('Jasně.'), end('Pak. Jasně.')],
          },
        },
      };
    }
    case 'pepa-lakatos': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('pepa-lakatos'), next: 'ok' });
      return {
        id: 'job-pepa',
        start: 'p0',
        nodes: {
          p0: {
            speaker: 'pepa',
            text: 'Ty! Nejsi náhodou hasič? Ne? Škoda. Zmizel nám Lakatoš. Za tři dny je soutěž v požárním útoku a bez něj nemáme proudaře. Najdeš ho?',
            enter: (c) => c.know('pepa'),
            options: [take('Najdu.'), { text: 'Kde jste ho viděli naposled?', next: 'p1' }, chat],
          },
          p1: {
            speaker: 'pepa',
            text: 'V pondělí v eRku. Pak zmizela i Avie. Avie se vrátila. Lakatoš ne. Zeptej se Prcharda, Renaty, ta vidí všechno, a mrkni do Avie.',
            options: [take('Jdu na to.'), { text: 'Co z toho budu mít?', next: 'p2' }, end('Teď ne.')],
          },
          p2: {
            speaker: 'pepa',
            text: 'Vděk hasičů. A prachy z pokladny na bál. Teda z mý peněženky. Peněženku mám. Kartu někde ne.',
            options: [take('Beru.'), end('Teď ne.'), chat],
          },
          ok: {
            speaker: 'pepa',
            text: 'Díky. A kdyby byl u Hráze, tak tam nechoď. Teda choď. Ale řekni, žes nebyl{|a} z eRka.',
            options: [end('Jasně.'), end('Nejsem z eRka.'), end('U Hráze? Proč u Hráze?')],
          },
        },
      };
    }
    case 'vesta-obchod': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('vesta-obchod'), next: 'ok' });
      return {
        id: 'job-vesta-obchod',
        start: 'v0',
        nodes: {
          v0: {
            speaker: 'vesta',
            text: 'Hele. Lidi chtěj nakupovat. Ale obchod je u mě doma a já jsem tady. Já odsud neodejdu. Tak ať obchod přijde za mnou. Do eRka.',
            enter: (c) => c.know('vesta'),
            options: [take('Přestěhuju ti ho.'), { text: 'Proč nejdeš domů?', next: 'v1' }, chat],
          },
          v1: {
            speaker: 'vesta',
            text: 'Domů? Tam nikdo není. Tady jsou všichni. A všichni vidí, že tu jsem. Sedm stovek. A vezmi si pomocníka, regál neuneseš. Zjebal, Denny sochař, nebo můj kluk.',
            options: [take('Beru.'), { text: 'Tvůj kluk pomůže?', next: 'v2' }, end('Teď ne.')],
          },
          v2: {
            speaker: 'vesta',
            text: 'Mini Vesta? U hřiště. Pomůže, když mu to řekneš ty. Když mu to řeknu já, tak ne. Puberta. Ve dvaceti.',
            options: [take('Tak jo.'), end('Teď ne.'), chat],
          },
          ok: {
            speaker: 'vesta',
            text: 'Regál, pokladna, krabice. Dodávkou. Opatrně. Budu volat. Často.',
            options: [end('To se bojím.'), end('Jasně.'), end('Nevolej.')],
          },
        },
      };
    }
    case 'prchard-pivo': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('prchard-pivo'), next: 'ok' });
      return {
        id: 'job-prchard-pivo',
        start: 'r0',
        nodes: {
          r0: {
            speaker: 'prchard',
            text: 'Pivovar nepřivezl. Festival bez piva je pohřeb. Lojza u Hráze má sudů plnej sklep. Nezajímá mě jak. Šest stovek.',
            enter: (c) => c.know('prchard'),
            options: [take('Seženu sudy.'), { text: 'Jak se dostanu do sklepa?', next: 'r1' }, chat],
          },
          r1: {
            speaker: 'prchard',
            text: 'Zajdi tam na pivo a koukej. V noci Lojza spí. Ve dne hlídá, leda by ho něco zaměstnalo. Kibi zaměstná každou hospodu. Teda jeho ženský.',
            options: [take('Beru.'), { text: 'A co kdybych je koupil{|a}?', next: 'r2' }, end('Teď ne.')],
          },
          r2: {
            speaker: 'prchard',
            text: 'Koupit? Od Lojzy? To mu radši dám rovnou eRko. Ale dělej, jak chceš. Já si to zapamatuju.',
            options: [take('Seženu je.'), end('Teď ne.'), chat],
          },
          ok: {
            speaker: 'prchard',
            text: 'Aspoň tři sudy. Dodávkou. A jestli tě chytí, nikdy jsi tu nebyl{|a}.',
            options: [end('Nikdy.'), end('Tři sudy.'), end('Kdo je Prchard?')],
          },
        },
      };
    }
    case 'prchard-kontrola': {
      const take = (text: string): DialogOption => ({ text, do: () => story.startJob('prchard-kontrola'), next: 'ok' });
      return {
        id: 'job-prchard-kontrola',
        start: 'k0',
        nodes: {
          k0: {
            speaker: 'prchard',
            text: 'Volala krajská hygiena. Mimořádná kontrola. Za chvíli. Když eRko zavřou, je konec festivalu. A konec štamgastů. Kam by šli? K Lojzovi?',
            enter: (c) => c.know('prchard'),
            options: [take('Připravíme se.'), { text: 'Co budou kontrolovat?', next: 'k1' }, chat],
          },
          k1: {
            speaker: 'prchard',
            text: 'Všechno. Traktor u vchodu. Opilou obsluhu. Omyxe. Moje auto, který je… hledaný. A zavolaj fízly. Máme pár minut.',
            options: [take('Jdu na to.'), end('To nezvládneme.'), chat],
          },
          ok: {
            speaker: 'prchard',
            text: 'Stačí tři věci z pěti a zbytek ukecáme. Hotovo? Řekni mi a pustím ho dovnitř. Teda ven. Teda před dveře.',
            options: [end('Jasně.'), end('Tři z pěti.'), end('Ukecáme.')],
          },
        },
      };
    }
  }
}

/** Mise běží: postava se zeptá, jak to jde; jde ji vzdát. */
export function jobActiveDialog(story: Story, id: JobId, base: string): Dialog {
  const ask: Record<JobId, string> = {
    'omyx-caj': 'TAK CO, PRODÁNO? Omladina je u hřiště za školou. Neříkej, že ses ztratil{|a}, Morávka má tři ulice.',
    'zjebal-domu': 'Hehe. Auto?',
    'denny-auto': 'Hm. Auto?',
    'sochar-leseni': 'Lešení? Traktor? Já tu jen tak sedím. Nemáš stovku?',
    'metejka-kulecnik': 'Hraje se! Pomáhej. Nenápadně!',
    'vesta-jerab': 'Kde je můj jeřáb? Sousedi se ptaj. Teda neptaj, ale budou.',
    'kibi-schovej': 'Psst. Jsou pořád venku? Nejsem tady.',
    'plotkova-flasky': 'Hik. Jedem?',
    'prcka-nafta': 'Bro, kde je nafta? BMW se stydí. Stojí tu jak Škodovka.',
    'awe-karel': 'Karel? Máš Karla? Neříkej, že ho má někdo z eRka. To bych nedal.',
    'natala-pohreb': 'No? Kde je ten nebožtík? Denny už startuje bagr. Teda ještě ne, ale bude.',
    'minivesta-babeta': 'Karburátor? Babeta už má mech. Fr.',
    'pepa-lakatos': 'Lakatoš? Máš ho? Soutěž je za tři dny. Bez proudaře stříkáme na sebe.',
    'vesta-obchod': 'Kde je můj obchod? Lidi stojí frontu. Teda nestojí, ale budou.',
    'prchard-pivo': 'Sudy. Kde jsou sudy. Plotková pije už jen pěnu.',
    'prchard-kontrola': 'Kontrola je za chvíli. Hotovo? Řekni a pustím ho.',
  };
  const giveUp: Record<JobId, string> = {
    'omyx-caj': 'Čaj si NECH, na památku. Prachy ti nevrátím, jsem dealer, ne banka.',
    'zjebal-domu': 'Hehe… Ajina mě zabije. Tak nic.',
    'denny-auto': 'Hm.',
    'sochar-leseni': 'Aha. Tak nic. Umění počká. Umění čeká vždycky.',
    'metejka-kulecnik': 'Srabe. Vyhraju sám. Jako vždycky. Asi.',
    'vesta-jerab': 'Jasně. Řeknu to všem.',
    'kibi-schovej': 'Tak to jsem mrtvej. Pozdravuj mámu. Teda moji. Ne, radši ne.',
    'plotkova-flasky': 'Tak je vypiju tady. Škoda by se zkazily.',
    'prcka-nafta': 'L. Tak BMW bude dekorace. Aspoň nežere.',
    'awe-karel': 'Ok. Karel je venku sám. Ve tmě. To je trauma, bro.',
    'natala-pohreb': 'Pche. Tak nic. Denny bude smutnej, bagr taky.',
    'minivesta-babeta': 'Tak jdu pěšky. Jak boomer.',
    'pepa-lakatos': 'Tak nic. Na proudnici půjde Metějka. Shoříme všichni.',
    'vesta-obchod': 'Tak nic. Obchod zůstane doma. Sám. Jako já. Řeknu to všem.',
    'prchard-pivo': 'Tak nic. Budu točit Kofolu. Ze sudu od Kofoly.',
    'prchard-kontrola': 'Vzdát? Kontrolu? Tak zavřeme. Dělám si srandu. Zkusíme to znovu.',
  };
  const speaker = jobOf(id)!.giver;
  return {
    id: `job-active-${id}`,
    start: 'a0',
    nodes: {
      a0: {
        speaker,
        text: ask[id],
        options: [end('Makám na tom.'), { text: 'Vzdávám to.', do: () => story.abandonJob(), next: 'a1' }, { text: 'Radši pokecáme.', then: base }],
      },
      a1: { speaker, text: giveUp[id], options: [end('No jo.'), end('Promiň.'), end('…')] },
    },
  };
}
