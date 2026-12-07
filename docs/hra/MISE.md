# Mise

Přehled všech misí ve hře. Podrobnosti a důvody jsou v ADR (odkazy), postavy v [POSTAVY.md](POSTAVY.md),
příběh a fáze v [PRIBEH.md](PRIBEH.md).

## Akt 1: Příjezd – hlavní linka

| Mise | Co se děje | Kód |
|---|---|---|
| Příjezd | Autobus od Raškovic zastaví před eRkem, hráč vystoupí, Renata ho pošle do hospody. Jde přeskočit. | `scenes/Intro.ts` |
| Do hospody | Ukazatel ke dveřím eRka; uvnitř Prchard a tři volby (s nikým / k baru za Plotkovou / ke štamgastům). | `scenes/Story.ts`, `story/dialogs.ts` |

Po „Do hospody“ běží volná hra a mise od štamgastů. Hráč má najednou jen jednu; nabídku dá
štamgast v rozhovoru, rozdělanou misi jde u něj vzdát (ADR-020).

## Mise od štamgastů

| Mise | Kdo dává | Úkol | Odměna | ADR |
|---|---|---|---|---|
| Beskydský čaj | Omyx | 3 g se slevou za 450 Kč, prodat Omladině aspoň za 200 Kč/g; handlování v rozhovoru, viditelná předávka. | zisk z prodeje, vztah | 019 |
| Zjebal domů | Zjebal | Odvézt ho autem k Ajině v limitu (trasa + 10 %); výslech: pravda / lež / mlčení (honička s pálkou). | 100 / 50 Kč nebo bačkora | 021 |
| Auto pro Dennyho | Vysoký Denny | Ukrást nepolicejní auto, dovézt nenabourané (90 %) a bez hvězd; auto samo vjede do garáže. | 600 Kč | 022 |
| Lešení | Denny sochař (až po Zjebalovi) | Traktor s vlečkou: obecní úřad (naložit) → stará pila (vyložit). | 250 Kč | 023, 046 |
| Kulečník | Metějka | Tři kola proti Hasiči Pepovi, tajně pomáhat; při prohře tágo o hráče a vina na Plotkovou. | 250 Kč | 026 |
| Jeřáb pro Vestu | Vesta | Ukrást autojeřáb v Raškovicích, dovézt k Vestovu domu bez hvězd; Vesta volá, co děláš špatně. Otevře Raškovice. | 700 Kč | 026 |
| Schovej Kibiho | Kibi | Tři ženské jdou k eRku; odvést je lží, panákem nebo autem. | 300 Kč | 026 |
| Flašky pro Omladinu | Plotková | 6 flašek na 4 místa za 110 s; Plotková cestou pije a krátí čas. | 400 Kč | 026 |
| Obchod do eRka | Vesta (po jeřábu) | Pomocník (Zjebal, Denny sochař, Mini Vesta), dodávkou od Vestova baráku k eRku, zboží aspoň 60 %; Prchard u vchodu, chybějící pětistovka. | 700 Kč | 048 |
| Pivo od konkurence | Prchard | Sudy ze sklepa Hospůdky u Hráze (v noci potichu, s Kibim, nebo koupit), dovézt aspoň 3; Omyxův heřmánek v sudu. | 600 Kč | 048 |

Po všech deseti: Prchard nabídne finále.

| Mise | Kdo dává | Úkol | Odměna | ADR |
|---|---|---|---|---|
| Zavřou eRko (finále Aktu 1) | Prchard | Příprava 3 z 5 (traktor, Kofola, Omyxova taška, Prchardovo auto, Metějka), kontrola v pěti otázkách; kontrolor je Lojzův bratranec: uplatit, vyhnat (honička), nechat psát. | 1000 Kč, konec Aktu 1 | 048 |

## Akt 2: Válka hospod

eRko proti Hospůdce u Hráze. Mise čekají na zadání autora.

## Vedlejší mise: Hasiči (ADR-048)

| Mise | Kdo dává | Úkol | Odměna |
|---|---|---|---|
| Najdi Lakatoše | Hasič Pepa (zbrojnice) | Tři stopy → Hospůdka u Hráze → Lojza (zaplatit, ukecat, silou) → Lakatoš se přizná s kartou (prásknout, krýt, Metějkovi). | 500 / 300 / 200 + 300 Kč |

## Mise od Omladiny (ADR-037)

Nepočítají se do konce Aktu 1; Omladina tě má radši, Hasiči a Štamgasti míň.

| Mise | Kdo dává | Úkol | Odměna | Podmínka |
|---|---|---|---|---|
| Nafta pro Přčku | Přčka (hřiště) | Kanystr nafty z benzíny v Raškovicích (500 Kč ze svého) k BMW; tankování a kecy. | 550 Kč | Jeřáb pro Vestu |
| Kde je Karel | Awe (hřiště) | Najít Karla (skrýš, kód a soupeř losované za hru), donést Awe, nebo prodat soupeři za 800 Kč. | 500 Kč + Karel (zbraň) | – |
| Pohřeb v lese | Ta z Chaty aj z Ostravy (Chata) | Zabít chodce, dodávkou nebo traktorem do lesa u Vlaského potoka (ADR-046), bez hvězd; Denny kope bagrem. | 800 Kč | Auto pro Dennyho |
| Babeta | Mini Vesta (hřiště) | Karburátor z garáže v Raškovicích (300 Kč). | 450 Kč | Jeřáb pro Vestu |

## Jak přidat misi

1. Do `src/story/jobs.ts` přidat `JobId` a záznam v `JOBS` (kdo dává, název, podmínky, odměna).
2. Nabídku a „jak to jde“ do `src/scenes/jobs/offers.ts` (vždy tři volby, viz skill `moravka-dialogy`).
3. Běh mise jako třídu odvozenou z `Job` v `src/scenes/jobs/` a přidat ji do `createJob` v `index.ts`.
4. Testy (`jobs.test.ts`, `story.test.ts` validuje nabídky) a playtest.
5. ADR, tenhle soubor, [POSTAVY.md](POSTAVY.md), [STAV.md](../STAV.md), [CHANGELOG.md](../../CHANGELOG.md).
