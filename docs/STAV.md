# Stav projektu (paměť)

> Tenhle soubor je „paměť“ projektu: kde jsme skončili, co je rozdělané, co čeká na autora.
> Aktualizuj ho na konci každé větší práce (spolu s [CHANGELOG.md](../CHANGELOG.md) a [TODO.md](../TODO.md)).

**Poslední aktualizace:** 2026-12-19

## Kde jsme

- Hra je nasazená na https://destdispezza.github.io/Moavka-Survival-/ z větve `main`.
- **Akt 1** je hratelný celý: úvod (logo, prolog, hrdina, autobus), hospoda eRko, osm misí od štamgastů, parťáci, těžší start.
- Po misích v eRku dá Prchard **finále Zavřou eRko** (ADR-048); po něm končí Akt 1 a začíná **Akt 2: Válka hospod** (eRko proti Hospůdce u Hráze). **Mise Aktu 2 čekají na zadání.**
- Komplikované mise (ADR-048): Najdi Lakatoše (Hasiči), Obchod do eRka (Vesta), Pivo od konkurence (Prchard), finále. Hospůdka u Hráze má interiér a Lojzu.
- **Omladina** má čtyři vlastní mise (ADR-037): Nafta, Karel, Pohřeb v lese, Babeta; Karel je zbraň.
- Hra jde hrát na počítači i na mobilu (na šířku). Na mobil jde **nainstalovat jako aplikace** s ikonou a hraje se i bez signálu (ADR-049).
- **Mapa Morávky** je podle mapy.cz (ADR-046), bez kostela; nová místa Hospůdka u Hráze (čeká na mise), sběrný dvůr, Dům u Petra.
- **Grafika:** krok 1 (atmosféra, ADR-039) a krok 2 (svět kódem: budovy, stromy, terén, eRko, ADR-040) hotové. Postavy mají obrys (větší jsou díky kameře). Krok 3: animace postav (ADR-043, chůze, běh, rozhlížení, plynulé otočky). Animace úderu a střelby (ADR-047). Další možnost: hotové obrázky místo kreslení kódem.
- **Fyzika aut** opravená (ADR-045): srážky podle celé délky auta, skutečný smyk s ručkou, zaparkovaná auta drží. Od 2026-12-05 i provoz mezi sebou celou délkou.

## Fáze

| Fáze | Obsah | Stav |
|---|---|---|
| 0–9 | Základ mechanik | hotovo |
| P1 | Akt 1: Příjezd | hotovo |
| P2 | Mise v eRku, Hasiči, bez Biomatek | hotovo |
| P3 | Štamgasti v praxi: parťáci, těžší start, další čtyři mise | hotovo |
| P4 | Komplikované mise, Hospůdka u Hráze, konec Aktu 1 (ADR-048) | hotovo |
| P5 | Akt 2: Válka hospod | **čeká na příběh od autora** |
| P6+ | Další akty (Raškovice, Krásná, Lysá hora) | čeká |

Podrobný plán příběhu: [hra/PRIBEH.md](hra/PRIBEH.md).

## Otevřené otázky pro autora

- Jaké mise bude mít Akt 2 (Válka hospod)?
- Příjezdová cesta k parkovišti u eRka (zatím se vyjíždí přes trávu)?
- Tutoriál pro ovládání prstem (teď se na mobilu tutoriál schovává)?

## Jak pracujeme

- Autor zadá fázi nebo úkol → návrh a otázky (když něco chybí) → práce na větvi `claude/<tema>` → testy, playtest → shrnutí a otázka „poslat do main?“ → na souhlas fast-forward `main`, kontrola nasazení.
- Pravidla pro AI sezení: [CLAUDE.md](../CLAUDE.md).

## Kde co je

- Dokumentace: [README.md](README.md) (rozcestník).
- Rozhodnutí: [adr/](adr/README.md).
- Odložené věci: [TODO.md](../TODO.md).
